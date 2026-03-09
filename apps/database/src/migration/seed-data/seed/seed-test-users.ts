import { getPool, type DbRow } from "@acme/db";
import { betterAuth } from "better-auth";

import { logInfo, logSuccess, toErrorMessage } from "../../../logger.js";
import type { SeedConfig, SeedDb } from "../types.js";

export const TEST_USER_DEFAULT_PASSWORD = "RollandRat01!";

const USERS_PER_COHORT = 100;
const UK_COUNTRY_CODE = "GB";

type AccountType = "T" | "P" | "S";
type TownName = "Byfleet" | "Woking" | "Guildford";

type CohortConfig = {
  key: "tutor" | "parent" | "student";
  label: "Tutor" | "Parent" | "Student";
  accountType: AccountType;
  emailPrefix: string;
};

const COHORTS: readonly CohortConfig[] = [
  { key: "tutor", label: "Tutor", accountType: "T", emailPrefix: "tutor" },
  { key: "parent", label: "Parent", accountType: "P", emailPrefix: "parent" },
  { key: "student", label: "Student", accountType: "S", emailPrefix: "student" }
] as const;

type TownPlan = {
  town: TownName;
  requested: number;
  postcodes: readonly string[];
};

const TOWN_PLANS: readonly TownPlan[] = [
  {
    town: "Byfleet",
    requested: 34,
    postcodes: ["KT14 7DF", "KT14 7DG", "KT14 7DH"]
  },
  {
    town: "Woking",
    requested: 33,
    postcodes: ["GU21 3PB", "GU21 2AA", "GU21 2AB"]
  },
  {
    town: "Guildford",
    requested: 33,
    postcodes: ["GU1 1AA", "GU1 1AD", "GU1 1LG"]
  }
] as const;

type UserLookupRow = DbRow & {
  userId: number | string | null;
};

type CountryLookupRow = DbRow & {
  countryId: number | string | null;
};

type TownAssignment = {
  town: TownName;
  postcode: string;
};

type SyntheticUserRecord = {
  cohort: CohortConfig;
  index: number;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  preferredName: string;
  title: number;
  gender: number;
  address1: string;
  address2: string | null;
  town: TownName;
  county: string;
  postcode: string;
  profileTitle: string;
  phone: string | null;
  mobile: string | null;
  tutorsHome: number;
  tutorTravels: number;
  tutorOnline: number;
  teacher: number;
  student: number;
  degree: number;
  dbs: number;
  dbsVerified: number;
};

type CohortStats = {
  requested: number;
  created: number;
  skipped: number;
};

type TownStats = {
  requested: number;
  created: number;
  skipped: number;
};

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

function buildTownAssignments(): TownAssignment[] {
  const assignments: TownAssignment[] = [];

  for (const plan of TOWN_PLANS) {
    for (let offset = 0; offset < plan.requested; offset += 1) {
      assignments.push({
        town: plan.town,
        postcode: plan.postcodes[offset % plan.postcodes.length]
      });
    }
  }

  return assignments;
}

function buildSyntheticUserRecord(
  cohort: CohortConfig,
  index: number,
  assignment: TownAssignment
): SyntheticUserRecord {
  const padded = String(index).padStart(3, "0");
  const preferredName = `${cohort.label}${padded}`;
  const isTutor = cohort.accountType === "T";
  const travelOptions = [0, 1, 3, 5, 7, 10, 99] as const;
  const dbs = isTutor && index % 2 === 0 ? 2 : 1;

  return {
    cohort,
    index,
    email: `${cohort.emailPrefix}${index}@harmonydata.co.uk`,
    displayName: preferredName,
    firstName: `${cohort.label}${padded}`,
    lastName: `Synthetic${cohort.label}${((index - 1) % 50) + 1}`,
    preferredName,
    title: isTutor ? ((index - 1) % 7) + 1 : 0,
    gender: isTutor ? ((index - 1) % 3) + 1 : 0,
    address1: `Synthetic Building ${index}, Example Test Street`,
    address2: index % 2 === 0 ? `Unit ${((index - 1) % 9) + 1}` : null,
    town: assignment.town,
    county: "Testshire",
    postcode: assignment.postcode,
    profileTitle: `Synthetic ${cohort.key} account in ${assignment.town}.`,
    phone: index % 4 === 0 ? `01483${String(100000 + index).slice(-6)}` : null,
    mobile: index % 3 === 0 ? `07700${String(100000 + index).slice(-6)}` : null,
    tutorsHome: isTutor && index % 2 === 0 ? 2 : 1,
    tutorTravels: isTutor ? travelOptions[(index - 1) % travelOptions.length] : 1,
    tutorOnline: isTutor && index % 3 === 0 ? 2 : 1,
    teacher: isTutor && index % 4 === 0 ? 2 : 1,
    student: isTutor && index % 5 === 0 ? 2 : 1,
    degree: isTutor && index % 3 === 1 ? 2 : 1,
    dbs,
    dbsVerified: dbs === 2 && index % 6 === 0 ? 2 : 1
  };
}

