export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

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

  redirect("/auth/post-login");
}
