export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { MemberPlaceholderPage } from "@/components/member/member-placeholder-page";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

export default async function MemberPage() {
  const sessionMember = await getSessionMemberContext();

  if (sessionMember && getMemberRoleFlags(sessionMember.accountType).isTutor) {
    redirect(memberProfileSectionRoute(sessionMember.userId, "availability"));
  }

  return <MemberPlaceholderPage title="Schedule or Diary" />;
}
