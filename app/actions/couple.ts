"use server";

import { revalidatePath } from "next/cache";
import { couple, db } from "@/db";
import { getSession } from "@/lib/auth";
import { validateMetDate } from "@/lib/dates";

export async function updateMetDate(
  input: { metDate: string }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }

  const metDate = typeof input?.metDate === "string" ? input.metDate.trim() : "";
  const error = validateMetDate(metDate);
  if (error) return { ok: false, error };

  db.insert(couple)
    .values({ id: 1, metDate })
    .onConflictDoUpdate({
      target: couple.id,
      set: { metDate, updatedAt: new Date() },
    })
    .run();

  revalidatePath("/inicio");
  return { ok: true };
}
