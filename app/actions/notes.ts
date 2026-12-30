"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";
import { MAX_NOTE_LENGTH } from "@/lib/constants";

export async function sendNote(
  input: { body: string }
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }

  const body = typeof input?.body === "string" ? input.body.trim() : "";
  if (!body) {
    return { ok: false, error: "Escribe algo bonito antes de enviar." };
  }
  if (body.length > MAX_NOTE_LENGTH) {
    return {
      ok: false,
      error: `La nota no puede superar ${MAX_NOTE_LENGTH} caracteres.`,
    };
  }

  await db.orm.public.Note.create({ senderId: session.user.id, body });

  revalidatePath("/notas");
  revalidatePath("/inicio");
  return { ok: true };
}
