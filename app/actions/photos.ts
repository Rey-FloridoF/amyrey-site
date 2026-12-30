"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/prisma/db";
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

  const existing = await db.orm.public.Photo
    .select("id")
    .where({ publicId })
    .first();
  if (existing) return { ok: true };

  const image = await fetchCloudinaryImage(publicId);
  if (!image) {
    return { ok: false, error: "No se encontró la foto en Cloudinary." };
  }

  try {
    await db.orm.public.Photo.create({
      publicId: image.publicId,
      secureUrl: image.secureUrl,
      width: image.width,
      height: image.height,
      format: image.format,
      bytes: image.bytes,
      uploadedById: session.user.id,
    });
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

  const photo = await db.orm.public.Photo
    .select("id", "publicId")
    .first({ id: photoId });
  if (!photo) {
    return { ok: false, error: "La foto ya no existe." };
  }

  const destroyed = await destroyCloudinaryImage(photo.publicId);
  if (!destroyed) {
    return { ok: false, error: "No se pudo eliminar la foto de Cloudinary." };
  }

  await db.orm.public.Photo.where({ id: photoId }).deleteAll();
  revalidatePath("/recuerdos");
  revalidatePath("/inicio");
  return { ok: true };
}
