import { v2 as cloudinary } from "cloudinary";

export type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
};

function normalizeFolder(value: string): string {
  const cleaned = value
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/{2,}/g, "/");
  if (!cleaned || cleaned.includes("..")) return "amyrey";
  return cleaned;
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) return null;

  return {
    cloudName,
    apiKey,
    apiSecret,
    folder: normalizeFolder(process.env.CLOUDINARY_FOLDER ?? "amyrey"),
  };
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}

function requireConfig(): CloudinaryConfig {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error(
      "Cloudinary no está configurado. Revisa las variables en .env.local."
    );
  }
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
  return config;
}

export function createImageUploadSignature() {
  const config = requireConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { timestamp, folder: config.folder };
  const signature = cloudinary.utils.api_sign_request(
    params,
    config.apiSecret
  );

  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder: config.folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
  };
}

export function isValidPhotoPublicId(publicId: string): boolean {
  const config = getCloudinaryConfig();
  if (!config) return false;
  if (!/^[A-Za-z0-9][A-Za-z0-9_\-./]*$/.test(publicId)) return false;
  if (publicId.includes("..")) return false;
  return publicId.startsWith(`${config.folder}/`);
}

export type CloudinaryImage = {
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
};

export async function fetchCloudinaryImage(
  publicId: string
): Promise<CloudinaryImage | null> {
  if (!isValidPhotoPublicId(publicId)) return null;
  requireConfig();

  try {
    const resource = await cloudinary.api.resource(publicId, {
      resource_type: "image",
    });

    return {
      publicId: resource.public_id,
      secureUrl: resource.secure_url,
      width: resource.width,
      height: resource.height,
      format: resource.format,
      bytes: resource.bytes,
    };
  } catch {
    return null;
  }
}

export async function destroyCloudinaryImage(
  publicId: string
): Promise<boolean> {
  if (!isValidPhotoPublicId(publicId)) return false;
  requireConfig();

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
    return result.result === "ok" || result.result === "not found";
  } catch {
    return false;
  }
}
