export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { completeOAuthSignup } from "@/app/auth/sign-up/actions";

type OAuthCompletePageProps = {
  searchParams: Promise<{ signup?: string }>;
};

export default async function OAuthCompletePage({ searchParams }: OAuthCompletePageProps) {
  const params = await searchParams;

  if (!params.signup) {
    redirect("/auth/sign-up");
  }

  await completeOAuthSignup(params.signup);

  redirect("/auth/post-login");
}
