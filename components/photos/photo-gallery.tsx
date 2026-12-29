"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  CloudUpload,
  ImagePlus,
  LoaderCircle,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  deletePhoto,
  registerPhoto,
  requestPhotoUploadSignature,
  type PhotoUploadSignature,
} from "@/app/actions/photos";
import { MAX_PHOTO_BYTES, MAX_PHOTO_MB } from "@/lib/constants";
import type { GalleryPhoto } from "@/lib/photos";

type PendingUpload = {
  id: string;
  name: string;
  previewUrl: string;
  progress: number;
  status: "uploading" | "saving" | "error";
  error?: string;
};

function uploadToCloudinary(
  file: File,
  signature: Extract<PhotoUploadSignature, { ok: true }>,
  onProgress: (percent: number) => void
): Promise<{ publicId: string }> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signature.apiKey);
    formData.append("timestamp", String(signature.timestamp));
    formData.append("signature", signature.signature);
    formData.append("folder", signature.folder);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", signature.uploadUrl, true);
    xhr.timeout = 120_000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      let payload: {
        public_id?: unknown;
        error?: { message?: unknown };
      } | null = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && typeof payload?.public_id === "string") {
        resolve({ publicId: payload.public_id });
        return;
      }

      const message =
        typeof payload?.error?.message === "string"
          ? payload.error.message
          : "No se pudo subir la foto a Cloudinary.";
      reject(new Error(message));
    };

    xhr.onerror = () => {
      reject(new Error("Revisa tu conexión e inténtalo de nuevo."));
    };
    xhr.ontimeout = () => {
      reject(new Error("La subida tardó demasiado. Inténtalo de nuevo."));
    };

    xhr.send(formData);
  });
}

type LightboxPhoto = GalleryPhoto & { index: number };

