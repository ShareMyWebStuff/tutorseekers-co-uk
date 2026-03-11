export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { resolvePostLoginRedirectPath } from "@/lib/auth-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type PostLoginRedirectPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(
  value: string | string[] | undefined
): string | null {
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "string" && item.trim().length > 0);
    return first?.trim() ?? null;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
}

export default async function PostLoginRedirectPage({
  searchParams
}: PostLoginRedirectPageProps) {
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const redirectTo = resolvePostLoginRedirectPath(readSearchParam((await searchParams).redirectTo));
  if (redirectTo !== "/auth/post-login") {
    redirect(redirectTo);
  }

  redirect(`/member/${sessionMember.userId}/activity-center`);
}
