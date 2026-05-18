"use server";

import { headers } from "next/headers";

import { execute, query, type DbRow } from "@acme/db";
import { auth } from "@/lib/auth";
import {
  computeAgreedAccountChecks,
  signupBaseSchema,
  step2Schema,
  step3Schema,
  step4Schema,
  step5EmailSchema,
  type SignupWizardValues
} from "@/lib/auth/signup-schema";

type CompleteOAuthSignupInput = Omit<
  Pick<
    SignupWizardValues,
    | "accountType"
    | "title"
    | "gender"
    | "preferredName"
    | "firstName"
    | "lastName"
    | "addressLine1"
    | "addressLine2"
    | "town"
    | "county"
    | "postcode"
    | "country"
    | "safeguardingConfirmed"
    | "over18Confirmed"
    | "rightToWorkConfirmed"
    | "noOtherAccountsConfirmed"
    | "termsConfirmed"
    | "agreedAccountChecks"
  >,
  "accountType"
> & {
  accountType: "P" | "S" | "T";
};

type CompleteEmailPasswordSignupInput = CompleteOAuthSignupInput &
  Pick<SignupWizardValues, "email" | "password" | "repeatPassword">;

export type CreateEmailPasswordSignupResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      message: string;
    };

type SessionUser = {
  id?: string;
  userId?: string | number | null;
};

type UserIdRow = DbRow & {
  userId?: number | string | null;
};

type CountryIdRow = DbRow & {
  countryId?: number | string | null;
};

const completeOAuthSignupSchema = signupBaseSchema
  .pick({
    accountType: true,
    title: true,
    gender: true,
    preferredName: true,
    firstName: true,
    lastName: true,
    addressLine1: true,
    addressLine2: true,
    town: true,
    county: true,
    postcode: true,
    country: true,
    safeguardingConfirmed: true,
    over18Confirmed: true,
    rightToWorkConfirmed: true,
    noOtherAccountsConfirmed: true,
    termsConfirmed: true,
    agreedAccountChecks: true
  })
  .extend({
    accountType: step2Schema.shape.accountType
  });

const completeEmailPasswordSignupSchema = signupBaseSchema
  .pick({
    accountType: true,
    title: true,
    gender: true,
    preferredName: true,
    firstName: true,
    lastName: true,
    addressLine1: true,
    addressLine2: true,
    town: true,
    county: true,
    postcode: true,
    country: true,
    safeguardingConfirmed: true,
    over18Confirmed: true,
    rightToWorkConfirmed: true,
    noOtherAccountsConfirmed: true,
    termsConfirmed: true,
    agreedAccountChecks: true,
    email: true,
    password: true,
    repeatPassword: true
  })
  .extend({
    accountType: step2Schema.shape.accountType
  });

function normalizePositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toUnsignedSmallInt(value: string): number {
  if (!/^\d+$/.test(value.trim())) {
    return 0;
  }

  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}

function toRequiredText(value: string): string {
  return value.trim();
}

function toNullableText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getDisplayName(values: CompleteOAuthSignupInput): string {
  if (values.accountType === "T") {
    return `${values.firstName} ${values.lastName}`.trim();
  }

  return values.preferredName.trim();
}

function parseCompleteOAuthSignupInput(input: unknown): CompleteOAuthSignupInput {
  let candidate: unknown = input;

  if (typeof input === "string") {
    try {
      candidate = JSON.parse(decodeURIComponent(input));
    } catch {
      throw new Error("Invalid OAuth signup payload.");
    }
  }

  const parsed = completeOAuthSignupSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error("Invalid OAuth signup payload.");
  }

  const normalized: CompleteOAuthSignupInput = {
    ...parsed.data,
    agreedAccountChecks: computeAgreedAccountChecks(parsed.data)
  };

  for (const schema of [step2Schema, step3Schema, step4Schema]) {
    const stepResult = schema.safeParse(normalized);
    if (!stepResult.success) {
      throw new Error(stepResult.error.issues[0]?.message || "Invalid OAuth signup payload.");
    }
  }

  return normalized;
}

function parseCompleteEmailPasswordSignupInput(input: unknown): CompleteEmailPasswordSignupInput {
  const parsed = completeEmailPasswordSignupSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Invalid signup payload.");
  }

  const normalized: CompleteEmailPasswordSignupInput = {
    ...parsed.data,
    agreedAccountChecks: computeAgreedAccountChecks(parsed.data)
  };

  for (const schema of [step2Schema, step3Schema, step4Schema, step5EmailSchema]) {
    const stepResult = schema.safeParse(normalized);
    if (!stepResult.success) {
      throw new Error(stepResult.error.issues[0]?.message || "Invalid signup payload.");
    }
  }

  return normalized;
}

