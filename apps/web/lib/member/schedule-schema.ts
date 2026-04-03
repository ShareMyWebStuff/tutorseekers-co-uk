import { z } from "zod";

import {
  minutesBetweenTimes,
  parseDateOnly,
  parseTimeLocal
} from "@/lib/member/availability-time";

const timeLocalSchema = z
  .string()
  .trim()
  .refine((value) => parseTimeLocal(value) !== null, {
    message: "Enter a valid time."
  });

const dateOnlySchema = z
  .string()
  .trim()
  .refine((value) => parseDateOnly(value) !== null, {
    message: "Enter a valid date."
  });

export const memberDiaryCancelLessonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Enter a cancellation reason.")
    .max(500, "Cancellation reason must be 500 characters or fewer.")
});

export const memberDiaryMoveLessonSchema = z
  .object({
    localDate: dateOnlySchema,
    startTimeLocal: timeLocalSchema,
    endTimeLocal: timeLocalSchema
  })
  .superRefine((value, ctx) => {
    if (minutesBetweenTimes(value.startTimeLocal, value.endTimeLocal) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTimeLocal"],
        message: "End time must be after the start time."
      });
    }
  });

export const memberDiaryMoveSeriesSchema = z
  .object({
    startTimeLocal: timeLocalSchema,
    endTimeLocal: timeLocalSchema,
    weekday: z.number().int().min(0).max(6).nullable().optional(),
    startDate: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null))
  })
  .superRefine((value, ctx) => {
    if (minutesBetweenTimes(value.startTimeLocal, value.endTimeLocal) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTimeLocal"],
        message: "End time must be after the start time."
      });
    }

    if (value.startDate !== null && parseDateOnly(value.startDate) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["startDate"],
        message: "Choose a valid start date."
      });
    }
  });

export type MemberDiaryCancelLessonInput = z.infer<typeof memberDiaryCancelLessonSchema>;
export type MemberDiaryMoveLessonInput = z.infer<typeof memberDiaryMoveLessonSchema>;
export type MemberDiaryMoveSeriesInput = z.infer<typeof memberDiaryMoveSeriesSchema>;
