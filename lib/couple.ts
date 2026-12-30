import { db } from "@/prisma/db";

export async function getMetDate(): Promise<string | null> {
  const row = await db.orm.public.Couple
    .select("metDate")
    .first({ id: 1 });
  return row?.metDate ?? null;
}
