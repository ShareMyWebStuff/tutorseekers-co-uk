import { z } from "zod";

import { SLOT_DURATION_OPTIONS } from "@/lib/member/availability-models";
import { minutesBetweenTimes, parseDateOnly, parseTimeLocal } from "@/lib/member/availability-time";
import type { BookingRequestLessonLocation } from "@/lib/member/booking-request-shared";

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

const lessonLocationField = z.enum([
  "tutorOffice",
  "studentHome",
  "online"
] satisfies [
  BookingRequestLessonLocation,
  BookingRequestLessonLocation,
  BookingRequestLessonLocation
], {
  message: "Choose where the lessons should be held."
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
      .min(1, "Select a preferred start date."),
    preferredEndDate: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
    noEndDate: z.boolean().optional().default(false),
    weekdays: z.array(
      z
        .number()
        .int("Select a valid weekday.")
        .min(0, "Select a valid weekday.")
        .max(6, "Select a valid weekday.")
    ),
    preferredStartTimeLocal: z
      .string()
      .trim()
      .refine((value) => parseTimeLocal(value) !== null, {
        message: "Select a valid preferred start time."
      }),
    preferredEndTimeLocal: z
      .string()
      .trim()
      .refine((value) => parseTimeLocal(value) !== null, {
        message: "Select a valid preferred end time."
      }),
    repeatEveryWeeks: z.coerce
      .number()
      .int("Enter a whole number of weeks.")
      .min(1, "Repeat interval must be at least 1 week.")
      .max(12, "Repeat interval cannot exceed 12 weeks.")
      .optional()
      .default(1),
    lessonLocation: lessonLocationField,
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

    if (parseDateOnly(value.preferredStartDate) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredStartDate"],
        message: "Enter a valid start date."
      });
    }

    if (!value.noEndDate && value.preferredEndDate === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndDate"],
        message: "Select an end date or choose no end date."
      });
    }

    if (value.preferredEndDate !== null && parseDateOnly(value.preferredEndDate) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndDate"],
        message: "Enter a valid end date."
      });
    }

    if (
      value.preferredEndDate !== null &&
      parseDateOnly(value.preferredStartDate) !== null &&
      value.preferredEndDate < value.preferredStartDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndDate"],
        message: "End date must be on or after the start date."
      });
    }

    if (value.weekdays.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["weekdays"],
        message: "Select at least one weekday."
      });
    }

    if (minutesBetweenTimes(value.preferredStartTimeLocal, value.preferredEndTimeLocal) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndTimeLocal"],
        message: "Preferred end time must be after the start time."
      });
    }
  });

export type TutorMessageInput = z.infer<typeof tutorMessageSchema>;
export type BlockBookingRequestInput = z.infer<typeof blockBookingRequestSchema>;
