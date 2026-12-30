import { db } from "@/prisma/db";
import type { Sex } from "@/lib/auth";

export type CoupleProfile = {
  id: number;
  name: string;
  sex: Sex;
  birthDate: string | null;
};

export async function listCoupleProfiles(): Promise<CoupleProfile[]> {
  const rows = await db.orm.public.User
    .select("id", "name", "sex", "birthDate")
    .orderBy((u) => u.id.asc())
    .all();

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    sex: row.sex as Sex,
    birthDate: row.birthDate,
  }));
}
