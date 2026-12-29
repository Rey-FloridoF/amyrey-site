"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  CalendarHeart,
  Camera,
  Home,
  LogOut,
  MessageCircleHeart,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { Sex } from "@/db/schema";
import { HeartMark } from "@/components/romantic/heart-mark";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/inicio", label: "Inicio", Icon: Home },
  { href: "/recuerdos", label: "Recuerdos", Icon: Camera },
  { href: "/notas", label: "Notas", Icon: MessageCircleHeart },
  { href: "/planes", label: "Planes", Icon: CalendarHeart },
];

export function CoupleHeader({ name, sex }: { name: string; sex: Sex }) {
  const pathname = usePathname();

  return (
    <motion.header
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-20 border-b border-primary/10 bg-background/70 backdrop-blur-xl"
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <Link
          href="/inicio"
          className="flex shrink-0 items-center gap-2 rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <HeartMark className="size-6 animate-heartbeat" />
          <span className="font-display text-2xl font-semibold text-primary">
            Amyrey
          </span>
        </Link>

        <nav
          aria-label="Secciones"
          className="flex items-center gap-0.5 rounded-full border border-primary/10 bg-background/60 p-1 sm:gap-1"
        >
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                title={label}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:px-3 ${
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="active-nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-primary shadow-md shadow-primary/25"
                  />
                )}
                <Icon className="relative size-4" strokeWidth={1.8} />
                <span className="relative hidden sm:inline">{label}</span>
                <span className="sr-only sm:hidden">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="hidden text-xs text-muted-foreground lg:inline">
            {sex === "female" ? "Ella" : "Él"}: {name}
          </span>
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="gap-1.5 rounded-full px-2.5 text-muted-foreground hover:bg-primary/10 hover:text-primary"
              title="Salir"
            >
              <LogOut className="size-4" />
              <span className="hidden md:inline">Salir</span>
            </Button>
          </form>
        </div>
      </div>
    </motion.header>
  );
}