function Lightbox({ photo, photos, onClose }: { photo: LightboxPhoto; photos: GalleryPhoto[]; onClose: () => void }) {
  const router = useRouter();
  const [index, setIndex] = useState(photo.index);
  const total = photos.length;

  const prev = () => {
    setIndex((i) => (i <= 0 ? total - 1 : i - 1));
  };
  const next = () => {
    setIndex((i) => (i >= total - 1 ? 0 : i + 1));
  };

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        prev();
      } else if (e.key === "ArrowRight") {
        next();
      }
    },
    [onClose, total]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-8"
      whileHover={{ scale: 1.02 }}
    >
      <motion.figure
        className="relative max-w-full max-h-[80vh] w-full rounded-lg border border-white/10 shadow-2xl shadow-black/30"
        whileHover={{ scale: 1.01 }}
      >
        <Image
          src={photo.secureUrl}
          alt={`Nuestro recuerdo`}
          className="object-contain max-w-full max-h-full"
          fill
        />

        <button
          onClick={onClose}
          className="absolute top-4 left-4 rounded-full bg-black/40 p-2 hover:bg-black/50 transition-colors"
          aria-label="Cerrar"
        >
          <X className="size-6 text-white" />
        </button>

        <button
          onClick={prev}
          className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-black/40 p-2 hover:bg-black/50 transition-colors hidden sm:block"
          aria-label="Foto anterior"
        >
          <ChevronLeft className="size-5 text-white" />
        </button>

        <button
          onClick={next}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-black/40 p-2 hover:bg-black/50 transition-colors hidden sm:block"
          aria-label="Foto siguiente"
        >
          <ChevronRight className="size-5 text-white" />
        </button>
      </motion.figure>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {total > 1 && (
          <div className="flex gap-1">
            <button
              onClick={prev}
              className="rounded-full bg-white/10 p-1.5 hover:bg-white/20 transition-colors"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={next}
              className="rounded-full bg-white/10 p-1.5 hover:bg-white/20 transition-colors"
              aria-label="Foto siguiente"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function PhotoGallery({
  photos,
  configured,
}: {
  photos: GalleryPhoto[];
  configured: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<LightboxPhoto | null>(null);

  function updatePending(id: string, patch: Partial<PendingUpload>) {
    setPending((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function removePending(id: string) {
    setPending((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  async function handleFiles(fileList: FileList | File[]) {
    if (!configured || uploading) return;

    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError(null);
    setNotice(null);

    const accepted: File[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setError(`"${file.name}" no es una imagen.`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setError(`"${file.name}" supera los ${MAX_PHOTO_MB} MB permitidos.`);
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length === 0) return;

    const jobs = accepted.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setPending((prev) => [
      ...prev,
      ...jobs.map((job) => ({
        id: job.id,
        name: job.file.name,
        previewUrl: job.previewUrl,
        progress: 0,
        status: "uploading" as const,
      })),
    ]);
    setUploading(true);

    let uploadedCount = 0;

    for (const job of jobs) {
      try {
        const signature = await requestPhotoUploadSignature();
        if (!signature.ok) throw new Error(signature.error);

        const uploaded = await uploadToCloudinary(
          job.file,
          signature,
          (progress) => updatePending(job.id, { progress })
        );

        updatePending(job.id, { status: "saving", progress: 100 });

        const saved = await registerPhoto({ publicId: uploaded.publicId });
        if (!saved.ok) throw new Error(saved.error);

        uploadedCount += 1;
        removePending(job.id);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "No se pudo subir la foto.";
        updatePending(job.id, { status: "error", error: message });
      }
    }

    setUploading(false);

    if (uploadedCount > 0) {
      setNotice(
        uploadedCount === 1
          ? "¡Foto guardada en nuestros recuerdos!"
          : `¡${uploadedCount} fotos guardadas en nuestros recuerdos!`
      );
      router.refresh();
    }
  }

  async function handleDelete(photo: GalleryPhoto) {
    if (deletingId !== null) return;
    const confirmed = window.confirm(
      "¿Eliminar esta foto? También se borrará de Cloudinary y no se podrá recuperar."
    );
    if (!confirmed) return;

    setError(null);
    setNotice(null);
    setDeletingId(photo.id);

    try {
      const result = await deletePhoto(photo.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice("Foto eliminada.");
      router.refresh();
    } catch {
      setError("No se pudo eliminar la foto. Inténtalo de nuevo.");
    } finally {
      setDeletingId(null);
    }
  }

  const hasItems = photos.length > 0 || pending.length > 0;

  return (
    <section id="recuerdos" className="w-full space-y-6 text-left">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-semibold text-primary sm:text-4xl">
            Nuestros recuerdos
          </h2>
          <p className="text-sm text-muted-foreground">
            Las fotos que hacen nuestra historia, guardadas solo aquí.
          </p>
        </div>
        {photos.length > 0 && (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {photos.length} {photos.length === 1 ? "foto" : "fotos"}
          </span>
        )}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (configured && !uploading) setDragActive(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            setDragActive(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          if (configured && !uploading) {
            void handleFiles(event.dataTransfer.files);
          }
        }}
        className={`rounded-3xl border-2 border-dashed p-6 transition-all duration-300 sm:p-8 ${
          dragActive
            ? "border-primary bg-primary/10 shadow-lg shadow-primary/10"
            : "border-primary/25 bg-background/50"
        } ${!configured ? "opacity-80" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          disabled={!configured || uploading}
          onChange={(event) => {
            if (event.target.files) void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <div className="flex flex-col items-center gap-4 text-center">
          <motion.span
            animate={dragActive ? { scale: 1.15, rotate: -6 } : { scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20"
          >
            <CloudUpload className="size-7" strokeWidth={1.7} />
          </motion.span>

          {configured ? (
            <>
              <div className="space-y-1">
                <p className="font-display text-xl font-semibold text-foreground">
                  {uploading
                    ? "Guardando nuestras fotos..."
                    : dragActive
                      ? "Suéltalas aquí"
                      : "Arrastra tus fotos aquí"}
                </p>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, WebP o HEIC · máximo {MAX_PHOTO_MB} MB por foto
                </p>
              </div>

              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="romantic-button inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {uploading ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <ImagePlus className="size-4" />
                )}
                {uploading ? "Subiendo..." : "Elegir fotos"}
              </button>
            </>
          ) : (
            <p className="max-w-sm text-sm text-muted-foreground">
              Cloudinary aún no está configurado. Añade tus credenciales en{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.env.local</code>{" "}
              y reinicia la web para empezar a guardar fotos.
            </p>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.p
            key={error}
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </motion.p>
        )}
        {notice && !error && (
          <motion.p
            key={notice}
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="flex items-center gap-2 rounded-2xl bg-primary/10 px-4 py-3 text-sm text-primary"
          >
            <Check className="size-4 shrink-0" />
            {notice}
          </motion.p>
        )}
      </AnimatePresence>

      {!hasItems ? (
        <div className="animate-rise-in flex flex-col items-center gap-3 rounded-3xl border border-primary/15 bg-background/40 px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ImagePlus className="size-6" strokeWidth={1.6} />
          </span>
          <p className="font-display text-2xl font-semibold text-primary">
            Aún no hay fotos
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            La primera puede ser nuestra favorita. Súbela y empieza a llenar
            este rincón de recuerdos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence initial={false}>
            {pending.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className="relative aspect-square overflow-hidden rounded-3xl border border-primary/20 bg-card shadow-lg shadow-primary/5"
              >
                <Image
                  src={item.previewUrl}
                  alt=""
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover opacity-60"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-foreground/45 p-3 text-center text-[11px] font-medium text-white">
                  {item.status === "error" ? (
                    <>
                      <p className="rounded-lg bg-black/40 px-2 py-1 leading-snug">
                        {item.error ?? "No se pudo subir"}
                      </p>
                      <button
                        type="button"
                        onClick={() => removePending(item.id)}
                        aria-label="Descartar foto con error"
                        className="rounded-full bg-white/20 p-1.5 transition-colors hover:bg-white/35"
                      >
                        <X className="size-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <LoaderCircle className="size-6 animate-spin" />
                      <span>
                        {item.status === "saving"
                          ? "Guardando..."
                          : `Subiendo ${item.progress}%`}
                      </span>
                    </>
                  )}
                </div>

                {item.status !== "error" && (
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/25">
                    <motion.div
                      className="h-full bg-primary"
                      animate={{ width: `${item.progress}%` }}
                      transition={{ ease: "easeOut", duration: 0.25 }}
                    />
                  </div>
                )}
              </motion.div>
            ))}

            {photos.map((photo, index) => (
              <motion.figure
                key={photo.id}
                layout
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(index, 8) * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group relative aspect-square overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-lg shadow-primary/5"
                onClick={() => setLightboxOpen(true)}
                whileHover={{ scale: 1.02 }}
              >
                <Image
                  src={photo.secureUrl}
                  alt={`Nuestro recuerdo del ${photo.dateLabel}`}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100" />

                <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-[11px] font-medium text-white/90">
                  {photo.dateLabel} · {photo.uploaderName}
                </figcaption>

                <button
                  type="button"
                  onClick={() => void handleDelete(photo)}
                  disabled={deletingId !== null}
                  aria-label="Eliminar foto"
                  className="absolute top-2.5 right-2.5 rounded-full bg-black/45 p-2 text-white opacity-100 backdrop-blur-sm transition-all hover:bg-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingId === photo.id ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </button>
              </motion.figure>
            ))}
          </AnimatePresence>
        </div>
      )}

      {lightboxOpen && lightboxPhoto && (
        <Lightbox
          photo={lightboxPhoto}
          photos={photos.map((p, i) => ({ ...p, index: i }))}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </section>
  );
}
