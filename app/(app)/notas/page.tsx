import { redirect } from "next/navigation";
import { LoveNotesChat } from "@/components/notes/love-notes-chat";
import { getSession } from "@/lib/auth";
import { getPartnerName, listNotes } from "@/lib/notes";

export const instant = false;

export default async function NotasPage() {
  const session = await getSession();
  if (!session) redirect("/");

  const [notes, partnerName] = await Promise.all([
    listNotes(),
    getPartnerName(session.user.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-5 sm:py-10">
      <LoveNotesChat
        notes={notes}
        currentUserId={session.user.id}
        partnerName={partnerName}
      />
    </main>
  );
}
