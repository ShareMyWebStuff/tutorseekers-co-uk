export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { KnowledgeCentreBlogEditorClient } from "@/components/knowledge-centre/knowledge-centre-blog-editor-client";
import { KnowledgeCentrePageShell } from "@/components/knowledge-centre/knowledge-centre-page-shell";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  isKnowledgeCentreImagePickerTarget,
  knowledgeCentreImagePickerTarget
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreBlogEditRoute,
  normalizeKnowledgeCentreReturnTo,
  knowledgeCentreBlogRoute
} from "@/lib/knowledge-centre/routes";
import { getKnowledgeCentreBlogEditorData } from "@/lib/knowledge-centre/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreBlogEditPageProps = {
  params: Promise<{ blogId: string }>;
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

export default async function KnowledgeCentreBlogEditPage({
  params,
  searchParams
}: KnowledgeCentreBlogEditPageProps) {
  const [{ blogId: rawBlogId }, rawSearchParams] = await Promise.all([params, searchParams]);
  const blogId = parsePositiveInteger(rawBlogId);
  if (!blogId) {
    notFound();
  }

  const returnTo = normalizeKnowledgeCentreReturnTo(
    normalizeSearchValue(rawSearchParams.returnTo)
  );
  const pickerTargetValue = normalizeSearchValue(rawSearchParams.pickerTarget);
  const pickerTarget = isKnowledgeCentreImagePickerTarget(pickerTargetValue)
    ? pickerTargetValue
    : null;
  const selectedMediaId = normalizeSearchValue(rawSearchParams.selectedMediaId);
  const parsedSelectedMediaId =
    selectedMediaId && /^\d+$/.test(selectedMediaId) ? Number.parseInt(selectedMediaId, 10) : undefined;
  const resumeDraft = normalizeSearchValue(rawSearchParams.resumeDraft) === "1";
  const blogHref = knowledgeCentreBlogRoute(blogId, { returnTo });

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(buildSignInRoute(blogHref));
  }

  const data = await getKnowledgeCentreBlogEditorData(blogId, sessionMember);

  return (
    <KnowledgeCentrePageShell
      title="Edit blog"
      description="Update your learning article, its tags, image selections, and course placement."
      backHref={blogHref}
      backLabel="Back to Blog"
    >
      <KnowledgeCentreBlogEditorClient
        initialBlog={data.blog}
        ownedCourses={data.ownedCourses}
        imageLibrary={data.imageLibrary}
        backHref={blogHref}
        editorHref={knowledgeCentreBlogEditRoute(blogId, { returnTo })}
        postSaveHref={blogHref}
        resumeDraft={resumeDraft}
        selectedHeaderMediaIdOverride={
          pickerTarget === knowledgeCentreImagePickerTarget.BLOG_HEADER
            ? parsedSelectedMediaId
            : undefined
        }
        selectedContentMediaIdOverride={
          pickerTarget === knowledgeCentreImagePickerTarget.BLOG_CONTENT
            ? parsedSelectedMediaId
            : undefined
        }
      />
    </KnowledgeCentrePageShell>
  );
}
