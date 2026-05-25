"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import { getSessionMemberContext, type SessionMemberContext } from "@/lib/member/session-member";
import { isKnowledgeCentreReviewer } from "@/lib/knowledge-centre/access";
import {
  knowledgeCentreBlogSaveSchema,
  knowledgeCentreBlogShareRevokeSchema,
  knowledgeCentreBlogShareSchema,
  knowledgeCentreCourseSaveSchema,
  knowledgeCentreImageUploadRequestSchema,
  knowledgeCentreImageSearchSchema,
  knowledgeCentreImageTagSchema,
  knowledgeCentreReplySchema,
  knowledgeCentreReviewSchema
} from "@/lib/knowledge-centre/schema";
import {
  revokeKnowledgeCentrePrivateBlogShare,
  shareKnowledgeCentreBlog,
  deleteKnowledgeCentreImage,
  requestKnowledgeCentreImageUpload,
  saveKnowledgeCentreBlog,
  saveKnowledgeCentreBlogReview,
  saveKnowledgeCentreBlogReviewReply,
  saveKnowledgeCentreCourse,
  saveKnowledgeCentreCourseReview,
  saveKnowledgeCentreCourseReviewReply,
  saveKnowledgeCentreImageTags,
  searchKnowledgeCentreImages
} from "@/lib/knowledge-centre/service";
import type { KnowledgeCentreImageLibraryItem } from "@/lib/knowledge-centre/types";

type KnowledgeCentreActionResult =
  | { ok: true; message?: string }
  | { ok: false; message: string };

type KnowledgeCentreImageSearchResult =
  | { ok: true; items: KnowledgeCentreImageLibraryItem[] }
  | { ok: false; message: string; items: KnowledgeCentreImageLibraryItem[] };

type KnowledgeCentreUploadResult =
  | {
      ok: true;
      mediaId: number;
      slotNo: number;
      original: {
        bucket: string;
        key: string;
        uploadUrl: string;
      };
      variants: Partial<
        Record<
          "header" | "card",
          {
            bucket: string;
            key: string;
            uploadUrl: string;
            width: number;
            height: number;
          }
        >
      >;
    }
  | { ok: false; message: string };

type KnowledgeCentreBlogSaveResult =
  | { ok: true; blogId: number; message?: string }
  | { ok: false; message: string };

type KnowledgeCentreCourseSaveResult =
  | { ok: true; courseId: number; sectionIdByKey: Record<string, number>; message?: string }
  | { ok: false; message: string };

function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? fallback;
  }

  return error instanceof Error ? error.message : fallback;
}

function refreshKnowledgeCentreSurfaces(input: { blogId?: number; courseId?: number } = {}) {
  revalidatePath("/knowledge-centre");
  revalidateTag("knowledge-centre", "max");
  revalidateTag("knowledge-centre:blogs", "max");
  revalidateTag("knowledge-centre:courses", "max");
  if (input.blogId) {
    revalidatePath(`/knowledge-centre/blogs/${input.blogId}`);
    revalidateTag(`knowledge-centre:blog:${input.blogId}`, "max");
  }
  if (input.courseId) {
    revalidatePath(`/knowledge-centre/courses/${input.courseId}`);
    revalidateTag(`knowledge-centre:course:${input.courseId}`, "max");
  }
  revalidatePath("/member/messages");
  revalidatePath("/", "layout");
}

async function requireKnowledgeCentreSession(): Promise<SessionMemberContext> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  return sessionMember;
}

export async function searchKnowledgeCentreImagesForSession(
  input: unknown
): Promise<KnowledgeCentreImageSearchResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsed = knowledgeCentreImageSearchSchema.parse(input);
    const items = await searchKnowledgeCentreImages(parsed, sessionMember);
    return { ok: true, items };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to search blog images."),
      items: []
    };
  }
}

export async function saveKnowledgeCentreImageTagsForSession(
  input: unknown
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsed = knowledgeCentreImageTagSchema.parse(input);
    await saveKnowledgeCentreImageTags(parsed, sessionMember);
    return { ok: true, message: "Image tags saved." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to save image tags.")
    };
  }
}

export async function requestKnowledgeCentreImageUploadForSession(input: {
  allowHeader: boolean;
  allowContent: boolean;
  original: {
    fileSuffix: string;
    contentType: string;
  };
  variants: Array<{
    variantType: "header" | "card";
    fileSuffix: string;
    contentType: string;
    width: number;
    height: number;
  }>;
}): Promise<KnowledgeCentreUploadResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsed = knowledgeCentreImageUploadRequestSchema.parse(input);

    const upload = await requestKnowledgeCentreImageUpload(
      parsed,
      sessionMember
    );

    return { ok: true, ...upload };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to prepare image upload.")
    };
  }
}

