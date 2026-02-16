export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { OAuthCompleteClient } from "@/components/auth/oauth-complete-client";
import { completeOAuthSignup } from "@/app/auth/sign-up/actions";

type OAuthCompletePageProps = {
  searchParams: Promise<{ accountType?: string; agreedAccountChecks?: string }>;
};

export default async function OAuthCompletePage({ searchParams }: OAuthCompletePageProps) {
  const params = await searchParams;

  const accountType = params.accountType;
  const agreedAccountChecks = params.agreedAccountChecks === "1";

  if (accountType !== "P" && accountType !== "S" && accountType !== "T") {
    redirect("/auth/sign-up");
  }

  await completeOAuthSignup({ accountType, agreedAccountChecks });

  return (
    <main className="mx-auto w-full max-w-[1280px] p-6 sm:p-8">
      <section className="mx-auto w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Completing signup</h1>
        <OAuthCompleteClient />
      </section>
    </main>
  );
}