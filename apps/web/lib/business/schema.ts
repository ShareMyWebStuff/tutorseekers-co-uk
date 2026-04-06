import { z } from "zod";

const moneyStringSchema = z
  .string()
  .trim()
  .min(1, "Enter an amount.")
  .refine((value) => Number.isFinite(Number.parseFloat(value)), "Enter a valid amount.")
  .refine((value) => Number.parseFloat(value) >= 0, "Amount cannot be negative.");

const nullablePositiveIntSchema = z
  .union([z.number().int().positive(), z.null(), z.undefined()])
  .transform((value) => value ?? null);

export const adminStripeFeeSettingsSchema = z.object({
  lessonFixedFeeAmount: moneyStringSchema,
  lessonMinimumPaymentAmount: moneyStringSchema,
  miscellaneousFixedFeeAmount: moneyStringSchema,
  miscellaneousMinimumPaymentAmount: moneyStringSchema
});

export const tutorPaymentProductSchema = z
  .object({
    paymentProductId: z.number().int().positive().optional(),
    paymentType: z.enum(["lesson", "miscellaneous"]),
    title: z.string().trim().min(2, "Title must be at least 2 characters.").max(120),
    description: z.string().trim().max(1000).optional().default(""),
    subjectId: nullablePositiveIntSchema,
    levelIds: z.array(z.number().int().positive()).optional().default([]),
    deliveryMode: z.enum(["inPerson", "online", "either", "notApplicable"]).nullable().optional().default(null),
    priceAmount: moneyStringSchema,
    lessonCreditCount: z
      .union([z.string(), z.number()])
      .transform((value) => Number.parseInt(String(value), 10))
      .refine((value) => Number.isInteger(value) && value >= 0, "Enter a whole number of lessons."),
    isActive: z.boolean().optional().default(true)
  })
  .superRefine((value, ctx) => {
    const isLessonProduct = value.paymentType === "lesson";

    if (isLessonProduct && value.lessonCreditCount < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lessonCreditCount"],
        message: "Lesson products must include at least 1 lesson."
      });
    }

    if (!isLessonProduct && value.lessonCreditCount !== 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lessonCreditCount"],
        message: "Miscellaneous products cannot include lesson credits."
      });
    }

    if (isLessonProduct && !value.deliveryMode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveryMode"],
        message: "Select how the lesson can be delivered."
      });
    }

    if (
      isLessonProduct &&
      value.deliveryMode !== null &&
      value.deliveryMode !== "inPerson" &&
      value.deliveryMode !== "online" &&
      value.deliveryMode !== "either"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveryMode"],
        message: "Select online, in person, or both for lesson payments."
      });
    }

    if (
      !isLessonProduct &&
      value.deliveryMode !== null &&
      value.deliveryMode !== "notApplicable"
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveryMode"],
        message: "Miscellaneous payments do not use a delivery option."
      });
    }

    if (value.levelIds.length > 0 && value.subjectId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["subjectId"],
        message: "Select a subject before choosing levels."
      });
    }
  });

export const tutorPaymentProductActiveSchema = z.object({
  isActive: z.boolean()
});

export const tutorFinanceExpenseSchema = z.object({
  expenseCategory: z.enum(["stationery", "travel", "petrol", "stock", "other"]),
  title: z.string().trim().min(2, "Title must be at least 2 characters.").max(120),
  description: z.string().trim().max(1000).optional().default(""),
  amount: moneyStringSchema,
  expenseDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
  stockQuantity: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined || String(value).trim().length === 0) {
        return 0;
      }
      return Number.parseInt(String(value), 10);
    })
    .refine((value) => Number.isInteger(value) && value >= 0, "Enter a whole number.")
    .default(0),
  receiptBucket: z.string().trim().max(255).optional().default(""),
  receiptKey: z.string().trim().max(500).optional().default(""),
  receiptFileName: z.string().trim().max(255).optional().default("")
});

export const tutorLessonCreditAssignmentSchema = z.object({
  lessonBookingId: z.number().int().positive()
});

export const tutorMiscellaneousReceiptSchema = z.object({
  paymentOrderId: z.number().int().positive()
});
