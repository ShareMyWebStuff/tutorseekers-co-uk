import "server-only";

import { redirect } from "next/navigation";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberActivityCenterRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

export async function requireTutorMediaRouteAccess(rawMemberId: string): Promise<{ userId: number }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const routeMemberId = parseMemberUserIdParam(rawMemberId);
  if (!routeMemberId || routeMemberId !== sessionMember.userId) {
    redirect(`/members/${sessionMember.userId}/profile/media/profile/photo/view`);
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  return { userId: sessionMember.userId };
}
