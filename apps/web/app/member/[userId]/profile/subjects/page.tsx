export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { SubjectsEditorShell } from "@/components/member/profile/subjects-editor-shell";
import { getSubjectsEditorData } from "@/lib/member/subject-data";
import { memberProfileSectionRoute, parseMemberUserIdParam } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileSubjectsPageProps = {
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

export default async function ProfileSubjectsPage({ params, searchParams }: ProfileSubjectsPageProps) {
  const [{ userId: rawUserId }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileSectionRoute(sessionMember.userId, "subjects"));
  }

  const { subjectOptions, subjects } = await getSubjectsEditorData(sessionMember.userId);
  const returnTo = readSearchParamValue(resolvedSearchParams.returnTo);

  return (
    <SubjectsEditorShell
      userId={sessionMember.userId}
      subjectOptions={subjectOptions}
      initialSubjects={subjects}
      backHref={returnTo ?? undefined}
      backLabel={returnTo === "/member/profile-visits/profile-tips" ? "Back to Profile Tips" : undefined}
    />
  );
}
