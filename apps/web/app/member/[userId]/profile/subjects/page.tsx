export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { SubjectsEditorShell } from "@/components/member/profile/subjects-editor-shell";
import { getSubjectsEditorData } from "@/lib/member/subject-data";
import { memberProfileSectionRoute, parseMemberUserIdParam } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileSubjectsPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileSubjectsPage({ params }: ProfileSubjectsPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileSectionRoute(sessionMember.userId, "subjects"));
  }

  const { subjectOptions, subjects } = await getSubjectsEditorData(sessionMember.userId);

  return (
    <SubjectsEditorShell
      userId={sessionMember.userId}
      subjectOptions={subjectOptions}
      initialSubjects={subjects}
    />
  );
}