async function lookupUserByEmail(db: SeedDb, email: string): Promise<UserLookupRow | null> {
  const rows = await db.query<UserLookupRow>(
    "SELECT userId FROM `user` WHERE email = ? LIMIT 1",
    [email]
  );

  return rows.length > 0 ? rows[0] : null;
}

async function resolveUkCountryId(db: SeedDb): Promise<number> {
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
  if (countryByName) {
    return countryByName;
  }

  throw new Error("Unable to resolve United Kingdom countryId from geo_countries.");
}

async function ensureAuthUser(
  db: SeedDb,
  seedAuth: ReturnType<typeof buildSeedAuth>,
  record: SyntheticUserRecord
): Promise<{ userId: number; created: boolean }> {
  const existing = await lookupUserByEmail(db, record.email);
  if (existing) {
    const existingUserId = toPositiveInteger(existing.userId);
    if (!existingUserId) {
      throw new Error(`Existing auth user for ${record.email} has an invalid userId.`);
    }

    return { userId: existingUserId, created: false };
  }

  try {
    await seedAuth.api.signUpEmail({
      body: {
        email: record.email,
        password: TEST_USER_DEFAULT_PASSWORD,
        name: record.displayName,
        callbackURL: "/auth/verify-email",
        accountType: record.cohort.accountType,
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

  const created = await lookupUserByEmail(db, record.email);
  const createdUserId = toPositiveInteger(created?.userId);
  if (!createdUserId) {
    throw new Error(`Failed to resolve userId after Better Auth signup for ${record.email}.`);
  }

  return { userId: createdUserId, created: true };
}

async function applySignupUpsert(
  db: SeedDb,
  userId: number,
  countryId: number,
  record: SyntheticUserRecord
): Promise<void> {
  await db.query(
    `
      CALL sp_better_auth_user_signup_upsert(
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `,
    [
      userId,
      record.title,
      record.firstName,
      record.lastName,
      record.preferredName,
      record.gender,
      record.address1,
      record.address2,
      record.town,
      record.county,
      record.postcode,
      countryId,
      1,
      1,
      1,
      1,
      1
    ]
  );
}

async function applyProfileDetails(
  db: SeedDb,
  userId: number,
  record: SyntheticUserRecord
): Promise<void> {
  await db.execute(
    `
      UPDATE user_details
      SET
        profileTitle = ?,
        phone = ?,
        mobile = ?,
        tutorsHome = ?,
        tutorTravels = ?,
        tutorOnline = ?,
        teacher = ?,
        student = ?,
        degree = ?,
        dbs = ?,
        dbsVerified = ?
      WHERE userId = ?
    `,
    [
      record.profileTitle,
      record.phone,
      record.mobile,
      record.tutorsHome,
      record.tutorTravels,
      record.tutorOnline,
      record.teacher,
      record.student,
      record.degree,
      record.dbs,
      record.dbsVerified,
      userId
    ]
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
    [record.cohort.accountType, 1, 1, record.displayName, userId]
  );
}

async function applySeedAccountVerificationStatus(
  db: SeedDb,
  userId: number
): Promise<void> {
  await db.execute(
    `
      INSERT INTO user_account_verification_status (
        userId,
        validatedMobile,
        verified,
        idVerified,
        photoVerified,
        idPhotoVerified,
        addrVerified,
        dbsVerified,
        refsVerified
      ) VALUES (
        ?,
        true,
        true,
        true,
        true,
        true,
        true,
        true,
        true
      )
      ON DUPLICATE KEY UPDATE
        validatedMobile = VALUES(validatedMobile),
        verified = VALUES(verified),
        idVerified = VALUES(idVerified),
        photoVerified = VALUES(photoVerified),
        idPhotoVerified = VALUES(idPhotoVerified),
        addrVerified = VALUES(addrVerified),
        dbsVerified = VALUES(dbsVerified),
        refsVerified = VALUES(refsVerified)
    `,
    [userId]
  );
}

function createCohortStats(): Record<CohortConfig["key"], CohortStats> {
  return {
    tutor: { requested: USERS_PER_COHORT, created: 0, skipped: 0 },
    parent: { requested: USERS_PER_COHORT, created: 0, skipped: 0 },
    student: { requested: USERS_PER_COHORT, created: 0, skipped: 0 }
  };
}

function createTownStats(): Record<TownName, TownStats> {
  return {
    Byfleet: {
      requested: TOWN_PLANS[0].requested * COHORTS.length,
      created: 0,
      skipped: 0
    },
    Woking: {
      requested: TOWN_PLANS[1].requested * COHORTS.length,
      created: 0,
      skipped: 0
    },
    Guildford: {
      requested: TOWN_PLANS[2].requested * COHORTS.length,
      created: 0,
      skipped: 0
    }
  };
}

export async function seedTestUsers(db: SeedDb, _config: SeedConfig): Promise<void> {
  logInfo("seedTestUsers: start");
  logInfo("seedTestUsers: using Better Auth email/password creation path.");
  logInfo("seedTestUsers: default password is set by TEST_USER_DEFAULT_PASSWORD.");

  const townAssignments = buildTownAssignments();
  if (townAssignments.length !== USERS_PER_COHORT) {
    throw new Error(
      `Town distribution must total ${USERS_PER_COHORT}, found ${townAssignments.length}.`
    );
  }

  const countryId = await resolveUkCountryId(db);
  const seedAuth = buildSeedAuth();

  const cohortStats = createCohortStats();
  const townStats = createTownStats();
  let totalCreated = 0;
  let totalSkipped = 0;

  for (const cohort of COHORTS) {
    for (let index = 1; index <= USERS_PER_COHORT; index += 1) {
      const assignment = townAssignments[index - 1];
      const record = buildSyntheticUserRecord(cohort, index, assignment);
      const authResult = await ensureAuthUser(db, seedAuth, record);

      await applySignupUpsert(db, authResult.userId, countryId, record);
      await applyProfileDetails(db, authResult.userId, record);
      await applySeedAccountVerificationStatus(db, authResult.userId);

      if (authResult.created) {
        totalCreated += 1;
        cohortStats[cohort.key].created += 1;
        townStats[assignment.town].created += 1;
      } else {
        totalSkipped += 1;
        cohortStats[cohort.key].skipped += 1;
        townStats[assignment.town].skipped += 1;
      }
    }

    logInfo(
      `seedTestUsers: ${cohort.key} requested=${cohortStats[cohort.key].requested}, created=${cohortStats[cohort.key].created}, skipped=${cohortStats[cohort.key].skipped}`
    );
  }

  const totalRequested = USERS_PER_COHORT * COHORTS.length;
  if (totalCreated + totalSkipped !== totalRequested) {
    throw new Error(
      `seedTestUsers processed ${totalCreated + totalSkipped} rows; expected ${totalRequested}.`
    );
  }

  logSuccess(
    `seedTestUsers: ${totalRequested} requested, ${totalCreated} created, ${totalSkipped} skipped.`
  );
  logInfo(
    `seedTestUsers: Byfleet requested=${townStats.Byfleet.requested}, created=${townStats.Byfleet.created}, skipped=${townStats.Byfleet.skipped}`
  );
  logInfo(
    `seedTestUsers: Woking requested=${townStats.Woking.requested}, created=${townStats.Woking.created}, skipped=${townStats.Woking.skipped}`
  );
  logInfo(
    `seedTestUsers: Guildford requested=${townStats.Guildford.requested}, created=${townStats.Guildford.created}, skipped=${townStats.Guildford.skipped}`
  );
  logInfo("seedTestUsers: complete");
}
