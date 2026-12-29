"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Heart, LoaderCircle, Mars, Send, Venus } from "lucide-react";
import { sendNote } from "@/app/actions/notes";
import { MAX_NOTE_LENGTH } from "@/lib/constants";
import type { ChatNote } from "@/lib/notes";

function formatTypingCount(value: number) {
  return value > MAX_NOTE_LENGTH - 150 ? `${value}/${MAX_NOTE_LENGTH}` : null;
}

export function LoveNotesChat({
  notes,
  currentUserId,
  partnerName,
}: {
  notes: ChatNote[];
  currentUserId: number;
  partnerName: string;
}) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [notes.length]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const interval = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);

  async function submit() {
    const body = text.trim();
    if (!body || pending) return;

    setPending(true);
    setError(null);
    try {
      const result = await sendNote({ body });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setText("");
      router.refresh();
    } catch {
      setError("No se pudo enviar la nota. Inténtalo de nuevo.");
    } finally {
      setPending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  }

  const charCounter = formatTypingCount(text.length);

  return (
    <div className="romantic-card animate-rise-in flex h-[calc(100dvh-10.5rem)] max-h-[760px] min-h-[480px] w-full flex-col overflow-hidden rounded-[2rem] border border-primary/15 shadow-xl shadow-primary/5">
      <header className="flex items-center gap-3 border-b border-primary/10 px-5 py-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
          <Heart className="size-5" strokeWidth={1.7} />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold leading-tight text-primary sm:text-3xl">
            Notas de amor
          </h1>
          <p className="truncate text-xs text-muted-foreground">
            Nuestro chat privado, solo para {partnerName} y para ti.
          </p>
        </div>
      </header>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Mensajes de amor"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5"
      >
        {notes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
              <Heart className="size-7 animate-heartbeat" />
            </span>
            <p className="font-display text-2xl font-semibold text-primary sm:text-3xl">
              Nuestro primer mensajito
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Escríbele algo bonito a {partnerName}. Aparecerá aquí, como una
              carta que se queda para siempre.
            </p>
          </div>
        ) : (
          notes.map((note, index) => {
            const own = note.senderId === currentUserId;
            const showDate =
              index === 0 || notes[index - 1].dateKey !== note.dateKey;

            return (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(index, 6) * 0.03,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {showDate && (
                  <div className="flex justify-center py-3">
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-semibold tracking-widest text-primary/80 uppercase">
                      {note.dateLabel}
                    </span>
                  </div>
                )}

                <div
                  className={`flex items-end gap-2 ${own ? "justify-end" : "justify-start"}`}
                >
                  {!own && (
                    <span
                      aria-hidden="true"
                      className={`mb-1 flex size-7 shrink-0 items-center justify-center rounded-full ${
                        note.senderSex === "female"
                          ? "bg-rose-200/70 text-rose-700 dark:bg-rose-900/50 dark:text-rose-200"
                          : "bg-fuchsia-200/70 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-200"
                      }`}
                    >
                      {note.senderSex === "female" ? (
                        <Venus className="size-3.5" />
                      ) : (
                        <Mars className="size-3.5" />
                      )}
                    </span>
                  )}

                  <div
                    className={`max-w-[82%] space-y-1 sm:max-w-[72%] ${own ? "items-end" : "items-start"} flex flex-col`}
                  >
                    {!own && (
                      <p className="px-1 text-[11px] font-medium text-muted-foreground">
                        {note.senderName}
                      </p>
                    )}
                    <div
                      className={`max-w-full rounded-3xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                        own
                          ? "rounded-br-md bg-gradient-to-br from-primary to-rose-400 text-primary-foreground shadow-primary/20"
                          : "rounded-bl-md border border-primary/15 bg-background/80 text-foreground"
                      }`}
                    >
                      <p className="break-words whitespace-pre-wrap">
                        {note.body}
                      </p>
                      <p
                        className={`mt-1 text-right text-[10px] ${
                          own
                            ? "text-primary-foreground/75"
                            : "text-muted-foreground"
                        }`}
                      >
                        {note.timeLabel}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      <footer className="border-t border-primary/10 bg-background/40 px-3 py-3 sm:px-5 sm:py-4">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor="note-body" className="sr-only">
              Escribe una nota de amor
            </label>
            <textarea
              id="note-body"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              maxLength={MAX_NOTE_LENGTH}
              placeholder="Escribe algo bonito..."
              className="max-h-32 min-h-[46px] w-full resize-none rounded-2xl border border-primary/20 bg-background/80 px-4 py-3 text-sm leading-relaxed text-foreground shadow-inner outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20"
            />
            <div className="mt-1 flex min-h-4 items-center justify-between px-1">
              <span className="text-[11px] text-destructive" role="alert">
                {error}
              </span>
              {charCounter && (
                <span className="text-[11px] text-muted-foreground">
                  {charCounter}
                </span>
              )}
            </div>
          </div>
          <button
            type="submit"
            disabled={pending || !text.trim()}
            aria-label="Enviar nota"
            className="romantic-button mb-5 flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </button>
        </form>
      </footer>
    </div>
  );
}
