import { z } from "zod";

import {
  normalizeKnowledgeContent,
  contentHasInvalidImageNodes,
  hasMeaningfulKnowledgeContent
} from "@/lib/knowledge-centre/content";
import {
  knowledgeCentreSearchContentType,
  knowledgeCentreImagePurpose,
  knowledgeCentrePublicationStatus,
  knowledgeCentreVisibility
} from "@/lib/knowledge-centre/constants";
import type { KnowledgeCentreRichContent } from "@/lib/knowledge-centre/types";

const positiveInt = z.number().int().positive();
const nullablePositiveInt = positiveInt.nullable();

const tagValueSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .transform((value) => value.trim());

export const knowledgeCentreRichContentSchema: z.ZodType<KnowledgeCentreRichContent> = z
  .unknown()
  .transform((value) => normalizeKnowledgeContent(value));

export const knowledgeCentreSearchSchema = z.object({
  contentType: z.enum([
    knowledgeCentreSearchContentType.BLOGS,
    knowledgeCentreSearchContentType.COURSES
  ]),
  subjectId: positiveInt.nullable(),
  levelId: positiveInt.nullable(),
  keywords: z.array(tagValueSchema).max(12)
});

export const knowledgeCentreImageSearchSchema = z.object({
  keywords: z.array(tagValueSchema).max(12),
  purpose: z
    .enum([knowledgeCentreImagePurpose.HEADER, knowledgeCentreImagePurpose.CONTENT])
    .nullable()
    .default(null)
});

export const knowledgeCentreImageTagSchema = z.object({
  mediaId: positiveInt,
  tags: z.array(tagValueSchema).max(20)
});

export const knowledgeCentreImageUploadRequestSchema = z
  .object({
    allowHeader: z.boolean(),
    allowContent: z.boolean(),
    original: z.object({
      fileSuffix: z.string().trim().min(1).max(20),
      contentType: z.string().trim().min(1).max(255)
    }),
    variants: z.array(
      z.object({
        variantType: z.enum(["header", "card"]),
        fileSuffix: z.string().trim().min(1).max(20),
        contentType: z.string().trim().min(1).max(255),
        width: z.number().int().positive().max(5000),
        height: z.number().int().positive().max(5000)
      })
    )
  })
  .superRefine((value, ctx) => {
    if (!value.allowHeader && !value.allowContent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["allowHeader"],
        message: "Choose at least one image use."
      });
    }

    if (value.allowHeader && value.variants.length !== 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variants"],
        message: "Header images need both the header crop and the card crop."
      });
    }

    if (!value.allowHeader && value.variants.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variants"],
        message: "Only header images should upload header/card crops."
      });
    }
  });

export const knowledgeCentreBlogSaveSchema = z
  .object({
    blogId: nullablePositiveInt,
    title: z
      .string()
      .trim()
      .min(3, "Enter a blog title of at least 3 characters.")
      .max(255),
    shortDescription: z
      .string()
      .trim()
      .min(10, "Enter a short description of at least 10 characters.")
      .max(1000),
    subjectId: positiveInt,
    levelIds: z
      .array(positiveInt)
      .min(1, "Select at least one level.")
      .max(12, "Use no more than 12 levels."),
    tags: z.array(tagValueSchema).max(20, "Use no more than 20 tags."),
    visibilityScope: z.enum([
      knowledgeCentreVisibility.PUBLIC,
      knowledgeCentreVisibility.SUBSCRIBER,
      knowledgeCentreVisibility.PRIVATE
    ]),
    publicationStatus: z.enum([
      knowledgeCentrePublicationStatus.DRAFT,
      knowledgeCentrePublicationStatus.APPROVED
    ]),
    headerImageMediaId: nullablePositiveInt,
    courseId: nullablePositiveInt,
    courseSectionId: nullablePositiveInt,
    content: knowledgeCentreRichContentSchema
  })
  .superRefine((value, ctx) => {
    if (value.courseSectionId && !value.courseId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["courseId"],
        message: "Select a course before selecting a course section."
      });
    }

    if (value.courseId && value.headerImageMediaId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["headerImageMediaId"],
        message: "Blogs linked to a course use the course header image."
      });
    }

    if (!hasMeaningfulKnowledgeContent(value.content)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["content"],
        message: "Add some blog content before saving."
      });
    }

    if (contentHasInvalidImageNodes(value.content)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["content"],
        message: "Use the Knowledge Centre image library to upload or insert images. Pasted or dropped external images are not supported."
      });
    }
  });

export const knowledgeCentreCourseSectionSchema = z.object({
  key: z.string().trim().min(1).max(80),
  courseSectionId: nullablePositiveInt,
  title: z.string().trim().min(1).max(255),
  sortOrder: z.number().int().min(1).max(500)
});

export const knowledgeCentreCourseAssignmentSchema = z.object({
  blogId: positiveInt,
  sectionKey: z.string().trim().max(80).nullable(),
  sortOrder: z.number().int().min(1).max(500)
});

export const knowledgeCentreCourseSaveSchema = z.object({
  courseId: nullablePositiveInt,
  title: z
    .string()
    .trim()
    .min(3, "Enter a course title of at least 3 characters.")
    .max(255),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Enter a short description of at least 10 characters.")
    .max(1000),
  subjectId: positiveInt,
  levelIds: z
    .array(positiveInt)
    .min(1, "Select at least one level.")
    .max(12, "Use no more than 12 levels."),
  tags: z.array(tagValueSchema).max(20, "Use no more than 20 tags."),
  visibilityScope: z.enum([knowledgeCentreVisibility.PUBLIC, knowledgeCentreVisibility.SUBSCRIBER]),
  publicationStatus: z.enum([
    knowledgeCentrePublicationStatus.DRAFT,
    knowledgeCentrePublicationStatus.PENDING
  ]),
  headerImageMediaId: nullablePositiveInt,
  sections: z.array(knowledgeCentreCourseSectionSchema).max(50),
  blogAssignments: z.array(knowledgeCentreCourseAssignmentSchema).max(300)
});

export const knowledgeCentreReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(2000)
});

export const knowledgeCentreReplySchema = z.object({
  comment: z.string().trim().min(2).max(2000)
});

export const knowledgeCentreBlogShareSchema = z.object({
  recipientUserId: positiveInt
});

export const knowledgeCentreBlogShareRevokeSchema = z.object({
  sharedUserId: positiveInt
});
