import "server-only";

import { redirect } from "next/navigation";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

export type AdminRouteContext = {
  adminUserId: number;
  activityCenterHref: string;
};

export async function requireAdminRouteAccess(): Promise<AdminRouteContext> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const activityCenterHref = memberActivityCenterRoute(sessionMember.userId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isAdmin) {
    redirect(activityCenterHref);
  }

  return {
    adminUserId: sessionMember.userId,
    activityCenterHref
  };
}

