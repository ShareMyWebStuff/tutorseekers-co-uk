export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import {
  memberProfileExamsRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type LegacyQualificationsPageProps = {
  params: Promise<{ userId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParamValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "string" && item.trim().length > 0);
    return first ? first.trim() : null;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
}

function buildQualificationsRedirectHref(userId: number, returnTo: string | null): string {
  const baseRoute = memberProfileExamsRoute(userId);
  if (!returnTo) {
    return baseRoute;
  }

  return `${baseRoute}?returnTo=${encodeURIComponent(returnTo)}`;
}

export default async function LegacyQualificationsPage({
  params,
  searchParams
}: LegacyQualificationsPageProps) {
  const { userId: rawUserId } = await params;
  const resolvedSearchParams = await searchParams;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(
      buildQualificationsRedirectHref(
        sessionMember.userId,
        readSearchParamValue(resolvedSearchParams.returnTo)
      )
    );
  }

  redirect(
    buildQualificationsRedirectHref(
      sessionMember.userId,
      readSearchParamValue(resolvedSearchParams.returnTo)
    )
  );
}
