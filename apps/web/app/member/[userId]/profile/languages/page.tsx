export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { LanguagesEditorPage } from "@/components/member/profile/languages-editor-page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLanguagesEditorData } from "@/lib/member/language-data";
import { memberProfileSectionRoute, parseMemberUserIdParam } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileLanguagesPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileLanguagesPage({ params }: ProfileLanguagesPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileSectionRoute(sessionMember.userId, "languages"));
  }

  const { languageOptions, proficiencyOptions, languages } = await getLanguagesEditorData(
    sessionMember.userId
  );

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="mx-auto w-full max-w-[980px] border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-3 border-b border-[#dfe7ef] text-center">
            <CardTitle className="text-2xl text-[#1c4966] md:text-3xl">Languages</CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <LanguagesEditorPage
              userId={sessionMember.userId}
              languageOptions={languageOptions}
              proficiencyOptions={proficiencyOptions}
              initialLanguages={languages}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
