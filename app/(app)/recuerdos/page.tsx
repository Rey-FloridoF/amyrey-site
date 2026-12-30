import { redirect } from "next/navigation";
import { PhotoGallery } from "@/components/photos/photo-gallery";
import { getSession } from "@/lib/auth";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { listPhotos } from "@/lib/photos";

export const instant = false;

export default async function RecuerdosPage() {
  const session = await getSession();
  if (!session) redirect("/");

  const photos = await listPhotos();

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:py-14">
      <PhotoGallery photos={photos} configured={isCloudinaryConfigured()} />
    </main>
  );
}
