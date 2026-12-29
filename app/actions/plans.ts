"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, plans } from "@/db";
import { getSession } from "@/lib/auth";
import {
  MAX_PLAN_DESCRIPTION_LENGTH,
  MAX_PLAN_TITLE_LENGTH,
} from "@/lib/constants";

type PlanResult = { ok: true } | { ok: false; error: string };

function revalidatePlans() {
  revalidatePath("/planes");
  revalidatePath("/inicio");
}

export async function createPlan(input: {
  title: string;
  description?: string;
}): Promise<PlanResult> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }

  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!title) {
    return { ok: false, error: "Escribe el nombre del plan." };
  }
  if (title.length > MAX_PLAN_TITLE_LENGTH) {
    return {
      ok: false,
      error: `El título no puede superar ${MAX_PLAN_TITLE_LENGTH} caracteres.`,
    };
  }

  const rawDescription =
    typeof input?.description === "string" ? input.description.trim() : "";
  if (rawDescription.length > MAX_PLAN_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `La descripción no puede superar ${MAX_PLAN_DESCRIPTION_LENGTH} caracteres.`,
    };
  }

  db.insert(plans)
    .values({
      title,
      description: rawDescription || null,
      createdById: session.user.id,
    })
    .run();

  revalidatePlans();
  return { ok: true };
}

export async function togglePlan(planId: number): Promise<PlanResult> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }
  if (!Number.isInteger(planId) || planId <= 0) {
    return { ok: false, error: "El plan no es válido." };
  }

  const plan = db
    .select({ id: plans.id, done: plans.done })
    .from(plans)
    .where(eq(plans.id, planId))
    .get();
  if (!plan) {
    return { ok: false, error: "El plan ya no existe." };
  }

  const done = !plan.done;
  db.update(plans)
    .set({ done, completedAt: done ? new Date() : null })
    .where(eq(plans.id, planId))
    .run();

  revalidatePlans();
  return { ok: true };
}

export async function deletePlan(planId: number): Promise<PlanResult> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }
  if (!Number.isInteger(planId) || planId <= 0) {
    return { ok: false, error: "El plan no es válido." };
  }

  const plan = db
    .select({ id: plans.id })
    .from(plans)
    .where(eq(plans.id, planId))
    .get();
  if (!plan) {
    return { ok: false, error: "El plan ya no existe." };
  }

  db.delete(plans).where(eq(plans.id, planId)).run();
  revalidatePlans();
  return { ok: true };
}
