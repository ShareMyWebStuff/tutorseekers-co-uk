import { z } from "zod";

export const ABOUT_YOU_MAX = 5000;
export const EXPERIENCE_MAX = 5000;
export const METHODS_MAX = 5000;

export function trimToEmpty(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "";
}

const aboutYouFieldSchema = z
  .string()
  .max(ABOUT_YOU_MAX, `About You must be ${ABOUT_YOU_MAX} characters or fewer.`)
  .optional()
  .transform(trimToEmpty);

const experienceFieldSchema = z
  .string()
  .max(EXPERIENCE_MAX, `Teaching Experience must be ${EXPERIENCE_MAX} characters or fewer.`)
  .optional()
  .transform(trimToEmpty);

const methodsFieldSchema = z
  .string()
  .max(METHODS_MAX, `Teaching Methods must be ${METHODS_MAX} characters or fewer.`)
  .optional()
  .transform(trimToEmpty);

export const aboutFormSchema = z.object({
  aboutYou: aboutYouFieldSchema,
  experience: experienceFieldSchema,
  methods: methodsFieldSchema
});

export type AboutFormValues = z.infer<typeof aboutFormSchema>;

export type AboutFormField = keyof AboutFormValues;

export type AboutFormRejectionHighlight = {
  quote: string;
  reason: string;
  suggestion?: string;
};

export type AboutFormRejection = {
  message: string;
  highlights: AboutFormRejectionHighlight[];
};

export type AboutFormError = string | AboutFormRejection;

export type AboutFormErrors = Partial<Record<AboutFormField, AboutFormError>>;