export async function deleteKnowledgeCentreImageForSession(
  mediaId: number
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsed = z.number().int().positive().parse(mediaId);
    await deleteKnowledgeCentreImage(parsed, sessionMember);
    return { ok: true, message: "Image deleted." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to delete image.")
    };
  }
}

export async function saveKnowledgeCentreBlogForSession(
  input: unknown
): Promise<KnowledgeCentreBlogSaveResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsed = knowledgeCentreBlogSaveSchema.parse(input);
    const blogId = await saveKnowledgeCentreBlog(parsed, sessionMember);
    refreshKnowledgeCentreSurfaces({ blogId });
    return {
      ok: true,
      blogId,
      message:
        parsed.publicationStatus === "A"
          ? "Blog saved and published."
          : "Blog saved as draft."
    };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to save blog.")
    };
  }
}

export async function saveKnowledgeCentreCourseForSession(
  input: unknown
): Promise<KnowledgeCentreCourseSaveResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsed = knowledgeCentreCourseSaveSchema.parse(input);
    const result = await saveKnowledgeCentreCourse(parsed, sessionMember);
    refreshKnowledgeCentreSurfaces({ courseId: result.courseId });
    return {
      ok: true,
      courseId: result.courseId,
      sectionIdByKey: result.sectionIdByKey,
      message:
        parsed.publicationStatus === "P"
          ? "Course saved and submitted for review."
          : "Course saved as draft."
    };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to save course.")
    };
  }
}

export async function saveKnowledgeCentreBlogReviewForSession(
  blogId: number,
  input: unknown
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    if (!isKnowledgeCentreReviewer(sessionMember)) {
      throw new Error("Only student and tutor accounts can review content.");
    }

    const parsedBlogId = z.number().int().positive().parse(blogId);
    const parsed = knowledgeCentreReviewSchema.parse(input);
    await saveKnowledgeCentreBlogReview(parsedBlogId, parsed, sessionMember);
    return { ok: true, message: "Review saved." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to save review.")
    };
  }
}

export async function saveKnowledgeCentreCourseReviewForSession(
  courseId: number,
  input: unknown
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    if (!isKnowledgeCentreReviewer(sessionMember)) {
      throw new Error("Only student and tutor accounts can review content.");
    }

    const parsedCourseId = z.number().int().positive().parse(courseId);
    const parsed = knowledgeCentreReviewSchema.parse(input);
    await saveKnowledgeCentreCourseReview(parsedCourseId, parsed, sessionMember);
    return { ok: true, message: "Review saved." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to save review.")
    };
  }
}

export async function saveKnowledgeCentreBlogReviewReplyForSession(
  reviewId: number,
  input: unknown
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsedReviewId = z.number().int().positive().parse(reviewId);
    const parsed = knowledgeCentreReplySchema.parse(input);
    await saveKnowledgeCentreBlogReviewReply(parsedReviewId, parsed, sessionMember);
    return { ok: true, message: "Reply saved." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to save reply.")
    };
  }
}

export async function saveKnowledgeCentreCourseReviewReplyForSession(
  reviewId: number,
  input: unknown
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsedReviewId = z.number().int().positive().parse(reviewId);
    const parsed = knowledgeCentreReplySchema.parse(input);
    await saveKnowledgeCentreCourseReviewReply(parsedReviewId, parsed, sessionMember);
    return { ok: true, message: "Reply saved." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to save reply.")
    };
  }
}

export async function shareKnowledgeCentreBlogForSession(
  blogId: number,
  input: unknown
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsedBlogId = z.number().int().positive().parse(blogId);
    const parsed = knowledgeCentreBlogShareSchema.parse(input);
    await shareKnowledgeCentreBlog(parsedBlogId, parsed.recipientUserId, sessionMember);
    refreshKnowledgeCentreSurfaces({ blogId: parsedBlogId });
    return { ok: true, message: "Blog shared." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to share the blog.")
    };
  }
}

export async function revokeKnowledgeCentrePrivateBlogShareForSession(
  blogId: number,
  input: unknown
): Promise<KnowledgeCentreActionResult> {
  try {
    const sessionMember = await requireKnowledgeCentreSession();
    const parsedBlogId = z.number().int().positive().parse(blogId);
    const parsed = knowledgeCentreBlogShareRevokeSchema.parse(input);
    await revokeKnowledgeCentrePrivateBlogShare(parsedBlogId, parsed.sharedUserId, sessionMember);
    refreshKnowledgeCentreSurfaces({ blogId: parsedBlogId });
    return { ok: true, message: "Private blog access revoked." };
  } catch (error) {
    return {
      ok: false,
      message: toErrorMessage(error, "Unable to revoke blog access.")
    };
  }
}
