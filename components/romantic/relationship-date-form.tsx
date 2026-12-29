"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CalendarHeart, Check, LoaderCircle, Pencil, X } from "lucide-react";
import { updateMetDate } from "@/app/actions/couple";

const dateInputClass =
  "h-11 w-full rounded-xl border border-primary/20 bg-background/80 px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20";

export function RelationshipDatePrompt() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const result = await updateMetDate({ metDate: value });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("No se pudo guardar la fecha. Inténtalo de nuevo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="romantic-card w-full max-w-xl rounded-[2rem] border border-primary/20 p-6 text-center shadow-lg shadow-primary/5 sm:p-8"
    >
      <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
        <CalendarHeart className="size-6" strokeWidth={1.7} />
      </span>
      <h2 className="font-display text-3xl font-semibold text-primary">
        ¿Qué día se conocieron?
      </h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Cuéntanoslo y empezaremos a contar cada año, mes y día que llevan
        juntos.
      </p>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <label htmlFor="metDatePrompt" className="sr-only">
          Fecha en que se conocieron
        </label>
        <input
          id="metDatePrompt"
          type="date"
          required
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={dateInputClass}
        />
        <button
          type="submit"
          disabled={pending || !value}
          className="romantic-button inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Check className="size-4" />
          )}
          Guardar fecha
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </motion.form>
  );
}

export function RelationshipDateEditor({ initialDate }: { initialDate: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(initialDate);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      const result = await updateMetDate({ metDate: value });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("No se pudo guardar la fecha. Inténtalo de nuevo.");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(initialDate);
          setError(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
      >
        <Pencil className="size-3.5" />
        Cambiar fecha
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-2.5">
      <div className="flex items-center gap-2">
        <label htmlFor="metDateEdit" className="sr-only">
          Fecha en que se conocieron
        </label>
        <input
          id="metDateEdit"
          type="date"
          required
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={dateInputClass}
        />
        <button
          type="submit"
          disabled={pending || !value}
          aria-label="Guardar fecha"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/20 transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Check className="size-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cancelar"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
        >
          <X className="size-4" />
        </button>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
