import { asc, count, desc, eq } from "drizzle-orm";
import { db, plans, users } from "@/db";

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

export function listPlans(): PlanView[] {
  return db
    .select({
      id: plans.id,
      title: plans.title,
      description: plans.description,
      done: plans.done,
      createdByName: users.name,
      createdAt: plans.createdAt,
    })
    .from(plans)
    .innerJoin(users, eq(plans.createdById, users.id))
    .orderBy(asc(plans.done), desc(plans.createdAt), desc(plans.id))
    .all()
    .map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      done: row.done,
      createdByName: row.createdByName,
      createdLabel: `${row.createdAt.getDate()} ${MONTHS_ES[row.createdAt.getMonth()]} ${row.createdAt.getFullYear()}`,
    }));
}

export function countPlans(): number {
  return db.select({ value: count() }).from(plans).get()?.value ?? 0;
}

export function countPendingPlans(): number {
  return (
    db
      .select({ value: count() })
      .from(plans)
      .where(eq(plans.done, false))
      .get()?.value ?? 0
  );
}
