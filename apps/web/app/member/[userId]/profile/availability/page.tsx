export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { AvailabilityEditorPage } from "@/components/member/profile/availability-editor-page";
import { EditPageShell } from "@/components/member/profile/edit-page-shell";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getTutorAvailabilityEditorData } from "@/lib/member/availability-service";
import {
  memberActivityCenterRoute,
  memberProfileRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileAvailabilityPageProps = {
  params: Promise<{ userId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParamValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value.find((item) => typeof item === "string" && item.trim().length > 0)?.trim();
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  return undefined;
}

export default async function ProfileAvailabilityPage({
  params,
  searchParams
}: ProfileAvailabilityPageProps) {
  const [{ userId: rawUserId }, resolvedSearchParams, sessionMember] = await Promise.all([
    params,
    searchParams,
    getSessionMemberContext()
  ]);

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);

  if (!routeUserId || routeUserId !== sessionMember.userId || !roleFlags.isTutor) {
    redirect(memberProfileRoute(sessionMember.userId));
  }

  const editorData = await getTutorAvailabilityEditorData(sessionMember.userId);
  const activityCenterHref = memberActivityCenterRoute(sessionMember.userId);
  const returnTo = readSearchParamValue(resolvedSearchParams.returnTo);
  const showActivityCenterBackLink = returnTo === activityCenterHref;
  const showProfileTipsBackLink = returnTo === "/member/profile-visits/profile-tips";

  return (
    <EditPageShell
      userId={sessionMember.userId}
      title="Tutoring Availability"
      description="Add the times you are available for tutoring. Choose whether students can request a booking or message you first."
      backHref={showActivityCenterBackLink || showProfileTipsBackLink ? returnTo : undefined}
      backLabel={
        showActivityCenterBackLink
          ? "Back to Activity Centre"
          : showProfileTipsBackLink
            ? "Back to Profile Tips"
            : undefined
      }
    >
      <AvailabilityEditorPage initialData={editorData} />
    </EditPageShell>
  );
}
