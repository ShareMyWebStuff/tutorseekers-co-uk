export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import {
  type ExamsEditorInitialData,
  ExamsEditorPage
} from "@/components/member/profile/exams-editor-page";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getQualificationEditorData } from "@/lib/member/qualification-data";
import {
  memberActivityCenterRoute,
  memberProfileExamsRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { sanitizePositiveInteger } from "@/lib/member/media-validation";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileExamsPageProps = {
  params: Promise<{ userId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const EMPTY_INITIAL_DATA: ExamsEditorInitialData = {
  certificateId: null,
  mediaId: null,
  previewUrl: null,
  institute: "",
  level: "",
  certificateYear: "",
  comment: null,
  exams: [{ examId: null, subject: "", grade: "" }]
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

export default async function ProfileExamsPage({
  params,
  searchParams
}: ProfileExamsPageProps) {
  const { userId: rawUserId } = await params;
  const resolvedSearchParams = await searchParams;
  const rawCertificateId = readSearchParamValue(resolvedSearchParams.certificateId);
  const returnTo = readSearchParamValue(resolvedSearchParams.returnTo);

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileExamsRoute(sessionMember.userId));
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  const certificateId = sanitizePositiveInteger(rawCertificateId);
  if (!certificateId) {
    return (
      <ExamsEditorPage
        userId={sessionMember.userId}
        initialData={EMPTY_INITIAL_DATA}
        returnTo={returnTo}
      />
    );
  }

  const editorData = await getQualificationEditorData(sessionMember.userId, certificateId);
  if (!editorData) {
    redirect(memberProfileExamsRoute(sessionMember.userId));
  }

  return (
    <ExamsEditorPage
      userId={sessionMember.userId}
      initialData={{
        certificateId: editorData.certificateId,
        mediaId: editorData.mediaId,
        previewUrl: editorData.previewUrl,
        institute: editorData.institute,
        level: editorData.level,
        certificateYear: editorData.certificateYear,
        comment: editorData.comment,
        exams:
          editorData.exams.length > 0
            ? editorData.exams
            : [{ examId: null, subject: "", grade: "" }]
      }}
      returnTo={returnTo}
    />
  );
}
