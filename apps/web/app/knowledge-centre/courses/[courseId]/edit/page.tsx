export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { KnowledgeCentreCourseEditorClient } from "@/components/knowledge-centre/knowledge-centre-course-editor-client";
import { KnowledgeCentrePageShell } from "@/components/knowledge-centre/knowledge-centre-page-shell";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  isKnowledgeCentreImagePickerTarget,
  knowledgeCentreImagePickerTarget
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreCourseEditRoute,
  knowledgeCentreCourseRoute
} from "@/lib/knowledge-centre/routes";
import { getKnowledgeCentreCourseEditorData } from "@/lib/knowledge-centre/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreCourseEditPageProps = {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parsePositiveInteger(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function normalizeSearchValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value.find((item) => item.trim().length > 0)?.trim() ?? null;
  }

  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function parseOptionalPositiveInteger(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function KnowledgeCentreCourseEditPage({
  params,
  searchParams
}: KnowledgeCentreCourseEditPageProps) {
  const [{ courseId: rawCourseId }, rawSearchParams] = await Promise.all([params, searchParams]);
  const courseId = parsePositiveInteger(rawCourseId);
  if (!courseId) {
    notFound();
  }

  const pickerTargetValue = normalizeSearchValue(rawSearchParams.pickerTarget);
  const pickerTarget = isKnowledgeCentreImagePickerTarget(pickerTargetValue)
    ? pickerTargetValue
    : null;
  const selectedMediaId = parseOptionalPositiveInteger(
    normalizeSearchValue(rawSearchParams.selectedMediaId)
  );
  const resumeDraft = normalizeSearchValue(rawSearchParams.resumeDraft) === "1";

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(buildSignInRoute(knowledgeCentreCourseRoute(courseId)));
  }

  const data = await getKnowledgeCentreCourseEditorData(courseId, sessionMember);

  return (
    <KnowledgeCentrePageShell
      title="Edit course"
      description="Update the course structure, linked blogs, tags, and visibility before saving or resubmitting."
      backHref={knowledgeCentreCourseRoute(courseId)}
      backLabel="Back to Course"
    >
      <KnowledgeCentreCourseEditorClient
        initialCourse={data.course}
        ownedBlogs={data.ownedBlogs}
        imageLibrary={data.imageLibrary}
        backHref={knowledgeCentreCourseRoute(courseId)}
        editorHref={knowledgeCentreCourseEditRoute(courseId)}
        resumeDraft={resumeDraft}
        selectedHeaderMediaIdOverride={
          pickerTarget === knowledgeCentreImagePickerTarget.COURSE_HEADER ? selectedMediaId : undefined
        }
      />
    </KnowledgeCentrePageShell>
  );
}
