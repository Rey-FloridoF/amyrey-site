import { Suspense } from "react";
import { redirect } from "next/navigation";
import { SetupForm } from "@/components/auth/setup-form";
import { AmbientBackground } from "@/components/romantic/ambient-background";
import { LoadingCard } from "@/components/romantic/loading-card";
import { hasAccounts } from "@/lib/auth";

async function SetupGate() {
  if (await hasAccounts()) redirect("/");

  return <SetupForm />;
}

export default function SetupPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <AmbientBackground />
      <Suspense fallback={<LoadingCard label="Preparando nuestras cuentas..." />}>
        <SetupGate />
      </Suspense>
    </main>
  );
}
