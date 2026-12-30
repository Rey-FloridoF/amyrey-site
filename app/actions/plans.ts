"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/prisma/db";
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

  await db.orm.public.Plan.create({
    title,
    description: rawDescription || null,
    createdById: session.user.id,
  });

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

  const plan = await db.orm.public.Plan
    .select("id", "done")
    .first({ id: planId });
  if (!plan) {
    return { ok: false, error: "El plan ya no existe." };
  }

  const done = !plan.done;
  await db.orm.public.Plan.where({ id: planId }).updateFirst({
    done,
    completedAt: done ? new Date() : null,
  });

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

  const plan = await db.orm.public.Plan.select("id").first({ id: planId });
  if (!plan) {
    return { ok: false, error: "El plan ya no existe." };
  }

  await db.orm.public.Plan.where({ id: planId }).deleteAll();
  revalidatePlans();
  return { ok: true };
}
