import { asc, count, eq, ne } from "drizzle-orm";
import { db, notes, users, type Sex } from "@/db";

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

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDateLabel(date: Date, now: Date): string {
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return "Hoy";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();
  if (isYesterday) return "Ayer";

  return `${date.getDate()} ${MONTHS_ES[date.getMonth()]} ${date.getFullYear()}`;
}

export type ChatNote = {
  id: number;
  body: string;
  senderId: number;
  senderName: string;
  senderSex: Sex;
  timeLabel: string;
  dateLabel: string;
  dateKey: string;
};

export function listNotes(): ChatNote[] {
  const now = new Date();

  return db
    .select({
      id: notes.id,
      body: notes.body,
      senderId: notes.senderId,
      senderName: users.name,
      senderSex: users.sex,
      createdAt: notes.createdAt,
    })
    .from(notes)
    .innerJoin(users, eq(notes.senderId, users.id))
    .orderBy(asc(notes.createdAt), asc(notes.id))
    .all()
    .map((row) => ({
      id: row.id,
      body: row.body,
      senderId: row.senderId,
      senderName: row.senderName,
      senderSex: row.senderSex,
      timeLabel: `${pad(row.createdAt.getHours())}:${pad(row.createdAt.getMinutes())}`,
      dateLabel: formatDateLabel(row.createdAt, now),
      dateKey: `${row.createdAt.getFullYear()}-${pad(row.createdAt.getMonth() + 1)}-${pad(row.createdAt.getDate())}`,
    }));
}

export function countNotes(): number {
  return db.select({ value: count() }).from(notes).get()?.value ?? 0;
}

export function getPartnerName(currentUserId: number): string {
  const partner = db
    .select({ name: users.name })
    .from(users)
    .where(ne(users.id, currentUserId))
    .limit(1)
    .get();
  return partner?.name ?? "tu amor";
}
