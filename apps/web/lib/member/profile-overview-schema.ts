import { z } from "zod";

import { titleOptions } from "@/lib/constants/signup";

export const PROFILE_TITLE_MAX = 200;
export const PHONE_MAX = 20;
export const MOBILE_MAX = 20;
export const PROFILE_OVERVIEW_PARENT_STUDENT_FIELDS = [
  "profileTitle",
  "preferredName",
  "town",
  "postcode",
  "countryId"
] as const;

export const TUTORING_YES_NO_OPTIONS = [
  { key: "1", label: "No" },
  { key: "2", label: "Yes" }
] as const;

export const TUTOR_TRAVEL_OPTIONS = [
  { key: "0", label: "No travel" },
  { key: "1", label: "1 Mile" },
  { key: "3", label: "3 Miles" },
  { key: "5", label: "5 Miles" },
  { key: "7", label: "7 Miles" },
  { key: "10", label: "10 Miles" },
  { key: "99", label: "10 Miles +" }
] as const;

const TITLE_OPTION_VALUES = new Set<string>(titleOptions.map((option) => option.value));

const YES_NO_VALUES = TUTORING_YES_NO_OPTIONS.map((option) => option.key) as [string, ...string[]];
const TRAVEL_VALUES = TUTOR_TRAVEL_OPTIONS.map((option) => option.key) as [string, ...string[]];

function trimToEmpty(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "";
}

const profileTitleSchema = z
  .string()
  .max(
    PROFILE_TITLE_MAX,
    `Profile Title must be ${PROFILE_TITLE_MAX} characters or fewer.`
  )
  .optional()
  .transform(trimToEmpty);

const preferredNameSchema = z
  .string()
  .max(50, "Preferred Name must be 50 characters or fewer.")
  .optional()
  .transform(trimToEmpty)
  .refine((value) => value.length >= 2 && value.length <= 50, {
    message: "Preferred Name must be between 2 and 50 characters."
  });

const requiredNameSchema = (fieldLabel: string) =>
  z
    .string()
    .max(50, `${fieldLabel} must be 50 characters or fewer.`)
    .optional()
    .transform(trimToEmpty)
    .refine((value) => value.length >= 1 && value.length <= 50, {
      message: `${fieldLabel} must be between 1 and 50 characters.`
    });

const requiredAddressSchema = (fieldLabel: string, min: number, max: number) =>
  z
    .string()
    .max(max, `${fieldLabel} must be ${max} characters or fewer.`)
    .optional()
    .transform(trimToEmpty)
    .refine((value) => value.length >= min && value.length <= max, {
      message: `${fieldLabel} must be between ${min} and ${max} characters.`
    });

const optionalAddressSchema = (fieldLabel: string, max: number) =>
  z
    .string()
    .max(max, `${fieldLabel} must be ${max} characters or fewer.`)
    .optional()
    .transform(trimToEmpty);

const optionalPhoneSchema = (fieldLabel: string, max: number) =>
  z
    .string()
    .max(max, `${fieldLabel} must be ${max} characters or fewer.`)
    .optional()
    .transform(trimToEmpty);

const titleSchema = z
  .string()
  .refine((value) => TITLE_OPTION_VALUES.has(value), {
    message: "Please select a valid title."
  })
  .refine((value) => value !== "0", {
    message: "Title is required."
  });

const countryIdSchema = z
  .string()
  .trim()
  .refine((value) => /^\d+$/.test(value), {
    message: "Please select a valid country."
  })
  .refine((value) => value !== "0", {
    message: "Country is required."
  });

export const profileOverviewFormSchema = z.object({
  profileTitle: profileTitleSchema,
  preferredName: preferredNameSchema,
  title: titleSchema,
  firstName: requiredNameSchema("First Name"),
  lastName: requiredNameSchema("Last Name"),
  phone: optionalPhoneSchema("Phone", PHONE_MAX),
  mobile: optionalPhoneSchema("Mobile", MOBILE_MAX),
  address1: requiredAddressSchema("Address Line 1", 1, 80),
  address2: optionalAddressSchema("Address Line 2", 80),
  town: requiredAddressSchema("Town", 1, 80),
  county: requiredAddressSchema("County", 1, 80),
  postcode: requiredAddressSchema("Postcode", 3, 11),
  countryId: countryIdSchema,
  tutorsHome: z.enum(YES_NO_VALUES, {
    message: "Please select whether you tutor from home."
  }),
  tutorTravels: z.enum(TRAVEL_VALUES, {
    message: "Please select how far you travel."
  }),
  tutorOnline: z.enum(YES_NO_VALUES, {
    message: "Please select whether you tutor online."
  }),
  teacher: z.enum(YES_NO_VALUES, {
    message: "Please select whether you are a teacher."
  }),
  student: z.enum(YES_NO_VALUES, {
    message: "Please select whether you are in education."
  }),
  degree: z.enum(YES_NO_VALUES, {
    message: "Please select whether you hold a degree."
  })
});

export const profileOverviewParentStudentFormSchema = z.object({
  profileTitle: profileTitleSchema,
  preferredName: preferredNameSchema,
  town: requiredAddressSchema("Town", 1, 80),
  postcode: requiredAddressSchema("Postcode", 3, 11),
  countryId: countryIdSchema
});

export const personalInfoFormSchema = profileOverviewFormSchema.pick({
  preferredName: true,
  title: true,
  firstName: true,
  lastName: true,
  phone: true,
  mobile: true,
  address1: true,
  address2: true,
  town: true,
  county: true,
  postcode: true,
  countryId: true
});

export type ProfileOverviewFormValues = z.infer<typeof profileOverviewFormSchema>;
export type ProfileOverviewParentStudentFormValues = z.infer<
  typeof profileOverviewParentStudentFormSchema
>;
export type PersonalInfoFormValues = z.infer<typeof personalInfoFormSchema>;
export type ProfileOverviewFormField = keyof ProfileOverviewFormValues;
export type ProfileOverviewFormErrors = Partial<
  Record<ProfileOverviewFormField, string>
>;
export type PersonalInfoFormField = keyof PersonalInfoFormValues;
export type PersonalInfoFormErrors = Partial<Record<PersonalInfoFormField, string>>;

export function toPersonalInfoFormValues(
  values: ProfileOverviewFormValues
): PersonalInfoFormValues {
  return {
    preferredName: values.preferredName,
    title: values.title,
    firstName: values.firstName,
    lastName: values.lastName,
    phone: values.phone,
    mobile: values.mobile,
    address1: values.address1,
    address2: values.address2,
    town: values.town,
    county: values.county,
    postcode: values.postcode,
    countryId: values.countryId
  };
}
