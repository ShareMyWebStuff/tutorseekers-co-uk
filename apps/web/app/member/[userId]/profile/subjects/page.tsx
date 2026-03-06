export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { SubjectsEditorPage } from "@/components/member/profile/subjects-editor-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="mx-auto w-full max-w-[980px] border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-3 border-b border-[#dfe7ef] text-center">
            <CardTitle className="text-2xl text-[#1c4966] md:text-3xl">Subjects</CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <SubjectsEditorPage
              userId={sessionMember.userId}
              subjectOptions={subjectOptions}
              initialSubjects={subjects}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
