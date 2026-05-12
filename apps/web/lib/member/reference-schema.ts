import { z } from "zod";

export const MIN_REFERENCE_RESPONSES = 2;
export const MAX_REFERENCE_REQUESTS = 4;

export const referenceTitleOptions = [
  "Mr",
  "Mrs",
  "Ms",
  "Miss",
  "Dr",
  "Prof",
  "Mx"
] as const;

export const referenceRequestRelationshipOptions = [
  "Employer / Manager",
  "Colleague",
  "Teacher / Lecturer",
  "Parent / Client",
  "Mentor / Supervisor",
  "Friend",
  "Family friend",
  "Other"
] as const;

export const referenceRelationshipOptions = [
  { value: 1, label: "Colleague" },
  { value: 2, label: "Line manager" },
  { value: 3, label: "School leader" },
  { value: 4, label: "Parent or guardian" },
  { value: 5, label: "Professional contact" },
  { value: 6, label: "Other" }
] as const;

export const referenceHowLongOptions = [
  { value: 1, label: "Less than 6 months" },
  { value: 2, label: "6 to 12 months" },
  { value: 3, label: "1 to 2 years" },
  { value: 4, label: "2 to 5 years" },
  { value: 5, label: "More than 5 years" }
] as const;

export const referenceRatingOptions = [
  { value: 1, label: "Poor" },
  { value: 2, label: "Fair" },
  { value: 3, label: "Good" },
  { value: 4, label: "Very good" },
  { value: 5, label: "Excellent" }
] as const;

export const referenceYesNoOptions = [
  { value: 1, label: "No" },
  { value: 2, label: "Yes" }
] as const;

function toRequiredTrimmedString(maxLength: number, fieldLabel: string) {
  return z
    .string()
    .trim()
    .min(1, `${fieldLabel} is required.`)
    .max(maxLength, `${fieldLabel} must be ${maxLength} characters or fewer.`);
}

function toOptionalTrimmedString(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => value);
}

function integerFromUnknown(label: string, allowedValues: readonly number[]) {
  return z.preprocess(
    (value) => {
      if (typeof value === "number") {
        return value;
      }

      if (typeof value === "string" && /^\d+$/.test(value.trim())) {
        return Number.parseInt(value.trim(), 10);
      }

      return value;
    },
    z
      .number({ error: `${label} is required.` })
      .int(`${label} is required.`)
      .refine((value) => allowedValues.includes(value), `${label} is invalid.`)
  );
}

export const referenceRequestSchema = z.object({
  title: z.enum(referenceTitleOptions, { error: "Title is required." }),
  firstName: toRequiredTrimmedString(50, "First name"),
  lastName: toRequiredTrimmedString(50, "Last name"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .max(254, "Email must be 254 characters or fewer.")
    .email("Enter a valid email address."),
  relationship: z.enum(referenceRequestRelationshipOptions, {
    error: "How you know this person is required."
  })
});

const relationshipValues = referenceRelationshipOptions.map((option) => option.value);
const howLongValues = referenceHowLongOptions.map((option) => option.value);
const ratingValues = referenceRatingOptions.map((option) => option.value);
const yesNoValues = referenceYesNoOptions.map((option) => option.value);

export const referenceResponseSchema = z.object({
  referenceId: z.preprocess(
    (value) => {
      if (typeof value === "number") {
        return value;
      }
      if (typeof value === "string" && /^\d+$/.test(value.trim())) {
        return Number.parseInt(value.trim(), 10);
      }
      return value;
    },
    z.number().int().positive("Reference request is invalid.")
  ),
  token: z.string().trim().min(1, "Reference token is required."),
  title: z.enum(referenceTitleOptions, { error: "Title is required." }),
  firstName: toRequiredTrimmedString(50, "First name"),
  lastName: toRequiredTrimmedString(50, "Last name"),
  address1: toRequiredTrimmedString(80, "Address line 1"),
  address2: toOptionalTrimmedString(80),
  town: toRequiredTrimmedString(80, "Town or city"),
  county: toOptionalTrimmedString(80),
  postcode: toRequiredTrimmedString(11, "Postcode"),
  phone: toRequiredTrimmedString(20, "Phone number"),
  relationship: integerFromUnknown("Relationship", relationshipValues),
  howLong: integerFromUnknown("How long you have known the tutor", howLongValues),
  trustworthy: integerFromUnknown("Trustworthiness rating", ratingValues),
  reliable: integerFromUnknown("Reliability rating", ratingValues),
  timekeeping: integerFromUnknown("Timekeeping rating", ratingValues),
  taughtBefore: integerFromUnknown("Teaching experience answer", yesNoValues),
  lessons: integerFromUnknown("Lesson recommendation answer", yesNoValues),
  favourable: integerFromUnknown("Overall recommendation rating", ratingValues),
  safeguarding: integerFromUnknown("Safeguarding confidence answer", yesNoValues),
  comment: toRequiredTrimmedString(2000, "Comment")
});

export type ReferenceRequestValues = z.infer<typeof referenceRequestSchema>;
export type ReferenceResponseValues = z.infer<typeof referenceResponseSchema>;
