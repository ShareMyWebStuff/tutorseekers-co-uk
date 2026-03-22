export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { KnowledgeCentreBlogEditorClient } from "@/components/knowledge-centre/knowledge-centre-blog-editor-client";
import { KnowledgeCentrePageShell } from "@/components/knowledge-centre/knowledge-centre-page-shell";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  isKnowledgeCentreImagePickerTarget,
  knowledgeCentreImagePickerTarget
} from "@/lib/knowledge-centre/constants";
import {
  normalizeKnowledgeCentreReturnTo,
  knowledgeCentreBlogCreateRoute,
  knowledgeCentreRoute
} from "@/lib/knowledge-centre/routes";
import { getKnowledgeCentreBlogEditorData } from "@/lib/knowledge-centre/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreBlogCreatePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function normalizeSearchValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value.find((item) => item.trim().length > 0)?.trim() ?? null;
  }

  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function parsePositiveInteger(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function KnowledgeCentreBlogCreatePage({
  searchParams
}: KnowledgeCentreBlogCreatePageProps) {
  const rawSearchParams = await searchParams;
  const prefillCourseId = parsePositiveInteger(normalizeSearchValue(rawSearchParams.courseId));
  const prefillCourseSectionId = parsePositiveInteger(
    normalizeSearchValue(rawSearchParams.courseSectionId)
  );
  const returnTo = normalizeKnowledgeCentreReturnTo(normalizeSearchValue(rawSearchParams.returnTo));
  const pickerTargetValue = normalizeSearchValue(rawSearchParams.pickerTarget);
  const pickerTarget = isKnowledgeCentreImagePickerTarget(pickerTargetValue)
    ? pickerTargetValue
    : null;
  const selectedMediaId = parsePositiveInteger(normalizeSearchValue(rawSearchParams.selectedMediaId));
  const resumeDraft = normalizeSearchValue(rawSearchParams.resumeDraft) === "1";
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(
      buildSignInRoute(
        knowledgeCentreBlogCreateRoute({
          courseId: prefillCourseId,
          courseSectionId: prefillCourseSectionId,
          returnTo
        })
      )
    );
  }

  const data = await getKnowledgeCentreBlogEditorData(null, sessionMember, {
    courseId: prefillCourseId,
    courseSectionId: prefillCourseSectionId
  });
  const backHref = returnTo ?? knowledgeCentreRoute();
  const backLabel = returnTo ? "Back to Course Editor" : "Back to Knowledge Centre";

  return (
    <KnowledgeCentrePageShell
      title="Create blog"
      description="Write a learning blog with full rich-text editing, reusable images, and optional course linking."
      backHref={backHref}
      backLabel={backLabel}
    >
      <KnowledgeCentreBlogEditorClient
        initialBlog={data.blog}
        ownedCourses={data.ownedCourses}
        imageLibrary={data.imageLibrary}
        backHref={backHref}
        editorHref={knowledgeCentreBlogCreateRoute({
          courseId: prefillCourseId,
          courseSectionId: prefillCourseSectionId,
          returnTo
        })}
        postSaveHref={returnTo}
        resumeDraft={resumeDraft}
        selectedHeaderMediaIdOverride={
          pickerTarget === knowledgeCentreImagePickerTarget.BLOG_HEADER ? selectedMediaId : undefined
        }
        selectedContentMediaIdOverride={
          pickerTarget === knowledgeCentreImagePickerTarget.BLOG_CONTENT ? selectedMediaId : undefined
        }
      />
    </KnowledgeCentrePageShell>
  );
}
