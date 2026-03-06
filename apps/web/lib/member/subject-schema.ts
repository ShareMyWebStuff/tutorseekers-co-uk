import { z } from "zod";

export const NOT_SELECTED_SUBJECT_OPTION_VALUE = "0";
export const DEFAULT_RATE_VALUE = "0.00";
export const MAX_RATE = 999.99;

export type SubjectDraftValues = {
  subjectId: string;
  levelIds: number[];
  inPersonRate: string;
  onlineRate: string;
};

export const DEFAULT_SUBJECT_DRAFT_VALUES: SubjectDraftValues = {
  subjectId: NOT_SELECTED_SUBJECT_OPTION_VALUE,
  levelIds: [],
  inPersonRate: DEFAULT_RATE_VALUE,
  onlineRate: DEFAULT_RATE_VALUE
};

const selectedSubjectSchema = z
  .string()
  .trim()
  .refine((value) => /^\d+$/.test(value), {
    message: "Please select a subject."
  })
  .transform((value) => Number.parseInt(value, 10))
  .refine((value) => Number.isInteger(value) && value > 0, {
    message: "Please select a subject."
  });

const selectedLevelsSchema = z.array(z.number().int().positive()).min(1, {
  message: "Please select at least one level."
});

function normalizeRateInput(rawValue: string | number): number | null {
  if (typeof rawValue === "number") {
    return Number.isFinite(rawValue) ? rawValue : null;
  }

  const cleaned = rawValue.replace(/\u00A3/g, "").replace(/,/g, "").trim();
  if (cleaned.length === 0) {
    return 0;
  }

  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

const rateSchema = z
  .union([z.string(), z.number()])
  .transform((value) => normalizeRateInput(value))
  .refine((value) => value !== null, {
    message: "Enter a valid rate."
  })
  .transform((value) => value ?? 0)
  .refine((value) => value >= 0, {
    message: "Rate cannot be negative."
  })
  .refine((value) => value <= MAX_RATE, {
    message: `Rate must be ${MAX_RATE.toFixed(2)} or less.`
  });

export const addSubjectDraftSchema = z
  .object({
    subjectId: selectedSubjectSchema,
    levelIds: selectedLevelsSchema,
    inPersonRate: rateSchema,
    onlineRate: rateSchema
  })
  .superRefine((values, context) => {
    if (values.inPersonRate <= 0 && values.onlineRate <= 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rates"],
        message: "Enter an in-person and/or online rate greater than 0."
      });
    }
  });

export type AddSubjectPayload = z.infer<typeof addSubjectDraftSchema>;

export type SubjectDraftField =
  | "subjectId"
  | "levelIds"
  | "inPersonRate"
  | "onlineRate"
  | "rates";

export type SubjectDraftFieldErrors = Partial<Record<SubjectDraftField, string>>;
