import { asc } from "drizzle-orm";
import { db, users, type Sex } from "@/db";

export type CoupleProfile = {
  id: number;
  name: string;
  sex: Sex;
  birthDate: string | null;
};

export function listCoupleProfiles(): CoupleProfile[] {
  return db
    .select({
      id: users.id,
      name: users.name,
      sex: users.sex,
      birthDate: users.birthDate,
    })
    .from(users)
    .orderBy(asc(users.id))
    .all();
}
