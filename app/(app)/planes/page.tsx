import { redirect } from "next/navigation";
import { PlansBoard } from "@/components/plans/plans-board";
import { getSession } from "@/lib/auth";
import { listPlans } from "@/lib/plans";

export const instant = false;

export default async function PlanesPage() {
  const session = await getSession();
  if (!session) redirect("/");

  const plans = await listPlans();

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:py-14">
      <div className="mb-7 space-y-1.5 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-primary/70 uppercase">
          Lo que viene
        </p>
        <h1 className="font-display text-4xl font-semibold text-primary sm:text-5xl">
          Nuestros planes
        </h1>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
          Citas, viajes y pequeños detalles que quieren vivir juntos.
        </p>
      </div>
      <PlansBoard plans={plans} />
    </main>
  );
}
