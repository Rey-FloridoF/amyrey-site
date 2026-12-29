import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AmbientBackground } from "@/components/romantic/ambient-background";
import { CoupleHeader } from "@/components/romantic/couple-header";
import { LoadingCard } from "@/components/romantic/loading-card";
import { getSession } from "@/lib/auth";

async function AuthGuard({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/");

  return (
    <>
      <CoupleHeader name={session.user.name} sex={session.user.sex} />
      <div className="relative z-10 flex-1">{children}</div>
    </>
  );
}

export default function CoupleLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <AmbientBackground />
      <Suspense fallback={<LoadingCard />}>
        <AuthGuard>{children}</AuthGuard>
      </Suspense>
    </div>
  );
}
