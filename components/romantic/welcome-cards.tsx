"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  CalendarHeart,
  Camera,
  HeartHandshake,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";

type CardCounts = {
  photos: number;
  notes: number;
  pendingPlans: number;
  plans: number;
};

function getFeatures(counts: CardCounts) {
  return [
    {
      href: "/recuerdos",
      title: "Nuestros recuerdos",
      description:
        "Un álbum de los momentos que queremos guardar para siempre.",
      Icon: Camera,
      accent: "from-rose-400/20 to-transparent",
      cta: "Ver recuerdos",
      badge:
        counts.photos === 0
          ? "Aún sin fotos"
          : `${counts.photos} ${counts.photos === 1 ? "foto" : "fotos"}`,
    },
    {
      href: "/notas",
      title: "Notas de amor",
      description: "Mensajes dulces que solo nosotros dos podemos leer.",
      Icon: HeartHandshake,
      accent: "from-fuchsia-400/20 to-transparent",
      cta: "Abrir notas",
      badge:
        counts.notes === 0
          ? "Aún sin notas"
          : `${counts.notes} ${counts.notes === 1 ? "nota" : "notas"}`,
    },
    {
      href: "/planes",
      title: "Nuestros planes",
      description: "Citas, viajes y pequeños detalles por vivir juntos.",
      Icon: CalendarHeart,
      accent: "from-amber-300/25 to-transparent",
      cta: "Ver planes",
      badge:
        counts.plans === 0
          ? "Sin planes"
          : counts.pendingPlans > 0
            ? `${counts.pendingPlans} por vivir`
            : "Todos cumplidos",
    },
  ];
}

export function WelcomeCards({ counts }: { counts: CardCounts }) {
  const features = getFeatures(counts);

  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {features.map(({ href, title, description, Icon, accent, cta, badge }, index) => (
        <motion.div
          key={href}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 + index * 0.12 }}
          whileHover={{ y: -6, scale: 1.02 }}
          className="h-full"
        >
          <Link
            href={href}
            className="group block h-full rounded-3xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Card className="romantic-card relative h-full overflow-hidden rounded-3xl border-primary/15 p-6 shadow-lg shadow-primary/5 transition-shadow duration-300 group-hover:shadow-xl group-hover:shadow-primary/15">
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${accent} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
              />
              <CardContent className="relative flex h-full flex-col gap-3 px-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                    <Icon className="size-5" strokeWidth={1.7} />
                  </span>
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                    {badge}
                  </span>
                </div>
                <CardTitle className="font-display text-2xl font-semibold text-primary">
                  {title}
                </CardTitle>
                <CardDescription className="flex-1 text-sm leading-relaxed">
                  {description}
                </CardDescription>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  {cta}
                  <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
