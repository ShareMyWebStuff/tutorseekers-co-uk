export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { AvailabilityOverridesEditorPage } from "@/components/member/profile/availability-overrides-editor-page";
import { EditPageShell } from "@/components/member/profile/edit-page-shell";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getMemberAvailabilityOverridesEditorData } from "@/lib/member/availability-service";
import {
  memberActivityCenterRoute,
  memberProfileRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileHolidaysIllnessPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileHolidaysIllnessPage({
  params
}: ProfileHolidaysIllnessPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);

  if (!routeUserId || routeUserId !== sessionMember.userId || roleFlags.isAdmin) {
    redirect(memberProfileRoute(sessionMember.userId));
  }

  const editorData = await getMemberAvailabilityOverridesEditorData(sessionMember.userId);

  return (
    <EditPageShell
      userId={sessionMember.userId}
      title="Holidays / Illness"
      description="Block dates and times when you are unavailable, such as holidays, sickness, or other time away."
      backHref={memberActivityCenterRoute(sessionMember.userId)}
      backLabel="Back to Activity Centre"
    >
      <AvailabilityOverridesEditorPage initialData={editorData} />
    </EditPageShell>
  );
}