async function resolveNumericUserId(sessionUser: SessionUser): Promise<number> {
  const fromSession = normalizePositiveInteger(sessionUser.userId);
  if (fromSession) {
    return fromSession;
  }

  if (!sessionUser.id) {
    throw new Error("Not authenticated");
  }

  const rows = await query<UserIdRow>("SELECT userId FROM `user` WHERE id = ? LIMIT 1", [
    sessionUser.id
  ]);
  const fromDatabase = normalizePositiveInteger(rows[0]?.userId);

  if (!fromDatabase) {
    throw new Error("Unable to resolve user id.");
  }

  return fromDatabase;
}

async function resolveCountryId(countryCode: string): Promise<number> {
  const normalizedCode = countryCode.trim().toUpperCase();

  if (!normalizedCode || normalizedCode === "0") {
    return 0;
  }

  const rows = await query<CountryIdRow>(
    "SELECT countryId FROM geo_countries WHERE ctryCode = ? LIMIT 1",
    [normalizedCode]
  );
  const countryId = normalizePositiveInteger(rows[0]?.countryId);
  return countryId ?? 0;
}

async function callSignupUpsertProcedure(
  userId: number,
  input: CompleteOAuthSignupInput
): Promise<void> {
  const countryId = await resolveCountryId(input.country);
  const title = toUnsignedSmallInt(input.title);
  const gender = toUnsignedSmallInt(input.gender);

  await query(
    `
      CALL sp_better_auth_user_signup_upsert(
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `,
    [
      userId,
      title,
      toNullableText(input.firstName),
      toNullableText(input.lastName),
      toRequiredText(input.preferredName),
      gender,
      toNullableText(input.addressLine1),
      toNullableText(input.addressLine2),
      toRequiredText(input.town),
      toNullableText(input.county),
      toRequiredText(input.postcode),
      countryId,
      input.safeguardingConfirmed ? 1 : 0,
      input.over18Confirmed ? 1 : 0,
      input.rightToWorkConfirmed ? 1 : 0,
      input.noOtherAccountsConfirmed ? 1 : 0,
      input.termsConfirmed ? 1 : 0
    ]
  );
}

export async function completeOAuthSignup(input: unknown): Promise<void> {
  const payload = parseCompleteOAuthSignupInput(input);
  const session = await auth.api.getSession({ headers: await headers() });
  const sessionUser = (session?.user ?? null) as SessionUser | null;

  if (!sessionUser?.id) {
    throw new Error("Not authenticated");
  }

  await execute(
    "UPDATE `user` SET name = ?, accountType = ?, agreedAccountChecks = ?, updatedAt = CURRENT_TIMESTAMP(3) WHERE id = ?",
    [getDisplayName(payload), payload.accountType, payload.agreedAccountChecks ? 1 : 0, sessionUser.id]
  );

  const userId = await resolveNumericUserId(sessionUser);
  await callSignupUpsertProcedure(userId, payload);
}

function toSignupErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    const lowered = error.message.toLowerCase();
    if (lowered.includes("user already exists") || lowered.includes("already exists")) {
      return "User already exists";
    }

    return error.message;
  }

  return "Unable to create account.";
}

function normalizeSignupCallbackUrl(value: unknown): string {
  if (typeof value === "string" && value.trim().startsWith("/")) {
    return value.trim();
  }

  return "/auth/sign-in?verified=true";
}

export async function createEmailPasswordSignup(
  input: unknown,
  callbackURL?: unknown
): Promise<CreateEmailPasswordSignupResult> {
  try {
    const payload = parseCompleteEmailPasswordSignupInput(input);
    const displayName = getDisplayName(payload);
    const signupResult = await auth.api.signUpEmail({
      headers: await headers(),
      body: {
        email: payload.email,
        password: payload.password,
        name: displayName,
        accountType: payload.accountType,
        agreedAccountChecks: payload.agreedAccountChecks,
        callbackURL: normalizeSignupCallbackUrl(callbackURL)
      }
    });

    const authUserId = (signupResult.user as { id?: unknown }).id;
    if (typeof authUserId !== "string" || authUserId.trim().length === 0) {
      throw new Error("Unable to resolve created account.");
    }

    await execute(
      "UPDATE `user` SET name = ?, accountType = ?, agreedAccountChecks = ?, updatedAt = CURRENT_TIMESTAMP(3) WHERE id = ?",
      [displayName, payload.accountType, payload.agreedAccountChecks ? 1 : 0, authUserId]
    );

    const userId = await resolveNumericUserId({ id: authUserId });
    await callSignupUpsertProcedure(userId, payload);

    return { ok: true };
  } catch (error) {
    console.error("[signup] failed to create email/password account", error);
    return {
      ok: false,
      message: toSignupErrorMessage(error)
    };
  }
}
