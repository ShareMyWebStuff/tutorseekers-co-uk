import { getPool, type DbRow } from "@acme/db";
import { betterAuth } from "better-auth";

import { logInfo, logSuccess, toErrorMessage } from "../../../logger.js";
import type { SeedConfig, SeedDb } from "../types.js";

const DEFAULT_ADMIN_EMAIL = "admin@harmonydata.co.uk";
const DEFAULT_ADMIN_NAME = "Dave";
const ADMIN_ACCOUNT_TYPE = "A";
const ADMIN_PROFILE_TITLE = "TutorSeekers administrator account.";
const UK_COUNTRY_CODE = "GB";

type UserLookupRow = DbRow & {
  userId: number | string | null;
  accountType: string | null;
  name: string | null;
};

type CountryLookupRow = DbRow & {
  countryId: number | string | null;
};

function buildSeedAuth() {
  const baseURL = process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";
  const secret =
    process.env.BETTER_AUTH_SECRET?.trim() || "seed-only-secret-change-me-123456789012345";

  return betterAuth({
    appName: "TutorSeekers",
    baseURL,
    secret,
    database: getPool(),
    user: {
      additionalFields: {
        userId: {
          type: "number",
          input: false
        },
        accountType: {
          type: "string",
          input: true,
          required: false,
          defaultValue: " "
        },
        agreedAccountChecks: {
          type: "boolean",
          input: true,
          required: false,
          defaultValue: false
        }
      }
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true
    },
    emailVerification: {
      sendOnSignUp: false
    }
  });
}

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function normalizeAccountType(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toUpperCase();
  return normalized.length > 0 ? normalized : null;
}

function getAdminEmail(): string {
  return process.env.ADMIN_BOOTSTRAP_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
}

function getRequiredAdminPassword(): string {
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();
  if (!password) {
    throw new Error("ADMIN_BOOTSTRAP_PASSWORD is required to create the bootstrap admin user.");
  }

  return password;
}

async function lookupUserByEmail(db: SeedDb, email: string): Promise<UserLookupRow | null> {
  const rows = await db.query<UserLookupRow>(
    "SELECT userId, accountType, name FROM `user` WHERE email = ? LIMIT 1",
    [email]
  );

  return rows.length > 0 ? rows[0] : null;
}

async function resolveCountryIdOrZero(db: SeedDb): Promise<number> {
  const byCode = await db.query<CountryLookupRow>(
    "SELECT countryId FROM geo_countries WHERE ctryCode = ? LIMIT 1",
    [UK_COUNTRY_CODE]
  );
  const countryByCode = toPositiveInteger(byCode[0]?.countryId);
  if (countryByCode) {
    return countryByCode;
  }

  const byName = await db.query<CountryLookupRow>(
    "SELECT countryId FROM geo_countries WHERE country LIKE ? LIMIT 1",
    ["United Kingdom%"]
  );
  const countryByName = toPositiveInteger(byName[0]?.countryId);
  return countryByName ?? 0;
}

async function applySignupUpsert(db: SeedDb, userId: number, countryId: number): Promise<void> {
  await db.query(
    `
      CALL sp_better_auth_user_signup_upsert(
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `,
    [
      userId,
      0,
      "Dave",
      "Admin",
      "Dave",
      0,
      "Harmony Data",
      null,
      "Woking",
      "Surrey",
      "GU21 6YG",
      countryId,
      1,
      1,
      1,
      1,
      1
    ]
  );
}

async function applyAdminDetails(db: SeedDb, userId: number, displayName: string): Promise<void> {
  await db.execute(
    `
      UPDATE user_details
      SET
        profileTitle = ?,
        phone = NULL,
        mobile = NULL,
        tutorsHome = 1,
        tutorTravels = 1,
        tutorOnline = 1,
        teacher = 1,
        student = 1,
        degree = 1,
        dbs = 1,
        dbsVerified = 1
      WHERE userId = ?
    `,
    [ADMIN_PROFILE_TITLE, userId]
  );

  await db.execute(
    `
      UPDATE \`user\`
      SET
        accountType = ?,
        agreedAccountChecks = ?,
        emailVerified = ?,
        name = ?,
        updatedAt = CURRENT_TIMESTAMP(3)
      WHERE userId = ?
    `,
    [ADMIN_ACCOUNT_TYPE, 1, 1, displayName, userId]
  );
}

async function createAuthUser(
  db: SeedDb,
  seedAuth: ReturnType<typeof buildSeedAuth>,
  email: string,
  password: string
): Promise<number> {
  try {
    await seedAuth.api.signUpEmail({
      body: {
        email,
        password,
        name: DEFAULT_ADMIN_NAME,
        callbackURL: "/auth/verify-email",
        accountType: ADMIN_ACCOUNT_TYPE,
        agreedAccountChecks: true
      }
    });
  } catch (error) {
    const message = toErrorMessage(error).toLowerCase();
    const duplicate =
      message.includes("already exists") ||
      message.includes("duplicate") ||
      message.includes("unique");

    if (!duplicate) {
      throw error;
    }
  }

  const created = await lookupUserByEmail(db, email);
  const createdUserId = toPositiveInteger(created?.userId);
  if (!createdUserId) {
    throw new Error(`Failed to resolve bootstrap admin userId for ${email}.`);
  }

  const normalizedAccountType = normalizeAccountType(created?.accountType);
  if (normalizedAccountType !== ADMIN_ACCOUNT_TYPE) {
    throw new Error(
      `Existing account ${email} is not an admin account. Expected accountType ${ADMIN_ACCOUNT_TYPE}, found ${normalizedAccountType ?? "blank"}.`
    );
  }

  return createdUserId;
}

export async function seedAdminUser(db: SeedDb, _config: SeedConfig): Promise<void> {
  const email = getAdminEmail();
  logInfo(`seedAdminUser: start for ${email}`);

  const existing = await lookupUserByEmail(db, email);
  const existingUserId = toPositiveInteger(existing?.userId);
  const existingAccountType = normalizeAccountType(existing?.accountType);
  const existingDisplayName =
    typeof existing?.name === "string" && existing.name.trim().length > 0
      ? existing.name.trim()
      : DEFAULT_ADMIN_NAME;

  if (existingUserId && existingAccountType === ADMIN_ACCOUNT_TYPE) {
    const countryId = await resolveCountryIdOrZero(db);
    await applySignupUpsert(db, existingUserId, countryId);
    await applyAdminDetails(db, existingUserId, existingDisplayName);
    logSuccess(`seedAdminUser: admin account already exists for ${email}; bootstrap rows verified.`);
    return;
  }

  if (existingUserId) {
    const countryId = await resolveCountryIdOrZero(db);
    await applySignupUpsert(db, existingUserId, countryId);
    await applyAdminDetails(db, existingUserId, existingDisplayName);
    logSuccess(
      `seedAdminUser: promoted existing ${existingAccountType ?? "blank"} account for ${email} to admin.`
    );
    return;
  }

  const password = getRequiredAdminPassword();
  const countryId = await resolveCountryIdOrZero(db);
  const seedAuth = buildSeedAuth();
  const userId = await createAuthUser(db, seedAuth, email, password);

  await applySignupUpsert(db, userId, countryId);
  await applyAdminDetails(db, userId, DEFAULT_ADMIN_NAME);

  logSuccess(`seedAdminUser: created admin account for ${email}.`);
}
