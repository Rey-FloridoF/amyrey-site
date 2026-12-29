import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { AmbientBackground } from "@/components/romantic/ambient-background";
import { LoadingCard } from "@/components/romantic/loading-card";
import { getSession, hasAccounts } from "@/lib/auth";

async function LoginGate({
  searchParams,
}: {
  searchParams: Promise<{ creado?: string }>;
}) {
  const [session, params] = await Promise.all([getSession(), searchParams]);
  if (session) redirect("/inicio");

  return (
    <LoginForm
      needsSetup={!(await hasAccounts())}
      created={params.creado === "1"}
    />
  );
}

export default function Home({
  searchParams,
}: {
  searchParams: Promise<{ creado?: string }>;
}) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <AmbientBackground />
      <Suspense fallback={<LoadingCard label="Preparando el amor..." />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
