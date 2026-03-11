import { z } from "zod";

import { SLOT_DURATION_OPTIONS } from "@/lib/member/availability-models";

const slotDurationValues = new Set<number>(SLOT_DURATION_OPTIONS.map((option) => option.value));

function optionalPositiveInteger() {
  return z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined) {
        return null;
      }

      if (typeof value === "number") {
        return Number.isInteger(value) && value > 0 ? value : null;
      }

      const trimmed = value.trim();
      if (!/^\d+$/.test(trimmed)) {
        return null;
      }

      const parsed = Number.parseInt(trimmed, 10);
      return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    });
}

export const tutorMessageSchema = z.object({
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(2000, "Message must be 2000 characters or fewer.")
});

export const blockBookingRequestSchema = z
  .object({
    subjectId: optionalPositiveInteger(),
    subLevelId: optionalPositiveInteger(),
    lessonsRequested: z.coerce
      .number()
      .int("Enter a whole number of lessons.")
      .min(2, "Block bookings must be at least 2 lessons.")
      .max(52, "Block bookings cannot exceed 52 lessons."),
    lessonDurationMinutes: z.coerce
      .number()
      .int("Select a valid lesson duration.")
      .refine(
        (value) => slotDurationValues.has(value),
        "Select a valid lesson duration."
      ),
    preferredStartDate: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
    note: z
      .string()
      .trim()
      .min(10, "Add a short note for the tutor.")
      .max(1500, "Note must be 1500 characters or fewer.")
  })
  .superRefine((value, ctx) => {
    if (value.subLevelId !== null && value.subjectId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["subjectId"],
        message: "Select a subject before choosing a level."
      });
    }

    if (value.preferredStartDate !== null) {
      const parsed = new Date(`${value.preferredStartDate}T00:00:00Z`);
      if (Number.isNaN(parsed.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["preferredStartDate"],
          message: "Enter a valid start date."
        });
      }
    }
  });

export type TutorMessageInput = z.infer<typeof tutorMessageSchema>;
export type BlockBookingRequestInput = z.infer<typeof blockBookingRequestSchema>;
