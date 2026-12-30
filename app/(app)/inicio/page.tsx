import { redirect } from "next/navigation";
import { HeartMark } from "@/components/romantic/heart-mark";
import { ImportantDates } from "@/components/romantic/important-dates";
import { RelationshipCounter } from "@/components/romantic/relationship-counter";
import { WelcomeCards } from "@/components/romantic/welcome-cards";
import { getSession } from "@/lib/auth";
import { getMetDate } from "@/lib/couple";
import { getImportantDates } from "@/lib/dates";
import { countNotes } from "@/lib/notes";
import { countPendingPlans, countPlans } from "@/lib/plans";
import { countPhotos } from "@/lib/photos";
import { listCoupleProfiles } from "@/lib/users";

export const instant = false;

export default async function InicioPage() {
  const session = await getSession();
  if (!session) redirect("/");

  const greeting = session.user.sex === "female" ? "Bienvenida" : "Bienvenido";
  const [metDate, people, photosCount, notesCount, plansCount, pendingPlansCount] =
    await Promise.all([
      getMetDate(),
      listCoupleProfiles(),
      countPhotos(),
      countNotes(),
      countPlans(),
      countPendingPlans(),
    ]);
  const reminders = getImportantDates({ metDate, people });
  const counts = {
    photos: photosCount,
    notes: notesCount,
    plans: plansCount,
    pendingPlans: pendingPlansCount,
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 px-5 py-14 text-center sm:py-16">
      <div className="animate-rise-in flex flex-col items-center gap-4">
        <HeartMark className="size-14 animate-heartbeat drop-shadow-md" />
        <p className="text-xs font-semibold tracking-[0.3em] text-primary/70 uppercase">
          Nuestro espacio
        </p>
        <h1 className="font-display text-5xl font-semibold tracking-tight text-primary sm:text-6xl">
          {greeting}, {session.user.name}
        </h1>
        <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
          Qué bonito tener este rincón solo para nosotros. Aquí guardaremos todo
          lo que hace especial nuestra historia.
        </p>
      </div>

      <RelationshipCounter metDate={metDate} />

      <div className="w-full max-w-4xl">
        <ImportantDates reminders={reminders} people={people} />
      </div>

      <div className="w-full">
        <WelcomeCards counts={counts} />
      </div>
    </main>
  );
}
