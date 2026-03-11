export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { AvailabilityEditorPage } from "@/components/member/profile/availability-editor-page";
import { EditPageShell } from "@/components/member/profile/edit-page-shell";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getTutorAvailabilityEditorData } from "@/lib/member/availability-service";
import { memberProfileRoute, parseMemberUserIdParam } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileAvailabilityPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileAvailabilityPage({
  params
}: ProfileAvailabilityPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);

  if (!routeUserId || routeUserId !== sessionMember.userId || !roleFlags.isTutor) {
    redirect(memberProfileRoute(sessionMember.userId));
  }

  const editorData = await getTutorAvailabilityEditorData(sessionMember.userId);

  return (
    <EditPageShell
      userId={sessionMember.userId}
      title="Tutoring Availability"
      description="Manage your recurring teaching hours, one-off availability, and blocked periods."
    >
      <AvailabilityEditorPage initialData={editorData} />
    </EditPageShell>
  );
}
