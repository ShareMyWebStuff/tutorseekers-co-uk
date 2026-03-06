import { z } from "zod";

export const NOT_SELECTED_OPTION_VALUE = "0";

export const NATIVE_LANGUAGE_VALUES = ["no", "yes"] as const;
export type NativeLanguageValue = (typeof NATIVE_LANGUAGE_VALUES)[number];

export type LanguageDraftValues = {
  languageId: string;
  spokenProficiencyId: string;
  writtenProficiencyId: string;
  native: NativeLanguageValue;
};

export const DEFAULT_LANGUAGE_DRAFT_VALUES: LanguageDraftValues = {
  languageId: NOT_SELECTED_OPTION_VALUE,
  spokenProficiencyId: NOT_SELECTED_OPTION_VALUE,
  writtenProficiencyId: NOT_SELECTED_OPTION_VALUE,
  native: "no"
};

const selectedIdSchema = z
  .string()
  .trim()
  .refine((value) => /^\d+$/.test(value), {
    message: "Please choose a value."
  })
  .transform((value) => Number.parseInt(value, 10))
  .refine((value) => Number.isInteger(value) && value > 0, {
    message: "Please choose a value."
  });

export const addLanguageDraftSchema = z.object({
  languageId: selectedIdSchema,
  spokenProficiencyId: selectedIdSchema,
  writtenProficiencyId: selectedIdSchema,
  native: z.enum(NATIVE_LANGUAGE_VALUES)
});

export type AddLanguagePayload = z.infer<typeof addLanguageDraftSchema>;

export type LanguageDraftField = keyof Omit<LanguageDraftValues, "native">;
export type LanguageDraftFieldErrors = Partial<Record<LanguageDraftField, string>>;
