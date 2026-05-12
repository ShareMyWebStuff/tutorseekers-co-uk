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

export default async function ProfileAboutPage({ params, searchParams }: ProfileAboutPageProps) {
  const [{ userId: rawUserId }, resolvedSearchParams] = await Promise.all([params, searchParams]);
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
  const returnTo = readSearchParamValue(resolvedSearchParams.returnTo);
  const description = roleFlags.isTutor
    ? "This is where you get to sell yourself. Why should a parent / student use you"
    : "Tell tutors what you're looking for so they can decide if they're a good fit.";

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
      wideLayout
      tutorLayout={roleFlags.isTutor}
      parentStudentLayout={roleFlags.isParentOrStudent}
      backHref={returnTo ?? undefined}
      backLabel={returnTo === "/member/profile-visits/profile-tips" ? "Back to Profile Tips" : undefined}
    />
  );
}
