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

type SubjectLookupRow = DbRow & {
  subjectId: number | string | null;
  subject: string | null;
};

type SubLevelLookupRow = DbRow & {
  subLevelId: number | string | null;
  levelItem: string | null;
};

type TownAssignment = {
  town: TownName;
  postcode: string;
};

type TutorSeedSubjectName =
  | "Maths"
  | "Physics"
  | "English Language"
  | "English Literature"
  | "Chemistry"
  | "Biology";

type TutorSeedLevelName = "GCSE/Nats 3-5" | "A-Level/Highers" | "Degree+";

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

type TutorSubjectCatalog = {
  subjectIdsByName: Map<TutorSeedSubjectName, number>;
  subLevelIdsByName: Map<TutorSeedLevelName, number>;
};

type TutorSubjectSeedRow = {
  subjectName: TutorSeedSubjectName;
  levelName: TutorSeedLevelName;
  inPersonRate: number | null;
  onlineRate: number;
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

const TUTOR_SUBJECT_TEMPLATES: readonly (readonly TutorSeedSubjectName[])[] = [
  ["Maths", "Physics"],
  ["Maths", "Chemistry"],
  ["Biology", "Chemistry"],
  ["English Language", "English Literature"],
  ["Maths", "Biology"],
  ["Physics", "Chemistry"],
  ["English Language", "Biology"],
  ["English Literature", "Chemistry"],
  ["Maths", "Physics", "Chemistry"],
  ["Biology", "English Language"]
] as const;

const TUTOR_SUBJECT_BASE_RATES: Record<
  TutorSeedSubjectName,
  { online: number; inPerson: number }
> = {
  Maths: { online: 30, inPerson: 36 },
  Physics: { online: 32, inPerson: 38 },
  "English Language": { online: 28, inPerson: 34 },
  "English Literature": { online: 28, inPerson: 34 },
  Chemistry: { online: 31, inPerson: 37 },
  Biology: { online: 30, inPerson: 36 }
};

const TUTOR_LEVEL_RATE_OFFSETS: Record<TutorSeedLevelName, number> = {
  "GCSE/Nats 3-5": 0,
  "A-Level/Highers": 6,
  "Degree+": 12
};

function formatOxfordList(values: readonly string[]): string {
  if (values.length === 0) {
    return "";
  }

  if (values.length === 1) {
    return values[0] ?? "";
  }

  if (values.length === 2) {
    return `${values[0]} and ${values[1]}`;
  }

  return `${values.slice(0, -1).join(", ")} and ${values[values.length - 1]}`;
}

function getTutorSubjectTemplate(index: number): readonly TutorSeedSubjectName[] {
  return TUTOR_SUBJECT_TEMPLATES[(index - 1) % TUTOR_SUBJECT_TEMPLATES.length]!;
}

function buildTutorProfileTitle(index: number, town: TownName): string {
  const subjectLabel = formatOxfordList(getTutorSubjectTemplate(index));
  return `${subjectLabel} tutor offering GCSE, A-Level and Degree+ support in ${town}.`;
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
  const dbs = isTutor && index % 2 === 0 ? 2 : 1;
  const tutoringMode = (index - 1) % 3;
  const tutorsHome = isTutor && tutoringMode !== 1 ? 2 : 1;
  const travelOptions = [3, 5, 7, 10] as const;
  const tutorTravels =
    !isTutor
      ? 1
      : tutoringMode === 0
        ? 0
        : travelOptions[(index - 1) % travelOptions.length]!;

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
    profileTitle: isTutor
      ? buildTutorProfileTitle(index, assignment.town)
      : `Synthetic ${cohort.key} account in ${assignment.town}.`,
    phone: index % 4 === 0 ? `01483${String(100000 + index).slice(-6)}` : null,
    mobile: index % 3 === 0 ? `07700${String(100000 + index).slice(-6)}` : null,
    tutorsHome,
    tutorTravels,
    tutorOnline: isTutor ? 2 : 1,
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

async function resolveTutorSubjectCatalog(db: SeedDb): Promise<TutorSubjectCatalog> {
  const subjectNames = [
    "Maths",
    "Physics",
    "English Language",
    "English Literature",
    "Chemistry",
    "Biology"
  ] as const satisfies readonly TutorSeedSubjectName[];
  const levelNames = [
    "GCSE/Nats 3-5",
    "A-Level/Highers",
    "Degree+"
  ] as const satisfies readonly TutorSeedLevelName[];

  const subjectRows = await db.query<SubjectLookupRow>(
    `
      SELECT subjectId, subject
      FROM sub_subject
      WHERE subject IN (?, ?, ?, ?, ?, ?)
    `,
    [...subjectNames]
  );
  const subLevelRows = await db.query<SubLevelLookupRow>(
    `
      SELECT subLevelId, levelItem
      FROM sub_level_item
      WHERE levelItem IN (?, ?, ?)
    `,
    [...levelNames]
  );

  const subjectIdsByName = new Map<TutorSeedSubjectName, number>();
  for (const row of subjectRows) {
    const subjectId = toPositiveInteger(row.subjectId);
    const subject = typeof row.subject === "string" ? row.subject.trim() : "";

    if (!subjectId || subject.length === 0) {
      continue;
    }

    if (subjectNames.includes(subject as TutorSeedSubjectName)) {
      subjectIdsByName.set(subject as TutorSeedSubjectName, subjectId);
    }
  }

  const subLevelIdsByName = new Map<TutorSeedLevelName, number>();
  for (const row of subLevelRows) {
    const subLevelId = toPositiveInteger(row.subLevelId);
    const levelItem = typeof row.levelItem === "string" ? row.levelItem.trim() : "";

    if (!subLevelId || levelItem.length === 0) {
      continue;
    }

    if (levelNames.includes(levelItem as TutorSeedLevelName)) {
      subLevelIdsByName.set(levelItem as TutorSeedLevelName, subLevelId);
    }
  }

  const missingSubjects = subjectNames.filter((subject) => !subjectIdsByName.has(subject));
  const missingLevels = levelNames.filter((level) => !subLevelIdsByName.has(level));

  if (missingSubjects.length > 0 || missingLevels.length > 0) {
    const details = [
      missingSubjects.length > 0 ? `subjects: ${missingSubjects.join(", ")}` : null,
      missingLevels.length > 0 ? `levels: ${missingLevels.join(", ")}` : null
    ]
      .filter((value): value is string => value !== null)
      .join("; ");

    throw new Error(
      `Tutor test-user subject seeding requires subject data. Missing ${details}. Run the subject seed before seed:test-users.`
    );
  }

  return {
    subjectIdsByName,
    subLevelIdsByName
  };
}

function buildTutorSubjectSeedRows(record: SyntheticUserRecord): TutorSubjectSeedRow[] {
  const subjectTemplate = getTutorSubjectTemplate(record.index);
  const offersInPerson = record.tutorsHome === 2 || record.tutorTravels > 0;
  const rows: TutorSubjectSeedRow[] = [];

  for (let subjectIndex = 0; subjectIndex < subjectTemplate.length; subjectIndex += 1) {
    const subjectName = subjectTemplate[subjectIndex]!;
    const baseRates = TUTOR_SUBJECT_BASE_RATES[subjectName];
    const rateVariation = ((record.index - 1) % 5) * 1.5;
    const levelNames = new Set<TutorSeedLevelName>(["GCSE/Nats 3-5"]);

    if (subjectIndex === 0 || record.index % 2 === 0) {
      levelNames.add("A-Level/Highers");
    }

    if (record.degree === 2 && subjectIndex === 0) {
      levelNames.add("Degree+");
    }

    if (record.index % 5 === 0 && subjectIndex === subjectTemplate.length - 1) {
      levelNames.add("Degree+");
    }

    for (const levelName of levelNames) {
      const levelOffset = TUTOR_LEVEL_RATE_OFFSETS[levelName];
      rows.push({
        subjectName,
        levelName,
        inPersonRate: offersInPerson ? baseRates.inPerson + levelOffset + rateVariation : null,
        onlineRate: baseRates.online + levelOffset + rateVariation
      });
    }
  }

  return rows;
}

async function replaceTutorSubjects(
  db: SeedDb,
  userId: number,
  record: SyntheticUserRecord,
  catalog: TutorSubjectCatalog
): Promise<void> {
  await db.execute("DELETE FROM user_subject WHERE userId = ?", [userId]);

  const seedRows = buildTutorSubjectSeedRows(record);
  if (seedRows.length === 0) {
    return;
  }

  const valuesSql = seedRows.map(() => "(?, ?, ?, ?, ?)").join(", ");
  const params: Array<number | null> = [];

  for (const row of seedRows) {
    const subjectId = catalog.subjectIdsByName.get(row.subjectName);
    const subLevelId = catalog.subLevelIdsByName.get(row.levelName);

    if (!subjectId || !subLevelId) {
      throw new Error(
        `Missing tutor subject catalog entry for ${row.subjectName} / ${row.levelName}.`
      );
    }

    params.push(userId, subjectId, subLevelId, row.inPersonRate, row.onlineRate);
  }

  await db.execute(
    `
      INSERT INTO user_subject (
        userId,
        subjectId,
        subLevelId,
        inPerson,
        online
      ) VALUES ${valuesSql}
    `,
    params
  );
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
  const tutorSubjectCatalog = await resolveTutorSubjectCatalog(db);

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
      if (cohort.accountType === "T") {
        await replaceTutorSubjects(db, authResult.userId, record, tutorSubjectCatalog);
      } else {
        await db.execute("DELETE FROM user_subject WHERE userId = ?", [authResult.userId]);
      }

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
