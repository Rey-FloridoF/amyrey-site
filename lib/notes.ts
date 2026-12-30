import { db } from "@/prisma/db";
import type { Sex } from "@/lib/auth";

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

export async function listNotes(): Promise<ChatNote[]> {
  const now = new Date();

  const rows = await db.orm.public.Note
    .select("id", "body", "senderId", "createdAt")
    .include("user", (u) => u.select("name", "sex"))
    .orderBy([(n) => n.createdAt.asc(), (n) => n.id.asc()])
    .all();

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    senderId: row.senderId,
    senderName: row.user?.name ?? "Tu amor",
    senderSex: (row.user?.sex as Sex | undefined) ?? "female",
    timeLabel: `${pad(row.createdAt.getHours())}:${pad(row.createdAt.getMinutes())}`,
    dateLabel: formatDateLabel(row.createdAt, now),
    dateKey: `${row.createdAt.getFullYear()}-${pad(row.createdAt.getMonth() + 1)}-${pad(row.createdAt.getDate())}`,
  }));
}

export async function countNotes(): Promise<number> {
  const result = await db.orm.public.Note.aggregate((a) => ({
    value: a.count(),
  }));
  return result.value;
}

export async function getPartnerName(currentUserId: number): Promise<string> {
  const partner = await db.orm.public.User
    .where((u) => u.id.neq(currentUserId))
    .select("name")
    .first();
  return partner?.name ?? "tu amor";
}
