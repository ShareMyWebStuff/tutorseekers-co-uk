import { z } from "zod";

import { parseDateOnly, parseTimeLocal } from "@/lib/member/availability-time";
import type {
  BookingRequestLessonLocation,
  BookingRequestRepeatUnit
} from "@/lib/member/booking-request-shared";

function optionalPositiveIntegerField() {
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

function optionalDateField() {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (typeof value !== "string") {
        return null;
      }

      const trimmedValue = value.trim();
      return trimmedValue.length > 0 ? trimmedValue : null;
    });
}

const repeatUnitField = z
  .enum(["days", "weeks"] satisfies [BookingRequestRepeatUnit, BookingRequestRepeatUnit])
  .nullable()
  .optional()
  .default(null);

const lessonLocationField = z.enum([
  "tutorOffice",
  "studentHome",
  "online"
] satisfies [
  BookingRequestLessonLocation,
  BookingRequestLessonLocation,
  BookingRequestLessonLocation
]);

const bookingRequestProposalBaseSchema = z.object({
  preferredStartDate: z.string().trim().min(1, "Select a start date."),
  preferredEndDate: optionalDateField(),
  noEndDate: z.boolean().optional().default(false),
  preferredStartTimeLocal: z.string().trim(),
  preferredEndTimeLocal: z.string().trim(),
  repeatEnabled: z.boolean().optional().default(false),
  repeatEveryWeeks: z.coerce
    .number()
    .int("Enter a whole number.")
    .min(1, "Repeat interval must be at least 1.")
    .max(52, "Repeat interval cannot exceed 52."),
  repeatUnit: repeatUnitField,
  lessonLocation: lessonLocationField
});

export const publicBookingRequestSchema = z
  .object({
    selectedDate: z.string().trim().min(1, "Choose a lesson day."),
    repeatMode: z.enum(["one-off", "repeat"]),
    repeatEvery: z.coerce
      .number()
      .int("Enter a whole number.")
      .min(1, "Repeat interval must be at least 1.")
      .max(52, "Repeat interval cannot exceed 52."),
    repeatUnit: repeatUnitField,
    repeatEndMode: z.enum(["open-ended", "last-day"]).default("open-ended"),
    repeatEndDate: optionalDateField(),
    preferredStartTimeLocal: z.string().trim(),
    preferredEndTimeLocal: z.string().trim(),
    subjectId: optionalPositiveIntegerField(),
    subLevelId: optionalPositiveIntegerField(),
    lessonLocation: lessonLocationField,
    message: z
      .string()
      .trim()
      .max(2000, "Message must be 2000 characters or fewer.")
      .nullable()
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null))
  })
  .superRefine((value, ctx) => {
    if (parseDateOnly(value.selectedDate) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["selectedDate"],
        message: "Choose a valid lesson day."
      });
    }

    if (value.repeatMode === "repeat" && value.repeatUnit === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["repeatUnit"],
        message: "Choose how often the lesson should repeat."
      });
    }

    if (value.repeatMode === "repeat" && value.repeatEndDate !== null && parseDateOnly(value.repeatEndDate) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["repeatEndDate"],
        message: "Choose a valid last day."
      });
    }

    if (value.repeatMode === "repeat" && value.repeatEndMode === "last-day" && value.repeatEndDate === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["repeatEndDate"],
        message: "Choose the last day for the repeating request."
      });
    }

    if (
      value.repeatMode === "repeat" &&
      value.repeatEndDate !== null &&
      parseDateOnly(value.selectedDate) !== null &&
      value.repeatEndDate < value.selectedDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["repeatEndDate"],
        message: "The last day must be on or after the first lesson day."
      });
    }

    if (value.subjectId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["subjectId"],
        message: "Choose the subject you would like help with."
      });
    }

    if (value.subLevelId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["subLevelId"],
        message: "Choose the level you would like help with."
      });
    }

    if (parseTimeLocal(value.preferredStartTimeLocal) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredStartTimeLocal"],
        message: "Select a valid start time."
      });
    }

    if (parseTimeLocal(value.preferredEndTimeLocal) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndTimeLocal"],
        message: "Select a valid end time."
      });
    }

    if (value.preferredStartTimeLocal >= value.preferredEndTimeLocal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndTimeLocal"],
        message: "End time must be after the start time."
      });
    }
  });

export const bookingRequestMessageSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, "Add a short message.")
    .max(2000, "Message must be 2000 characters or fewer.")
});

export const bookingRequestCancelSchema = z.object({
  message: z
    .string()
    .trim()
    .min(2, "Enter a reason for rejecting this request.")
    .max(1900, "Rejection reason must be 1900 characters or fewer.")
});

export const bookingRequestProposalUpdateSchema = bookingRequestProposalBaseSchema
  .extend({
    message: z
      .string()
      .trim()
      .max(2000, "Message must be 2000 characters or fewer.")
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null))
  })
  .superRefine((value, ctx) => {
    if (parseDateOnly(value.preferredStartDate) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredStartDate"],
        message: "Enter a valid start date."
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
      value.repeatEnabled &&
      !value.noEndDate &&
      value.preferredEndDate === null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndDate"],
        message: "Select an end date or choose no end date."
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

    if (parseTimeLocal(value.preferredStartTimeLocal) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredStartTimeLocal"],
        message: "Select a valid start time."
      });
    }

    if (parseTimeLocal(value.preferredEndTimeLocal) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndTimeLocal"],
        message: "Select a valid end time."
      });
    }

    if (value.repeatEnabled && value.repeatUnit === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["repeatUnit"],
        message: "Choose whether the lesson repeats every number of days or weeks."
      });
    }

    if (value.preferredStartTimeLocal >= value.preferredEndTimeLocal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["preferredEndTimeLocal"],
        message: "End time must be after the start time."
      });
    }
  });

export type PublicBookingRequestInput = z.infer<typeof publicBookingRequestSchema>;
export type BookingRequestCancelInput = z.infer<typeof bookingRequestCancelSchema>;
export type BookingRequestMessageInput = z.infer<typeof bookingRequestMessageSchema>;
export type BookingRequestProposalUpdateInput = z.infer<typeof bookingRequestProposalUpdateSchema>;
