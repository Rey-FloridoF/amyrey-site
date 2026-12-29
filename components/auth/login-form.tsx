"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mars,
  ShieldCheck,
  Sparkles,
  Venus,
} from "lucide-react";
import { loginAction, type AuthState } from "@/app/actions/auth";
import type { Sex } from "@/db/schema";
import { HeartMark } from "@/components/romantic/heart-mark";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const OPTIONS = [
  {
    value: "female" as const,
    label: "Ella",
    caption: "Mi mitad",
    Icon: Venus,
    accent: "from-rose-400/20 to-pink-300/10",
  },
  {
    value: "male" as const,
    label: "Él",
    caption: "Mi otra mitad",
    Icon: Mars,
    accent: "from-fuchsia-400/20 to-rose-300/10",
  },
];

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      disabled={pending}
      className="romantic-button h-12 w-full rounded-2xl text-base font-semibold shadow-lg shadow-primary/20"
    >
      <AnimatePresence mode="wait" initial={false}>
        {pending ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-center gap-2"
          >
            <motion.span
              animate={{ scale: [1, 1.25, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
            >
              <HeartMark className="size-4" />
            </motion.span>
            Abriendo nuestro espacio...
          </motion.span>
        ) : (
          <motion.span
            key="ready"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-center gap-2"
          >
            Entrar juntos
            <ArrowRight className="size-4" />
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
}

export function LoginForm({
  needsSetup,
  created,
}: {
  needsSetup: boolean;
  created: boolean;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(
    loginAction,
    {}
  );
  const [sex, setSex] = useState<Sex | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md"
    >
      <Card className="romantic-card animate-soft-glow rounded-[2rem] border-0 p-2 shadow-2xl">
        <CardHeader className="items-center gap-3 px-6 pt-9 pb-0 text-center">
          <motion.div
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="flex size-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20"
          >
            <HeartMark className="size-9 animate-heartbeat drop-shadow-sm" />
          </motion.div>
          <CardTitle className="font-display text-4xl font-semibold tracking-tight text-primary">
            Amyrey
          </CardTitle>
          <CardDescription className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Nuestro rincón privado. Elige quién eres y entra con tu contraseña.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 px-6 pt-6 pb-8">
          <AnimatePresence>
            {created && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 rounded-2xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm text-primary">
                  <Sparkles className="size-4 shrink-0" />
                  <span>¡Listo! Ya pueden entrar los dos.</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form action={formAction} className="space-y-5">
            <input type="hidden" name="sex" value={sex ?? ""} />

            <div className="space-y-2.5">
              <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                ¿Quién entra?
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {OPTIONS.map(({ value, label, caption, Icon, accent }) => {
                  const selected = sex === value;
                  return (
                    <motion.button
                      key={value}
                      type="button"
                      whileHover={{ y: -3, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setSex(value)}
                      aria-pressed={selected}
                      className={`relative flex flex-col items-center gap-1.5 overflow-hidden rounded-2xl border px-3 py-4 transition-colors ${
                        selected
                          ? "border-primary/60 bg-primary/10 text-primary shadow-md shadow-primary/10"
                          : "border-border/70 bg-background/60 text-foreground/80 hover:border-primary/35"
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="selected-sex"
                          transition={{ type: "spring", stiffness: 380, damping: 28 }}
                          className={`absolute inset-0 -z-10 bg-gradient-to-br ${accent}`}
                        />
                      )}
                      <Icon className="size-6" strokeWidth={1.7} />
                      <span className="font-display text-xl font-semibold">
                        {label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {caption}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Tu contraseña
              </Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-primary/60" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Escribe tu contraseña"
                  required
                  minLength={1}
                  className="h-12 rounded-2xl border-primary/20 bg-background/75 pr-12 pl-10 text-base shadow-inner focus-visible:border-primary focus-visible:ring-primary/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:text-primary"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {state.error && (
                <motion.p
                  key={state.error}
                  role="alert"
                  initial={{ opacity: 0, x: -8, height: 0 }}
                  animate={{ opacity: 1, x: 0, height: "auto" }}
                  exit={{ opacity: 0, x: 8, height: 0 }}
                  className="overflow-hidden rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  {state.error}
                </motion.p>
              )}
            </AnimatePresence>

            <SubmitButton />
          </form>

          <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary/70" />
            <span>Sesión privada y protegida solo para nosotros</span>
          </div>

          {needsSetup && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-center"
            >
              <a
                href="/setup"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                <Sparkles className="size-3.5" />
                Primera vez: crear nuestras cuentas
              </a>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
