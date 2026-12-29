"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CalendarHeart, Eye, EyeOff, Sparkles } from "lucide-react";
import { setupAction, type AuthState } from "@/app/actions/auth";
import { MIN_PASSWORD_LENGTH } from "@/lib/constants";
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

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={pending}
      className="romantic-button h-12 w-full rounded-2xl text-base font-semibold shadow-lg shadow-primary/20"
    >
      {pending ? "Guardando nuestras cuentas..." : "Crear nuestras cuentas"}
      {!pending && <Sparkles className="size-4" />}
    </Button>
  );
}

export function SetupForm() {
  const [state, formAction] = useActionState<AuthState, FormData>(
    setupAction,
    {}
  );
  const [reveal, setReveal] = useState({ female: false, male: false });

  const fields = [
    {
      key: "female" as const,
      title: "Ella",
      namePrefix: "female",
      defaultName: "Ella",
      Icon: () => <span className="text-lg">♀</span>,
    },
    {
      key: "male" as const,
      title: "Él",
      namePrefix: "male",
      defaultName: "Él",
      Icon: () => <span className="text-lg">♂</span>,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-lg"
    >
      <Card className="romantic-card animate-soft-glow rounded-[2rem] border-0 p-2 shadow-2xl">
        <CardHeader className="items-center gap-2 px-6 pt-9 pb-0 text-center">
          <motion.div
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="flex size-14 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20"
          >
            <HeartMark className="size-8 animate-heartbeat" />
          </motion.div>
          <CardTitle className="font-display text-4xl font-semibold text-primary">
            Bienvenidos a Amyrey
          </CardTitle>
          <CardDescription className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Cuéntanos cuándo se conocieron y crea una contraseña para cada uno.
            Este paso solo estará disponible ahora y luego se cerrará para
            siempre.
          </CardDescription>
        </CardHeader>

        <CardContent className="px-6 pt-6 pb-8">
          <form action={formAction} className="space-y-5">
            <div className="space-y-1.5 rounded-2xl border border-primary/15 bg-primary/5 p-4">
              <Label
                htmlFor="metDate"
                className="flex items-center gap-2 font-display text-xl font-semibold text-primary"
              >
                <CalendarHeart className="size-5" strokeWidth={1.7} />
                ¿Qué día se conocieron?
              </Label>
              <Input
                id="metDate"
                name="metDate"
                type="date"
                required
                className="h-11 rounded-xl border-primary/20 bg-background/75"
              />
              <p className="text-xs text-muted-foreground">
                Con esa fecha contaremos los años, meses y días que llevan
                juntos.
              </p>
            </div>

            {fields.map(({ key, title, namePrefix, defaultName, Icon }) => (
              <div
                key={key}
                className="space-y-3 rounded-2xl border border-primary/15 bg-background/55 p-4"
              >
                <div className="flex items-center gap-2 font-display text-2xl font-semibold text-primary">
                  <Icon />
                  <span>{title}</span>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor={`${namePrefix}Name`}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Cómo quieres que te llamemos (opcional)
                  </Label>
                  <Input
                    id={`${namePrefix}Name`}
                    name={`${namePrefix}Name`}
                    placeholder={defaultName}
                    maxLength={40}
                    className="h-10 rounded-xl border-primary/20 bg-background/75"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor={`${namePrefix}Password`}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Contraseña (mínimo {MIN_PASSWORD_LENGTH} caracteres)
                  </Label>
                  <div className="relative">
                    <Input
                      id={`${namePrefix}Password`}
                      name={`${namePrefix}Password`}
                      type={reveal[key] ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={MIN_PASSWORD_LENGTH}
                      maxLength={128}
                      placeholder="••••••••"
                      className="h-11 rounded-xl border-primary/20 bg-background/75 pr-11"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setReveal((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      aria-label={
                        reveal[key] ? "Ocultar contraseña" : "Mostrar contraseña"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-muted-foreground hover:text-primary"
                    >
                      {reveal[key] ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            <AnimatePresence mode="wait">
              {state.error && (
                <motion.p
                  key={state.error}
                  role="alert"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  {state.error}
                </motion.p>
              )}
            </AnimatePresence>

            <SubmitButton />
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
