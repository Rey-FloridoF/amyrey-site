import { eq } from "drizzle-orm";
import { couple, db } from "@/db";

export function getMetDate(): string | null {
  const row = db
    .select({ metDate: couple.metDate })
    .from(couple)
    .where(eq(couple.id, 1))
    .get();
  return row?.metDate ?? null;
}
