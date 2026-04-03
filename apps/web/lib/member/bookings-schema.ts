import { z } from "zod";

import {
  contentHasInvalidImageNodes,
  countKnowledgeContentText
} from "@/lib/knowledge-centre/content";
import { knowledgeCentreRichContentSchema } from "@/lib/knowledge-centre/schema";
import type { KnowledgeCentreRichContent } from "@/lib/knowledge-centre/types";
import { parseDateOnly } from "@/lib/member/availability-time";

const MAX_BOOKING_NAME_LENGTH = 50;
const MAX_BOOKING_CONTENT_LENGTH = 4000;
const MAX_HOMEWORK_MESSAGE_LENGTH = 2000;

function applyRichContentValidation(
  value: { content: KnowledgeCentreRichContent },
  ctx: z.RefinementCtx,
  fieldLabel: string
): void {
  if (countKnowledgeContentText(value.content) > MAX_BOOKING_CONTENT_LENGTH) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["content"],
      message: `${fieldLabel} must be ${MAX_BOOKING_CONTENT_LENGTH} characters or fewer.`
    });
  }

  if (contentHasInvalidImageNodes(value.content)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["content"],
      message:
        "Use the Knowledge Centre image library to upload or insert images. Pasted or dropped external images are not supported."
    });
  }
}

export const memberBookingNameSchema = z.object({
  bookingName: z
    .string()
    .trim()
    .min(2, "Booking name must be at least 2 characters.")
    .max(MAX_BOOKING_NAME_LENGTH, `Booking name must be ${MAX_BOOKING_NAME_LENGTH} characters or fewer.`)
});

export const memberBookingOverviewSchema = z
  .object({
    content: knowledgeCentreRichContentSchema
  })
  .superRefine((value, ctx) => {
    applyRichContentValidation(value, ctx, "Overview");
  });

export const memberBookingCourseRequirementsSchema = z
  .object({
    content: knowledgeCentreRichContentSchema
  })
  .superRefine((value, ctx) => {
    applyRichContentValidation(value, ctx, "Course requirements");
  });

export const memberBookingLessonContentSchema = z
  .object({
    field: z.enum(["lessonNotes", "homework", "homeworkReview", "nextLesson"]),
    content: knowledgeCentreRichContentSchema
  })
  .superRefine((value, ctx) => {
    applyRichContentValidation(value, ctx, "Lesson content");
  });

export const memberBookingLessonPaidSchema = z.object({
  paid: z.boolean()
});

export const memberBookingLastLessonDateSchema = z
  .object({
    lastLessonDate: z.string().trim().min(1, "Choose the last lesson date.")
  })
  .superRefine((value, ctx) => {
    if (parseDateOnly(value.lastLessonDate) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lastLessonDate"],
        message: "Choose a valid last lesson date."
      });
    }
  });

export const memberBookingHomeworkMessageSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, "Enter a homework question or reply of at least 2 characters.")
    .max(
      MAX_HOMEWORK_MESSAGE_LENGTH,
      `Homework messages must be ${MAX_HOMEWORK_MESSAGE_LENGTH} characters or fewer.`
    )
});

export type MemberBookingNameInput = z.infer<typeof memberBookingNameSchema>;
export type MemberBookingOverviewInput = z.infer<typeof memberBookingOverviewSchema>;
export type MemberBookingCourseRequirementsInput = z.infer<typeof memberBookingCourseRequirementsSchema>;
export type MemberBookingLessonContentInput = z.infer<typeof memberBookingLessonContentSchema>;
export type MemberBookingLessonPaidInput = z.infer<typeof memberBookingLessonPaidSchema>;
export type MemberBookingLastLessonDateInput = z.infer<typeof memberBookingLastLessonDateSchema>;
export type MemberBookingHomeworkMessageInput = z.infer<typeof memberBookingHomeworkMessageSchema>;
