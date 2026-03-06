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
};

export default async function LegacyQualificationsPage({ params }: LegacyQualificationsPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileExamsRoute(sessionMember.userId));
  }

  redirect(memberProfileExamsRoute(sessionMember.userId));
}

