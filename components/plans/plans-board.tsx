"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarHeart,
  Check,
  LoaderCircle,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createPlan,
  deletePlan,
  togglePlan,
} from "@/app/actions/plans";
import {
  MAX_PLAN_DESCRIPTION_LENGTH,
  MAX_PLAN_TITLE_LENGTH,
} from "@/lib/constants";
import type { PlanView } from "@/lib/plans";

export function PlansBoard({ plans }: { plans: PlanView[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const pendingPlans = plans.filter((plan) => !plan.done);
  const donePlans = plans.filter((plan) => plan.done);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    setError(null);
    setNotice(null);
    setCreating(true);
    try {
      const result = await createPlan({ title, description });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTitle("");
      setDescription("");
      setNotice("Plan añadido a nuestra lista.");
      router.refresh();
    } catch {
      setError("No se pudo añadir el plan. Inténtalo de nuevo.");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(plan: PlanView) {
    if (busyId !== null) return;
    setError(null);
    setNotice(null);
    setBusyId(plan.id);
    try {
      const result = await togglePlan(plan.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice(
        plan.done
          ? "Plan devuelto a pendientes."
          : "¡Un plan más que vivimos juntos!"
      );
      router.refresh();
    } catch {
      setError("No se pudo actualizar el plan. Inténtalo de nuevo.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(plan: PlanView) {
    if (busyId !== null) return;
    const confirmed = window.confirm(`¿Eliminar el plan "${plan.title}"?`);
    if (!confirmed) return;

    setError(null);
    setNotice(null);
    setBusyId(plan.id);
    try {
      const result = await deletePlan(plan.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice("Plan eliminado.");
      router.refresh();
    } catch {
      setError("No se pudo eliminar el plan. Inténtalo de nuevo.");
    } finally {
      setBusyId(null);
    }
  }

  function renderPlan(plan: PlanView) {
    const busy = busyId === plan.id;
    return (
      <motion.li
        key={plan.id}
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, x: -14 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="group flex items-start gap-3 rounded-2xl border border-primary/15 bg-background/60 p-4 shadow-sm shadow-primary/5 transition-colors hover:border-primary/30"
      >
        <button
          type="button"
          onClick={() => void handleToggle(plan)}
          disabled={busyId !== null}
          aria-pressed={plan.done}
          aria-label={
            plan.done ? "Marcar como pendiente" : "Marcar como cumplido"
          }
          className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-all disabled:cursor-not-allowed ${
            plan.done
              ? "border-primary bg-primary text-primary-foreground"
              : "border-primary/35 text-transparent hover:border-primary hover:bg-primary/10"
          }`}
        >
          {busy ? (
            <LoaderCircle
              className={`size-3.5 animate-spin ${plan.done ? "" : "text-primary"}`}
            />
          ) : (
            <Check className="size-3.5" strokeWidth={3} />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={`font-display text-xl leading-snug font-semibold ${
              plan.done
                ? "text-muted-foreground line-through decoration-primary/40"
                : "text-foreground"
            }`}
          >
            {plan.title}
          </p>
          {plan.description && (
            <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">
              {plan.description}
            </p>
          )}
          <p className="mt-2 text-[11px] text-muted-foreground/80">
            {plan.done ? "Cumplido" : "Añadido"} · {plan.createdByName} ·{" "}
            {plan.createdLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleDelete(plan)}
          disabled={busyId !== null}
          aria-label="Eliminar plan"
          className="rounded-full p-1.5 text-muted-foreground opacity-100 transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          {busy ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Trash2 className="size-4" />
          )}
        </button>
      </motion.li>
    );
  }

  return (
    <div className="w-full space-y-7">
      <form
        onSubmit={handleCreate}
        className="romantic-card animate-rise-in space-y-3 rounded-[2rem] border border-primary/15 p-5 shadow-lg shadow-primary/5 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CalendarHeart className="size-4" strokeWidth={1.8} />
          </span>
          <h2 className="font-display text-2xl font-semibold text-primary">
            ¿Qué quieren vivir?
          </h2>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="plan-title" className="sr-only">
            Nombre del plan
          </label>
          <input
            id="plan-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={MAX_PLAN_TITLE_LENGTH}
            placeholder="Ej. Escaparnos un fin de semana"
            className="h-11 w-full rounded-xl border border-primary/20 bg-background/80 px-4 text-sm text-foreground shadow-inner outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="plan-description" className="sr-only">
            Detalle del plan (opcional)
          </label>
          <textarea
            id="plan-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={MAX_PLAN_DESCRIPTION_LENGTH}
            rows={2}
            placeholder="Un detalle bonito (opcional)"
            className="min-h-[60px] w-full resize-none rounded-xl border border-primary/20 bg-background/80 px-4 py-2.5 text-sm leading-relaxed text-foreground shadow-inner outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Cada plan cumplido es un recuerdo más.
          </p>
          <button
            type="submit"
            disabled={creating || !title.trim()}
            className="romantic-button inline-flex h-10 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {creating ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            Añadir plan
          </button>
        </div>
      </form>

      <AnimatePresence mode="wait">
        {error && (
          <motion.p
            key={error}
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </motion.p>
        )}
        {notice && !error && (
          <motion.p
            key={notice}
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="flex items-center gap-2 rounded-2xl bg-primary/10 px-4 py-3 text-sm text-primary"
          >
            <Check className="size-4 shrink-0" />
            {notice}
          </motion.p>
        )}
      </AnimatePresence>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
            Por vivir
          </h2>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {pendingPlans.length} {pendingPlans.length === 1 ? "pendiente" : "pendientes"}
          </span>
        </div>

        {pendingPlans.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-primary/20 bg-background/40 px-6 py-9 text-center">
            <p className="font-display text-xl font-semibold text-primary">
              {donePlans.length > 0
                ? "¡Cumplieron todos sus planes!"
                : "Aún no hay planes"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Anoten esa cita, ese viaje o ese pequeño capricho que quieren
              vivir juntos.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            <AnimatePresence initial={false} mode="popLayout">
              {pendingPlans.map(renderPlan)}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {donePlans.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
              Ya lo vivimos
            </h2>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              {donePlans.length} {donePlans.length === 1 ? "cumplido" : "cumplidos"}
            </span>
          </div>
          <ul className="space-y-3">
            <AnimatePresence initial={false} mode="popLayout">
              {donePlans.map(renderPlan)}
            </AnimatePresence>
          </ul>
        </section>
      )}
    </div>
  );
}
