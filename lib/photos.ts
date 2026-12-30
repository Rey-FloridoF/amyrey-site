import { db } from "@/prisma/db";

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

export async function countPhotos(): Promise<number> {
  const result = await db.orm.public.Photo.aggregate((a) => ({
    value: a.count(),
  }));
  return result.value;
}

export async function listPhotos(): Promise<GalleryPhoto[]> {
  const rows = await db.orm.public.Photo
    .select(
      "id",
      "publicId",
      "secureUrl",
      "width",
      "height",
      "format",
      "bytes",
      "caption",
      "createdAt"
    )
    .include("user", (u) => u.select("name"))
    .orderBy([(p) => p.createdAt.desc(), (p) => p.id.desc()])
    .all();

  return rows.map((row) => ({
    id: row.id,
    publicId: row.publicId,
    secureUrl: row.secureUrl,
    width: row.width,
    height: row.height,
    format: row.format,
    bytes: row.bytes,
    caption: row.caption,
    uploaderName: row.user?.name ?? "Nosotros",
    dateLabel: formatDateLabel(row.createdAt),
  }));
}
