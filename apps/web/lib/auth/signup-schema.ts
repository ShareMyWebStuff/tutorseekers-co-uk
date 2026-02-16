import { z } from "zod";

import { CountryTypes } from "@/lib/constants/countries";

const countryValues = new Set<string>(CountryTypes.map((c) => c.value));

export const signupBaseSchema = z.object({
  accountType: z.enum(["P", "S", "T"]).optional(),

  title: z.string().default("0"),
  gender: z.string().default("0"),
  preferredName: z.string().max(50).default(""),
  firstName: z.string().max(50).default(""),
  lastName: z.string().max(50).default(""),

  addressLine1: z.string().max(80).default(""),
  addressLine2: z.string().max(80).default(""),
  town: z.string().max(80).default(""),
  county: z.string().max(80).default(""),
  postcode: z.string().max(11).default(""),
  country: z.string().refine((value) => countryValues.has(value), {
    message: "Invalid country"
  }).default("0"),

  safeguardingConfirmed: z.boolean().default(false),
  over18Confirmed: z.boolean().default(false),
  rightToWorkConfirmed: z.boolean().default(false),
  noOtherAccountsConfirmed: z.boolean().default(false),
  termsConfirmed: z.boolean().default(false),
  agreedAccountChecks: z.boolean().default(false),

  email: z.string().default(""),
  password: z.string().max(100).default(""),
  repeatPassword: z.string().max(100).default("")
});

export type SignupWizardValues = z.infer<typeof signupBaseSchema>;

function isTutor(values: Partial<SignupWizardValues>) {
  return values.accountType === "T";
}

export const step1Schema = z.object({
  accountType: z.enum(["P", "S", "T"])
});

export const step2Schema = z.object({
  accountType: z.enum(["P", "S", "T"]),
  title: z.string(),
  gender: z.string(),
  preferredName: z.string(),
  firstName: z.string(),
  lastName: z.string()
}).superRefine((values, ctx) => {
  if (values.preferredName.trim().length < 2 || values.preferredName.trim().length > 50) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["preferredName"],
      message: "Preferred Name must be between 2 and 50 characters."
    });
  }

  if (isTutor(values)) {
    if (values.title === "0") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["title"], message: "Title is required for tutors." });
    }

    if (values.gender === "0") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["gender"], message: "Gender is required for tutors." });
    }

    if (values.firstName.trim().length < 1 || values.firstName.trim().length > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["firstName"],
        message: "Firstname must be between 1 and 50 characters."
      });
    }

    if (values.lastName.trim().length < 1 || values.lastName.trim().length > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lastName"],
        message: "Last name must be between 1 and 50 characters."
      });
    }
  }
});

export const step3Schema = z.object({
  accountType: z.enum(["P", "S", "T"]),
  addressLine1: z.string(),
  addressLine2: z.string(),
  town: z.string(),
  county: z.string(),
  postcode: z.string(),
  country: z.string()
}).superRefine((values, ctx) => {
  if (values.town.trim().length < 1 || values.town.trim().length > 80) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["town"], message: "Town must be between 1 and 80 characters." });
  }

  if (values.postcode.trim().length < 3 || values.postcode.trim().length > 11) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["postcode"],
      message: "Postcode must be between 3 and 11 characters."
    });
  }

  if (isTutor(values)) {
    if (values.addressLine1.trim().length < 1 || values.addressLine1.trim().length > 80) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["addressLine1"],
        message: "Address Line 1 must be between 1 and 80 characters."
      });
    }

    if (values.addressLine2 && (values.addressLine2.trim().length < 1 || values.addressLine2.trim().length > 80)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["addressLine2"],
        message: "Address Line 2 must be between 1 and 80 characters when provided."
      });
    }

    if (values.county.trim().length < 1 || values.county.trim().length > 80) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["county"], message: "County must be between 1 and 80 characters." });
    }

    if (values.country === "0") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["country"], message: "Country is required for tutors." });
    }
  }
});

export const step4Schema = z.object({
  accountType: z.enum(["P", "S", "T"]),
  safeguardingConfirmed: z.boolean(),
  over18Confirmed: z.boolean(),
  rightToWorkConfirmed: z.boolean(),
  noOtherAccountsConfirmed: z.boolean(),
  termsConfirmed: z.boolean()
}).superRefine((values, ctx) => {
  const required = [
    ["safeguardingConfirmed", values.safeguardingConfirmed],
    ["over18Confirmed", values.over18Confirmed],
    ["noOtherAccountsConfirmed", values.noOtherAccountsConfirmed],
    ["termsConfirmed", values.termsConfirmed]
  ] as const;

  for (const [field, checked] of required) {
    if (!checked) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [field],
        message: "This confirmation is required."
      });
    }
  }

  if (isTutor(values) && !values.rightToWorkConfirmed) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["rightToWorkConfirmed"],
      message: "Tutors must confirm right to work in the UK."
    });
  }
});

export const step5EmailSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  repeatPassword: z.string().min(8, "Repeat password must be at least 8 characters.")
}).superRefine((values, ctx) => {
  if (values.password !== values.repeatPassword) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["repeatPassword"],
      message: "Passwords do not match."
    });
  }
});

export const signupDraftSchema = z.object({
  version: z.literal(1),
  step: z.number().int().min(1).max(5),
  values: signupBaseSchema.partial()
});

export type SignupDraft = z.infer<typeof signupDraftSchema>;

export function computeAgreedAccountChecks(values: Partial<SignupWizardValues>): boolean {
  const isTutorAccount = values.accountType === "T";

  const baseChecks =
    values.safeguardingConfirmed === true &&
    values.over18Confirmed === true &&
    values.noOtherAccountsConfirmed === true &&
    values.termsConfirmed === true;

  if (!baseChecks) {
    return false;
  }

  if (isTutorAccount) {
    return values.rightToWorkConfirmed === true;
  }

  return true;
}