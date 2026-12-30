import { db } from "@/prisma/db";

const MONTHS_ES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

export type PlanView = {
  id: number;
  title: string;
  description: string | null;
  done: boolean;
  createdByName: string;
  createdLabel: string;
};

export async function listPlans(): Promise<PlanView[]> {
  const rows = await db.orm.public.Plan
    .select("id", "title", "description", "done", "createdAt")
    .include("user", (u) => u.select("name"))
    .orderBy([(p) => p.createdAt.desc(), (p) => p.id.desc()])
    .all();

  // Primero los planes pendientes (done = false), manteniendo el orden reciente.
  rows.sort((a, b) => Number(a.done) - Number(b.done));

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    done: row.done,
    createdByName: row.user?.name ?? "Nosotros",
    createdLabel: `${row.createdAt.getDate()} ${MONTHS_ES[row.createdAt.getMonth()]} ${row.createdAt.getFullYear()}`,
  }));
}

export async function countPlans(): Promise<number> {
  const result = await db.orm.public.Plan.aggregate((a) => ({
    value: a.count(),
  }));
  return result.value;
}

export async function countPendingPlans(): Promise<number> {
  const result = await db.orm.public.Plan
    .where({ done: false })
    .aggregate((a) => ({ value: a.count() }));
  return result.value;
}
