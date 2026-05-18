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

export const referenceResponseTitleOptions = [
  "Mr",
  "Mrs",
  "Miss",
  "Ms",
  "Dr",
  "Prof",
  "Other",
  "Prefer not to say"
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
  { value: 7, label: "Friend" },
  { value: 8, label: "Family member" },
  { value: 1, label: "Colleague" },
  { value: 2, label: "Employer or manager" },
  { value: 9, label: "Former employer or manager" },
  { value: 3, label: "Teacher or lecturer" },
  { value: 4, label: "Parent or guardian of a student" },
  { value: 10, label: "Student" },
  { value: 5, label: "Professional acquaintance" },
  { value: 6, label: "Other" }
] as const;

export const referenceHowLongOptions = [
  { value: 1, label: "Less than 6 months" },
  { value: 2, label: "6–12 months" },
  { value: 3, label: "1–2 years" },
  { value: 4, label: "3–5 years" },
  { value: 5, label: "More than 5 years" }
] as const;

export const referenceTeachingObservationOptions = [
  { value: 2, label: "Yes, on many occasions" },
  { value: 3, label: "Yes, once or twice" },
  { value: 1, label: "No" },
  { value: 4, label: "Not sure / unable to comment" }
] as const;

export const referenceTrustworthinessOptions = [
  { value: 5, label: "Very trustworthy" },
  { value: 4, label: "Trustworthy" },
  { value: 2, label: "Some concerns" },
  { value: 1, label: "Serious concerns" },
  { value: 3, label: "Not sure / unable to comment" }
] as const;

export const referenceReliabilityOptions = [
  { value: 5, label: "Very reliable" },
  { value: 4, label: "Reliable" },
  { value: 2, label: "Sometimes unreliable" },
  { value: 1, label: "Unreliable" },
  { value: 3, label: "Not sure / unable to comment" }
] as const;

export const referenceTimekeepingOptions = [
  { value: 5, label: "Very punctual" },
  { value: 4, label: "Usually punctual" },
  { value: 2, label: "Sometimes late" },
  { value: 1, label: "Often late" },
  { value: 3, label: "Not sure / unable to comment" }
] as const;

export const referenceOverallRecommendationOptions = [
  { value: 5, label: "Highly recommend" },
  { value: 4, label: "Recommend" },
  { value: 3, label: "Recommend with reservations" },
  { value: 1, label: "Do not recommend" },
  { value: 2, label: "Not sure / unable to comment" }
] as const;

export const referenceLessonRecommendationOptions = [
  { value: 2, label: "Yes, without hesitation" },
  { value: 3, label: "Yes, with some reservations" },
  { value: 1, label: "No" },
  { value: 4, label: "Not sure / unable to comment" }
] as const;

export const referenceSafeguardingConfidenceOptions = [
  { value: 2, label: "Very confident" },
  { value: 3, label: "Confident" },
  { value: 4, label: "Some concerns" },
  { value: 1, label: "Serious concerns" },
  { value: 5, label: "Not sure / unable to comment" }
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
const teachingObservationValues = referenceTeachingObservationOptions.map((option) => option.value);
const trustworthinessValues = referenceTrustworthinessOptions.map((option) => option.value);
const reliabilityValues = referenceReliabilityOptions.map((option) => option.value);
const timekeepingValues = referenceTimekeepingOptions.map((option) => option.value);
const overallRecommendationValues = referenceOverallRecommendationOptions.map((option) => option.value);
const lessonRecommendationValues = referenceLessonRecommendationOptions.map((option) => option.value);
const safeguardingConfidenceValues = referenceSafeguardingConfidenceOptions.map((option) => option.value);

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
  title: z.enum(referenceResponseTitleOptions, { error: "Title is required." }),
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
  trustworthy: integerFromUnknown("Trustworthiness rating", trustworthinessValues),
  reliable: integerFromUnknown("Reliability rating", reliabilityValues),
  timekeeping: integerFromUnknown("Timekeeping rating", timekeepingValues),
  taughtBefore: integerFromUnknown("Teaching experience answer", teachingObservationValues),
  lessons: integerFromUnknown("Lesson recommendation answer", lessonRecommendationValues),
  favourable: integerFromUnknown("Overall recommendation rating", overallRecommendationValues),
  safeguarding: integerFromUnknown("Safeguarding confidence answer", safeguardingConfidenceValues),
  comment: toOptionalTrimmedString(2000)
});

export type ReferenceRequestValues = z.infer<typeof referenceRequestSchema>;
export type ReferenceResponseValues = z.infer<typeof referenceResponseSchema>;
