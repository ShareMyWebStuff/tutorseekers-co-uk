export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { KnowledgeCentreCourseEditorClient } from "@/components/knowledge-centre/knowledge-centre-course-editor-client";
import { KnowledgeCentrePageShell } from "@/components/knowledge-centre/knowledge-centre-page-shell";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  isKnowledgeCentreImagePickerTarget,
  knowledgeCentreImagePickerTarget
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreCourseCreateRoute,
  knowledgeCentreRoute
} from "@/lib/knowledge-centre/routes";
import { getKnowledgeCentreCourseEditorData } from "@/lib/knowledge-centre/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreCourseCreatePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function normalizeSearchValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value.find((item) => item.trim().length > 0)?.trim() ?? null;
  }

  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function parsePositiveInteger(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function KnowledgeCentreCourseCreatePage({
  searchParams
}: KnowledgeCentreCourseCreatePageProps) {
  const rawSearchParams = await searchParams;
  const pickerTargetValue = normalizeSearchValue(rawSearchParams.pickerTarget);
  const pickerTarget = isKnowledgeCentreImagePickerTarget(pickerTargetValue)
    ? pickerTargetValue
    : null;
  const selectedMediaId = parsePositiveInteger(normalizeSearchValue(rawSearchParams.selectedMediaId));
  const resumeDraft = normalizeSearchValue(rawSearchParams.resumeDraft) === "1";
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(buildSignInRoute(knowledgeCentreCourseCreateRoute()));
  }

  const data = await getKnowledgeCentreCourseEditorData(null, sessionMember);

  return (
    <KnowledgeCentrePageShell
      title="Create course"
      description="Build a structured course, group blogs into sections, and submit it for admin approval."
      backHref={knowledgeCentreRoute()}
    >
      <KnowledgeCentreCourseEditorClient
        initialCourse={data.course}
        ownedBlogs={data.ownedBlogs}
        imageLibrary={data.imageLibrary}
        backHref={knowledgeCentreRoute()}
        editorHref={knowledgeCentreCourseCreateRoute()}
        resumeDraft={resumeDraft}
        selectedHeaderMediaIdOverride={
          pickerTarget === knowledgeCentreImagePickerTarget.COURSE_HEADER ? selectedMediaId : undefined
        }
      />
    </KnowledgeCentrePageShell>
  );
}
