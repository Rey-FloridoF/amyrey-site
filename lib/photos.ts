import { count, desc, eq } from "drizzle-orm";
import { db, photos, users } from "@/db";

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

function formatDateLabel(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS_ES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export type GalleryPhoto = {
  id: number;
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  caption: string | null;
  uploaderName: string;
  dateLabel: string;
};

export function countPhotos(): number {
  return db.select({ value: count() }).from(photos).get()?.value ?? 0;
}

export function listPhotos(): GalleryPhoto[] {
  return db
    .select({
      id: photos.id,
      publicId: photos.publicId,
      secureUrl: photos.secureUrl,
      width: photos.width,
      height: photos.height,
      format: photos.format,
      bytes: photos.bytes,
      caption: photos.caption,
      uploaderName: users.name,
      createdAt: photos.createdAt,
    })
    .from(photos)
    .innerJoin(users, eq(photos.uploadedById, users.id))
    .orderBy(desc(photos.createdAt), desc(photos.id))
    .all()
    .map((row) => ({
      id: row.id,
      publicId: row.publicId,
      secureUrl: row.secureUrl,
      width: row.width,
      height: row.height,
      format: row.format,
      bytes: row.bytes,
      caption: row.caption,
      uploaderName: row.uploaderName,
      dateLabel: formatDateLabel(row.createdAt),
    }));
}
