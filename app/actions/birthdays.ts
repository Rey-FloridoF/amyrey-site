"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/prisma/db";
import { getSession, type Sex } from "@/lib/auth";
import { validateBirthDate } from "@/lib/dates";

function normalizeDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function updateBirthDates(input: {
  femaleBirthDate: string | null;
  maleBirthDate: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }

  const entries: Array<{ sex: Sex; label: string; value: string | null }> = [
    {
      sex: "female",
      label: "Ella",
      value: normalizeDate(input?.femaleBirthDate),
    },
    {
      sex: "male",
      label: "Él",
      value: normalizeDate(input?.maleBirthDate),
    },
  ];

  if (!entries.some((entry) => entry.value !== null)) {
    return { ok: false, error: "Indica al menos un cumpleaños." };
  }

  for (const entry of entries) {
    if (!entry.value) continue;
    const error = validateBirthDate(entry.value);
    if (error) return { ok: false, error: `${entry.label}: ${error}` };
  }

  await db.transaction(async (tx) => {
    for (const entry of entries) {
      if (!entry.value) continue;
      await tx.orm.public.User
        .where({ sex: entry.sex })
        .updateFirst({ birthDate: entry.value });
    }
  });

  revalidatePath("/inicio");
  return { ok: true };
}
