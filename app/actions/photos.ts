"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, photos } from "@/db";
import { getSession } from "@/lib/auth";
import {
  createImageUploadSignature,
  destroyCloudinaryImage,
  fetchCloudinaryImage,
  isCloudinaryConfigured,
} from "@/lib/cloudinary";

export type PhotoUploadSignature =
  | {
      ok: true;
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      signature: string;
      uploadUrl: string;
    }
  | { ok: false; error: string };

export async function requestPhotoUploadSignature(): Promise<PhotoUploadSignature> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }
  if (!isCloudinaryConfigured()) {
    return {
      ok: false,
      error: "Cloudinary no está configurado en el servidor.",
    };
  }

  try {
    return { ok: true, ...createImageUploadSignature() };
  } catch {
    return { ok: false, error: "No se pudo preparar la subida de la foto." };
  }
}

export type RegisterPhotoResult = { ok: true } | { ok: false; error: string };

export async function registerPhoto(input: {
  publicId: string;
}): Promise<RegisterPhotoResult> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }

  const publicId = typeof input?.publicId === "string" ? input.publicId : "";
  if (!publicId) {
    return { ok: false, error: "La foto no es válida." };
  }

  const existing = db
    .select({ id: photos.id })
    .from(photos)
    .where(eq(photos.publicId, publicId))
    .get();
  if (existing) return { ok: true };

  const image = await fetchCloudinaryImage(publicId);
  if (!image) {
    return { ok: false, error: "No se encontró la foto en Cloudinary." };
  }

  try {
    db.insert(photos)
      .values({
        publicId: image.publicId,
        secureUrl: image.secureUrl,
        width: image.width,
        height: image.height,
        format: image.format,
        bytes: image.bytes,
        uploadedById: session.user.id,
      })
      .run();
  } catch {
    return { ok: false, error: "No se pudo guardar la foto en el álbum." };
  }

  revalidatePath("/recuerdos");
  revalidatePath("/inicio");
  return { ok: true };
}

export async function deletePhoto(
  photoId: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) {
    return { ok: false, error: "Tu sesión expiró. Vuelve a entrar." };
  }
  if (!Number.isInteger(photoId) || photoId <= 0) {
    return { ok: false, error: "La foto no es válida." };
  }

  const photo = db
    .select({ id: photos.id, publicId: photos.publicId })
    .from(photos)
    .where(eq(photos.id, photoId))
    .get();
  if (!photo) {
    return { ok: false, error: "La foto ya no existe." };
  }

  const destroyed = await destroyCloudinaryImage(photo.publicId);
  if (!destroyed) {
    return { ok: false, error: "No se pudo eliminar la foto de Cloudinary." };
  }

  db.delete(photos).where(eq(photos.id, photoId)).run();
  revalidatePath("/recuerdos");
  revalidatePath("/inicio");
  return { ok: true };
}
