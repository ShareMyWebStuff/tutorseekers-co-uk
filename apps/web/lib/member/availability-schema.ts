import { z } from "zod";

import {
  isValidTimeZone,
  minutesBetweenTimes,
  parseDateOnly,
  parseTimeLocal
} from "@/lib/member/availability-time";
import {
  AVAILABILITY_BOOKING_MODE_OPTIONS,
  AVAILABILITY_RECURRENCE_OPTIONS,
  type TutorAvailabilityBookingMode,
  type TutorAvailabilityRecurrenceType
} from "@/lib/member/availability-models";

function optionalPositiveInt() {
  return z
    .union([z.number().int().positive(), z.nan(), z.null(), z.undefined()])
    .transform((value) => (typeof value === "number" && Number.isFinite(value) ? value : undefined));
}

function optionalDateText() {
  return z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value || value.length === 0) {
        return null;
      }

      return value;
    })
    .refine((value) => value === null || parseDateOnly(value) !== null, {
      message: "Enter a valid date."
    });
}

const timeZoneSchema = z
  .string()
  .trim()
  .min(1, "Time zone is required.")
  .max(64, "Time zone is too long.")
  .refine((value) => isValidTimeZone(value), {
    message: "Enter a valid IANA time zone."
  });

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

const recurrenceTypeValues = AVAILABILITY_RECURRENCE_OPTIONS.map(
  (option) => option.value
) as [TutorAvailabilityRecurrenceType, ...TutorAvailabilityRecurrenceType[]];

const bookingModeValues = AVAILABILITY_BOOKING_MODE_OPTIONS.map(
  (option) => option.value
) as [TutorAvailabilityBookingMode, ...TutorAvailabilityBookingMode[]];

export const availabilitySettingsSchema = z.object({
  timeZone: timeZoneSchema,
  slotDurationMinutes: z
    .number()
    .int("Slot duration is required.")
    .min(30, "Slot duration must be at least 30 minutes.")
    .max(180, "Slot duration must be 180 minutes or less.")
    .refine((value) => value % 15 === 0, {
      message: "Slot duration must be in 15-minute increments."
    })
});

export const availabilityRuleSchema = z
  .object({
    availabilityRuleId: optionalPositiveInt(),
    timeZone: timeZoneSchema,
    slotDurationMinutes: availabilitySettingsSchema.shape.slotDurationMinutes,
    recurrenceType: z.enum(recurrenceTypeValues, {
      message: "Select a recurrence pattern."
    }),
    weekdays: z.array(
      z
        .number()
        .int("Select a valid weekday.")
        .min(0, "Select a valid weekday.")
        .max(6, "Select a valid weekday.")
    ),
    startTimeLocal: timeLocalSchema,
    endTimeLocal: timeLocalSchema,
    effectiveStartDate: dateOnlySchema,
    effectiveEndDate: optionalDateText(),
    bookingMode: z.enum(bookingModeValues, {
      message: "Select how learners can request lessons."
    }),
    isActive: z.boolean().optional().default(true)
  })
  .superRefine((value, context) => {
    const minutes = minutesBetweenTimes(value.startTimeLocal, value.endTimeLocal);
    if (minutes <= 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTimeLocal"],
        message: "End time must be after the start time."
      });
    }

    if (minutes < value.slotDurationMinutes) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTimeLocal"],
        message: "The time range must fit at least one lesson slot."
      });
    }

    if (value.effectiveEndDate !== null && value.effectiveEndDate < value.effectiveStartDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["effectiveEndDate"],
        message: "End date must be on or after the start date."
      });
    }

    if (value.recurrenceType === "weekly" && value.weekdays.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["weekdays"],
        message: "Select at least one weekday for a weekly rule."
      });
    }

    if (value.recurrenceType !== "weekly" && value.weekdays.length > 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["weekdays"],
        message: "Weekday selection is only used for weekly rules."
      });
    }
  });

const baseUtcRangeSchema = z
  .object({
    timeZone: timeZoneSchema,
    slotDurationMinutes: availabilitySettingsSchema.shape.slotDurationMinutes,
    localDate: dateOnlySchema,
    startTimeLocal: timeLocalSchema,
    endTimeLocal: timeLocalSchema
  })
  .superRefine((value, context) => {
    const minutes = minutesBetweenTimes(value.startTimeLocal, value.endTimeLocal);
    if (minutes <= 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTimeLocal"],
        message: "End time must be after the start time."
      });
    }

    if (minutes < value.slotDurationMinutes) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endTimeLocal"],
        message: "The time range must fit at least one lesson slot."
      });
    }
  });

export const availabilityBlockSchema = baseUtcRangeSchema.extend({
  availabilityBlockId: optionalPositiveInt()
});

export const availabilityOverrideSchema = baseUtcRangeSchema.extend({
  availabilityOverrideId: optionalPositiveInt(),
  note: z
    .string()
    .trim()
    .max(200, "Note must be 200 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null))
});

export const deleteAvailabilityItemSchema = z.object({
  id: z.number().int().positive()
});

export const lessonBookingSchema = z.object({
  availabilitySlotId: z.number().int().positive(),
  note: z
    .string()
    .trim()
    .max(1000, "Note must be 1000 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null))
});

export type AvailabilitySettingsInput = z.infer<typeof availabilitySettingsSchema>;
export type AvailabilityRuleInput = z.infer<typeof availabilityRuleSchema>;
export type AvailabilityBlockInput = z.infer<typeof availabilityBlockSchema>;
export type AvailabilityOverrideInput = z.infer<typeof availabilityOverrideSchema>;
export type DeleteAvailabilityItemInput = z.infer<typeof deleteAvailabilityItemSchema>;
export type LessonBookingInput = z.infer<typeof lessonBookingSchema>;
