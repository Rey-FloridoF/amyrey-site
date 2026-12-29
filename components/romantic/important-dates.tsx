"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  BellRing,
  Cake,
  CalendarDays,
  CalendarHeart,
  Check,
  Heart,
  LoaderCircle,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import { updateBirthDates } from "@/app/actions/birthdays";
import type {
  ImportantDateKind,
  ImportantDateReminder,
} from "@/lib/dates";
import type { CoupleProfile } from "@/lib/users";

type PersonKey = CoupleProfile["sex"];
type BirthdayValues = Record<PersonKey, string>;

const dateInputClass =
  "h-11 w-full rounded-xl border border-primary/20 bg-background/80 px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20";

const kindStyles: Record<
  ImportantDateKind,
  { Icon: typeof Heart; gradient: string }
> = {
  anniversary: {
    Icon: Heart,
    gradient: "from-rose-400/30 via-pink-300/15 to-transparent",
  },
  monthiversary: {
    Icon: CalendarHeart,
    gradient: "from-fuchsia-400/25 via-purple-300/10 to-transparent",
  },
  birthday: {
    Icon: Cake,
    gradient: "from-amber-300/35 via-orange-200/15 to-transparent",
  },
};

function countdownLabel(daysUntil: number): string {
  if (daysUntil === 0) return "¡Hoy!";
  if (daysUntil === 1) return "Mañana";
  return `En ${daysUntil} días`;
}

export function ImportantDates({
  reminders,
  people,
}: {
  reminders: ImportantDateReminder[];
  people: CoupleProfile[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<BirthdayValues>({
    female: "",
    male: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const missing = people.filter((person) => !person.birthDate);
  const missingLabel =
    missing.length > 0
      ? `${missing.length === 1 ? "Falta" : "Faltan"} por completar: ${missing
          .map((person) => person.name)
          .join(" y ")}.`
      : "";

  function openEditor() {
    const next: BirthdayValues = { female: "", male: "" };
    for (const person of people) {
      next[person.sex] = person.birthDate ?? "";
    }
    setValues(next);
    setError(null);
    setNotice(null);
    setEditing(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setNotice(null);
    setPending(true);
    try {
      const result = await updateBirthDates({
        femaleBirthDate: values.female || null,
        maleBirthDate: values.male || null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
      setNotice("Cumpleaños guardados. Ya están en sus recordatorios.");
      router.refresh();
    } catch {
      setError("No se pudieron guardar los cumpleaños. Inténtalo de nuevo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-label="Fechas importantes"
      className="romantic-card animate-rise-in w-full rounded-[2rem] border border-primary/15 p-5 text-left shadow-lg shadow-primary/5 sm:p-7"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <BellRing className="size-5" strokeWidth={1.7} />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary">
              Fechas importantes
            </h2>
            <p className="text-sm text-muted-foreground">
              Para no olvidar ninguna celebración.
            </p>
          </div>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={openEditor}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background/70 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
          >
            {missing.length > 0 ? (
              <Plus className="size-3.5" />
            ) : (
              <Pencil className="size-3.5" />
            )}
            {missing.length > 0 ? "Añadir cumpleaños" : "Editar cumpleaños"}
          </button>
        )}
      </div>

      {reminders.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {reminders.map((reminder, index) => {
            const isToday = reminder.daysUntil === 0;
            const { Icon, gradient } = kindStyles[reminder.kind];
            return (
              <motion.li
                key={reminder.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12 + index * 0.08 }}
                whileHover={{ y: -4 }}
                className="h-full"
              >
                <article
                  className={`group relative h-full overflow-hidden rounded-2xl border p-4 transition-shadow duration-300 sm:p-5 ${
                    isToday
                      ? "border-primary/40 bg-primary/[0.06] shadow-lg shadow-primary/10 ring-2 ring-primary/20"
                      : "border-primary/15 bg-background/60 shadow-sm shadow-primary/5 hover:shadow-md hover:shadow-primary/10"
                  }`}
                >
                  <div
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${gradient} opacity-60 transition-opacity duration-500 group-hover:opacity-100`}
                  />
                  <div className="relative flex h-full flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-background/80 text-primary shadow-sm ring-1 ring-primary/10">
                        <Icon className="size-5" strokeWidth={1.7} />
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          isToday
                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {countdownLabel(reminder.daysUntil)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-xl leading-tight font-semibold text-primary">
                        {reminder.title}
                      </h3>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {reminder.detail}
                      </p>
                    </div>

                    <p className="mt-auto inline-flex items-center gap-1.5 text-xs font-medium text-primary/80">
                      <CalendarDays className="size-3.5 shrink-0" />
                      {reminder.dateLabel}
                    </p>
                  </div>
                </article>
              </motion.li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-primary/20 bg-primary/[0.03] px-4 py-6 text-center text-sm leading-relaxed text-muted-foreground">
          Añadan sus cumpleaños y, cuando guarden la fecha en que se conocieron,
          aquí verán su aniversario y su cumplemes.
        </p>
      )}

      {missing.length > 0 && !editing && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          {missingLabel}
        </p>
      )}

      {notice && !editing && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-primary/10 px-3 py-2 text-center text-sm font-medium text-primary"
        >
          {notice}
        </p>
      )}

      {editing && (
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mt-4 rounded-2xl border border-primary/15 bg-primary/[0.04] p-4 sm:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {people.map((person) => (
              <div key={person.id} className="space-y-1.5">
                <label
                  htmlFor={`birthDate-${person.id}`}
                  className="block text-[11px] font-semibold tracking-[0.16em] text-primary/80 uppercase"
                >
                  Cumpleaños de {person.name}
                </label>
                <input
                  id={`birthDate-${person.id}`}
                  type="date"
                  value={values[person.sex]}
                  onChange={(event) =>
                    setValues((prev) => ({
                      ...prev,
                      [person.sex]: event.target.value,
                    }))
                  }
                  className={dateInputClass}
                />
              </div>
            ))}
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            Pueden dejar una fecha vacía si aún no la saben.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={pending || (!values.female && !values.male)}
              className="romantic-button inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}
              Guardar cumpleaños
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-primary/20 px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <X className="size-4" />
              Cancelar
            </button>
          </div>
        </motion.form>
      )}
    </section>
  );
}
