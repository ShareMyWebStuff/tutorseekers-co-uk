export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { AboutEditorPage } from "@/components/member/profile/about-editor-page";
import { getAboutFromProfileProcedure } from "@/lib/member/about-data";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberProfileSectionRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileAboutPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileAboutPage({ params }: ProfileAboutPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileSectionRoute(sessionMember.userId, "about"));
  }

  const aboutData = await getAboutFromProfileProcedure(sessionMember.userId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  const description = roleFlags.isTutor
    ? "This is where you get to sell yourself. Why should a parent / student use you"
    : "Describe what you are looking for and tell tutors a little about yourself.";

  return (
    <AboutEditorPage
      userId={sessionMember.userId}
      title="About You"
      description={description}
      initialValues={aboutData.values}
      adminErrors={aboutData.errors}
      showAdminErrors={aboutData.hasPendingRow}
      showTeachingSections={roleFlags.isTutor}
      aboutYouPlaceholder={roleFlags.isTutor ? undefined : "Describe what you are looking for."}
    />
  );
}
