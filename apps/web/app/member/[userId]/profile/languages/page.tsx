export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { LanguagesEditorShell } from "@/components/member/profile/languages-editor-shell";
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
    <LanguagesEditorShell
      userId={sessionMember.userId}
      languageOptions={languageOptions}
      proficiencyOptions={proficiencyOptions}
      initialLanguages={languages}
    />
  );
}
