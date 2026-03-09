export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberActivityCenterRoute,
  memberVerificationRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

export default async function MemberPage() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  redirect(memberVerificationRoute(sessionMember.userId));
}
