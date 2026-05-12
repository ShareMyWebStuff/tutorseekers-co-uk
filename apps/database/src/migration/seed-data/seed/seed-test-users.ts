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

type LanguageLookupRow = DbRow & {
  languageId: number | string | null;
  language: string | null;
};

type ProficiencyLookupRow = DbRow & {
  proficiencyId: number | string | null;
  proficiency: string | null;
};

type ProfileMediaLookupRow = DbRow & {
  mediaId: number | string | null;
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

type TutorSeedLanguageName =
  | "English"
  | "Arabic"
  | "French"
  | "Gujarati"
  | "Hindi"
  | "Italian"
  | "Mandarin"
  | "Polish"
  | "Spanish"
  | "Urdu";

type TutorSeedLanguageProficiencyName = "Intermediate" | "Advanced" | "Superior" | "Master";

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

type TutorLanguageCatalog = {
  languageIdsByName: Map<TutorSeedLanguageName, number>;
  proficiencyIdsByName: Map<TutorSeedLanguageProficiencyName, number>;
};

type TutorSubjectSeedRow = {
  subjectName: TutorSeedSubjectName;
  levelName: TutorSeedLevelName;
  inPersonRate: number | null;
  onlineRate: number;
};

type SeededUserRef = {
  userId: number;
  record: SyntheticUserRecord;
};

type SeededTutorPaymentOrder = {
  tutorUserId: number;
  purchaserUserId: number;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId: string;
  productType: "L" | "M";
  productTitle: string;
  productDescription: string | null;
  subjectLabel: string | null;
  levelLabel: string | null;
  deliveryMode: "I" | "O" | "N";
  grossAmount: number;
  platformFeeAmount: number;
  netAmount: number;
  lessonCreditCount: number;
  paidAt: string;
  miscellaneousReceivedAt: string | null;
  miscellaneousReceivedByUserId: number | null;
};

type SeededTutorExpense = {
  tutorUserId: number;
  expenseCategory: "N" | "T" | "P" | "S" | "O";
  title: string;
  description: string | null;
  amount: number;
  expenseDate: string;
  stockQuantity: number | null;
  remainingStockQuantity: number | null;
  receiptBucket: string;
  receiptKey: string;
  receiptFileName: string | null;
};

type TutorFinanceSeedStats = {
  tutorCount: number;
  paymentCount: number;
  expenseCount: number;
};

type TutorAboutSeedContent = {
  aboutYou: string;
  experience: string;
  methods: string;
};

type TutorLanguageSeedRow = {
  languageName: TutorSeedLanguageName;
  spokenProficiencyName: TutorSeedLanguageProficiencyName;
  writtenProficiencyName: TutorSeedLanguageProficiencyName;
  native: boolean;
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

const TUTOR_ADDITIONAL_LANGUAGE_ROWS = [
  {
    languageName: "French",
    spokenProficiencyName: "Advanced",
    writtenProficiencyName: "Advanced"
  },
  {
    languageName: "Spanish",
    spokenProficiencyName: "Advanced",
    writtenProficiencyName: "Intermediate"
  },
  {
    languageName: "Polish",
    spokenProficiencyName: "Superior",
    writtenProficiencyName: "Advanced"
  },
  {
    languageName: "Hindi",
    spokenProficiencyName: "Superior",
    writtenProficiencyName: "Advanced"
  },
  {
    languageName: "Gujarati",
    spokenProficiencyName: "Advanced",
    writtenProficiencyName: "Intermediate"
  },
  {
    languageName: "Arabic",
    spokenProficiencyName: "Advanced",
    writtenProficiencyName: "Advanced"
  },
  {
    languageName: "Urdu",
    spokenProficiencyName: "Superior",
    writtenProficiencyName: "Advanced"
  },
  {
    languageName: "Mandarin",
    spokenProficiencyName: "Intermediate",
    writtenProficiencyName: "Intermediate"
  },
  {
    languageName: "Italian",
    spokenProficiencyName: "Advanced",
    writtenProficiencyName: "Advanced"
  }
] as const satisfies readonly Omit<TutorLanguageSeedRow, "native">[];

const SEEDED_FINANCE_START_DATE = "2026-01-01";
const SEEDED_FINANCE_END_DATE = "2026-05-31";
const SEEDED_FINANCE_END_EXCLUSIVE = "2026-06-01 00:00:00";
const SEEDED_FINANCE_CHECKOUT_PREFIX = "seed-finance";
const SEEDED_FINANCE_RECEIPT_PREFIX = "seed/synthetic-finance";
const SEEDED_FINANCE_PAYMENT_COUNT_PER_MONTH = 6;
const SEEDED_FINANCE_EXPENSE_COUNT_PER_MONTH = 4;
const SEEDED_FINANCE_MONTHS = [
  { year: 2026, month: 1 },
  { year: 2026, month: 2 },
  { year: 2026, month: 3 },
  { year: 2026, month: 4 },
  { year: 2026, month: 5 }
] as const;
const SEEDED_TUTOR_ABOUT_VERIFIED_BY_USER_ID = 1;
const SEEDED_PROFILE_PHOTO_MEDIA_CAT_ID = 1;
const SEEDED_PROFILE_PHOTO_MEDIA_TYPE_ID = 10;
const SEEDED_PROFILE_PHOTO_FILE_SUFFIX = "seed";
const SEEDED_PROFILE_PHOTO_VERIFIED_BY_USER_ID = 1;

const SEEDED_TUTOR_SCHOOLS: Record<TownName, readonly string[]> = {
  Byfleet: [
    "Brooklands Park School",
    "West Byfleet College",
    "River Wey Academy",
    "St George's Green School",
    "Byfleet Sixth Form Centre"
  ],
  Woking: [
    "Woking Green Academy",
    "Maybury Park School",
    "Goldsworth Community College",
    "Hoe Valley Sixth Form",
    "Pyrford Bridge School"
  ],
  Guildford: [
    "North Guildford Academy",
    "Merrow Hill School",
    "Surrey Hills Sixth Form",
    "Weyside College",
    "Guildford Park School"
  ]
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

function formatTutorDeliverySummary(record: SyntheticUserRecord): string {
  const modes: string[] = [];

  if (record.tutorOnline === 2) {
    modes.push("online");
  }

  if (record.tutorsHome === 2) {
    modes.push("from my home classroom");
  }

  if (record.tutorTravels > 0) {
    modes.push(`in students' homes within ${record.tutorTravels} miles`);
  }

  if (modes.length === 0) {
    return "online";
  }

  return formatOxfordList(modes);
}

function formatTutorAudience(record: SyntheticUserRecord): string {
  const levels = getTutorLevelOptions(record);
  const labels = levels.map((level) => {
    if (level === "Degree+") {
      return "undergraduate";
    }

    if (level === "A-Level/Highers") {
      return "A-Level";
    }

    return "GCSE";
  });

  return formatOxfordList(labels);
}

function getTutorSubjectCluster(
  record: SyntheticUserRecord
): "maths" | "science" | "english" | "stem" {
  const subjects = getTutorSubjectTemplate(record.index);
  const hasMaths = subjects.includes("Maths");
  const hasEnglish =
    subjects.includes("English Language") || subjects.includes("English Literature");
  const hasScience =
    subjects.includes("Physics") || subjects.includes("Chemistry") || subjects.includes("Biology");

  if (hasMaths && hasScience) {
    return "stem";
  }

  if (hasScience) {
    return "science";
  }

  if (hasEnglish) {
    return "english";
  }

  return "maths";
}

function pickDistinctTutorSchools(record: SyntheticUserRecord): [string, string] {
  const schools = SEEDED_TUTOR_SCHOOLS[record.town];
  const first = schools[(record.index - 1) % schools.length] ?? schools[0]!;
  const second =
    schools[(record.index + 1) % schools.length] ?? schools[1] ?? schools[0]!;

  return first === second ? [first, schools[(record.index + 2) % schools.length] ?? first] : [first, second];
}

function getTutorLeadershipRole(record: SyntheticUserRecord): string {
  const cluster = getTutorSubjectCluster(record);

  if (cluster === "english") {
    return [
      "Head of English",
      "Key Stage 4 English Lead",
      "Literacy Coordinator",
      "Head of Humanities"
    ][(record.index - 1) % 4]!;
  }

  if (cluster === "science") {
    return [
      "Head of Science",
      "Second in Science",
      "Head of Chemistry",
      "Key Stage 4 Science Coordinator"
    ][(record.index - 1) % 4]!;
  }

  if (cluster === "stem") {
    return [
      "Head of Maths",
      "STEM Coordinator",
      "Second in Science",
      "Key Stage 5 Maths Lead"
    ][(record.index - 1) % 4]!;
  }

  return [
    "Head of Maths",
    "Key Stage 4 Maths Lead",
    "Numeracy Coordinator",
    "Second in Department for Maths"
  ][(record.index - 1) % 4]!;
}

function buildTutorAboutYou(record: SyntheticUserRecord): string {
  const subjects = formatOxfordList(getTutorSubjectTemplate(record.index));
  const deliverySummary = formatTutorDeliverySummary(record);
  const audience = formatTutorAudience(record);
  const cluster = getTutorSubjectCluster(record);
  const templateIndex = (record.index - 1) % 3;

  const opening =
    templateIndex === 0
      ? `I tutor ${subjects} for ${audience} students in ${record.town} and the surrounding area, and I offer lessons ${deliverySummary}.`
      : templateIndex === 1
        ? `My tutoring focuses on ${subjects}, supporting ${audience} learners who need clear explanations, steady structure and consistent encouragement. I currently teach ${deliverySummary}.`
        : `I work with ${audience} students across ${subjects}, helping them strengthen subject knowledge, improve exam technique and feel more confident asking questions. I offer tutoring ${deliverySummary}.`;

  const focus =
    cluster === "english"
      ? "I place a lot of value on reading carefully, thinking clearly and expressing ideas in precise written English, because those habits make a real difference to confidence and grades."
      : cluster === "science"
        ? "I enjoy breaking big topics into manageable steps, linking core ideas together and helping students explain scientific thinking accurately instead of just memorising facts."
        : cluster === "stem"
          ? "Many of the students I support want help with both mathematical fluency and scientific problem solving, so I keep lessons calm, practical and focused on the reasoning behind each step."
          : "I like lessons to feel calm, purposeful and well paced, with plenty of modelling, guided practice and time for students to explain their thinking rather than rushing to an answer.";

  const close =
    templateIndex === 2
      ? "My aim is always to leave students feeling more organised, more capable and clearer about what to do next between lessons."
      : "Whether a student needs catch-up support or stretch towards higher grades, I try to make each lesson feel encouraging, focused and genuinely useful.";

  return `${opening}\n\n${focus} ${close}`;
}

function buildTutorExperience(record: SyntheticUserRecord): string {
  const shouldInclude = record.teacher === 2 || record.index % 9 === 0;
  if (!shouldInclude) {
    return "";
  }

  const [schoolOne, schoolTwo] = pickDistinctTutorSchools(record);
  const role = getTutorLeadershipRole(record);
  const yearsTutoring = 4 + (record.index % 9);
  const cluster = getTutorSubjectCluster(record);

  const detail =
    cluster === "english"
      ? "That experience has given me a strong understanding of how to move students from general ideas to well-structured, evidence-based answers under timed conditions."
      : cluster === "science"
        ? "I have worked with mixed-attainment classes, intervention groups and exam cohorts, so I am comfortable adapting explanations for both confidence-building and higher-grade stretch."
        : "That background means I am used to spotting gaps quickly, planning targeted intervention and helping students make measurable progress over a term rather than relying on last-minute cramming.";

  return `I have been tutoring for ${yearsTutoring} years and have previously taught in schools including ${schoolOne} and ${schoolTwo}. My school roles have included ${role}, alongside responsibility for GCSE intervention, mock preparation and progress tracking.\n\n${detail}`;
}

function buildTutorMethods(record: SyntheticUserRecord): string {
  const shouldInclude = record.index % 5 === 0 || record.index % 7 === 0;
  if (!shouldInclude) {
    return "";
  }

  const cluster = getTutorSubjectCluster(record);

  if (cluster === "english") {
    return "I structure lessons around close reading, discussion and modelled writing. We usually begin with a short retrieval task or quotation recall, then break down a text or question together before planning and writing in manageable steps. I use live feedback, sentence stems and model paragraphs so students can see exactly how strong analytical writing is built and then practise doing it independently.";
  }

  if (cluster === "science") {
    return "My tutoring lessons are built around small chunks of explanation, regular recall and lots of checking for understanding. I use diagrams, dual coding, quick quizzes and exam-command-word practice so students understand the science itself and also how to communicate it clearly in assessments. I like to finish with a short review so the student leaves knowing what has improved and what to revise next.";
  }

  if (cluster === "stem") {
    return "I normally start with a short diagnostic starter to see what has stuck and where misconceptions remain. From there I model worked examples, talk through why a method works, and move into guided then independent practice. I keep notes on recurring mistakes so we can revisit weak areas, build fluency, and connect classroom content to the style of questions students will actually face in tests and exams.";
  }

  return "My teaching method is structured but flexible. I begin with a quick diagnostic task, model one or two worked examples, and then move into guided practice before independent questions. I use retrieval practice, error logs and regular exam-style problems so students become more accurate, more confident and more independent over time.";
}

function buildTutorAboutContent(record: SyntheticUserRecord): TutorAboutSeedContent {
  return {
    aboutYou: buildTutorAboutYou(record),
    experience: buildTutorExperience(record),
    methods: buildTutorMethods(record)
  };
}

function buildTutorLanguageSeedRows(record: SyntheticUserRecord): TutorLanguageSeedRow[] {
  const shouldInclude = record.index % 6 === 0 || record.index % 11 === 0;
  if (!shouldInclude) {
    return [];
  }

  const hasNativeAdditionalLanguage = record.index % 22 === 0;
  const rows: TutorLanguageSeedRow[] = [
    {
      languageName: "English",
      spokenProficiencyName: hasNativeAdditionalLanguage ? "Superior" : "Master",
      writtenProficiencyName: hasNativeAdditionalLanguage ? "Superior" : "Master",
      native: !hasNativeAdditionalLanguage
    }
  ];

  if (record.index % 11 !== 0) {
    return rows;
  }

  const additionalLanguageIndex =
    (Math.floor(record.index / 11) - 1) % TUTOR_ADDITIONAL_LANGUAGE_ROWS.length;
  const firstAdditionalLanguage = TUTOR_ADDITIONAL_LANGUAGE_ROWS[additionalLanguageIndex]!;
  rows.push({
    ...firstAdditionalLanguage,
    native: hasNativeAdditionalLanguage
  });

  if (record.index % 33 !== 0) {
    return rows;
  }

  const secondAdditionalLanguage =
    TUTOR_ADDITIONAL_LANGUAGE_ROWS[
      (additionalLanguageIndex + 3) % TUTOR_ADDITIONAL_LANGUAGE_ROWS.length
    ]!;

  if (rows.some((row) => row.languageName === secondAdditionalLanguage.languageName)) {
    return rows;
  }

  rows.push({
    ...secondAdditionalLanguage,
    native: false
  });

  return rows;
}

function padTwoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDateOnly(year: number, month: number, day: number): string {
  return `${year}-${padTwoDigits(month)}-${padTwoDigits(day)}`;
}

function formatDateTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): string {
  return `${formatDateOnly(year, month, day)} ${padTwoDigits(hour)}:${padTwoDigits(minute)}:00`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function createSeededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function pickOne<T>(values: readonly T[], random: () => number): T {
  return values[Math.floor(random() * values.length)] ?? values[0]!;
}

function getTutorLevelOptions(record: SyntheticUserRecord): TutorSeedLevelName[] {
  const levels: TutorSeedLevelName[] = ["GCSE/Nats 3-5"];

  if (record.index % 2 === 0 || record.teacher === 2) {
    levels.push("A-Level/Highers");
  }

  if (record.degree === 2) {
    levels.push("Degree+");
  }

  return levels;
}

function getTutorDeliveryModeCodes(record: SyntheticUserRecord): Array<"I" | "O"> {
  const modes: Array<"I" | "O"> = [];

  if (record.tutorOnline === 2) {
    modes.push("O");
  }

  if (record.tutorsHome === 2 || record.tutorTravels > 0) {
    modes.push("I");
  }

  return modes.length > 0 ? modes : ["O"];
}

function getExpenseCategoryCode(category: "stationery" | "travel" | "petrol" | "stock" | "other"): "N" | "T" | "P" | "S" | "O" {
  switch (category) {
    case "travel":
      return "T";
    case "petrol":
      return "P";
    case "stock":
      return "S";
    case "other":
      return "O";
    default:
      return "N";
  }
}

function buildSeededTutorPaymentOrders(
  tutor: SeededUserRef,
  parents: readonly SeededUserRef[]
): SeededTutorPaymentOrder[] {
  const payments: SeededTutorPaymentOrder[] = [];
  const subjectTemplate = getTutorSubjectTemplate(tutor.record.index);
  const levelOptions = getTutorLevelOptions(tutor.record);
  const deliveryModes = getTutorDeliveryModeCodes(tutor.record);

  for (let monthOffset = 0; monthOffset < SEEDED_FINANCE_MONTHS.length; monthOffset += 1) {
    const month = SEEDED_FINANCE_MONTHS[monthOffset]!;
    const daysInMonth = getDaysInMonth(month.year, month.month);

    for (let paymentIndex = 0; paymentIndex < SEEDED_FINANCE_PAYMENT_COUNT_PER_MONTH; paymentIndex += 1) {
      const slot = paymentIndex + 1;
      const random = createSeededRandom(
        tutor.record.index * 1000 + month.month * 100 + slot * 17
      );
      const purchaser =
        parents[(tutor.record.index + monthOffset * 7 + paymentIndex * 11) % parents.length]!;
      const subjectName = pickOne(subjectTemplate, random);
      const levelName = pickOne(levelOptions, random);
      const isMiscellaneous = paymentIndex === SEEDED_FINANCE_PAYMENT_COUNT_PER_MONTH - 1;
      const deliveryMode = isMiscellaneous ? "N" : pickOne(deliveryModes, random);
      const day = Math.min(
        daysInMonth,
        2 + Math.floor(random() * Math.max(daysInMonth - 2, 1))
      );
      const paidAt = formatDateTime(
        month.year,
        month.month,
        day,
        9 + Math.floor(random() * 8),
        Math.floor(random() * 4) * 15
      );
      const grossAmount = isMiscellaneous
        ? roundCurrency(24 + random() * 72)
        : roundCurrency(32 + random() * 26 + (levelName === "Degree+" ? 8 : levelName === "A-Level/Highers" ? 4 : 0));
      const platformFeeRate = isMiscellaneous ? 0.08 : 0.12;
      const platformFeeAmount = roundCurrency(grossAmount * platformFeeRate);
      const netAmount = roundCurrency(grossAmount - platformFeeAmount);
      const checkoutToken = `${SEEDED_FINANCE_CHECKOUT_PREFIX}-${tutor.record.index}-${month.year}${padTwoDigits(month.month)}-${padTwoDigits(slot)}`;
      const title = isMiscellaneous
        ? pickOne(
            [
              `${subjectName} revision resource pack`,
              `${subjectName} mock paper marking`,
              `${subjectName} exam strategy session notes`,
              `${subjectName} study materials bundle`
            ],
            random
          )
        : `${deliveryMode === "O" ? "Online" : "In-person"} ${subjectName} lesson`;
      const description = isMiscellaneous
        ? `${levelName} ${subjectName} support materials purchased by ${purchaser.record.preferredName}.`
        : `${levelName} ${subjectName} tuition booked by ${purchaser.record.preferredName}.`;

      payments.push({
        tutorUserId: tutor.userId,
        purchaserUserId: purchaser.userId,
        stripeCheckoutSessionId: checkoutToken,
        stripePaymentIntentId: `${checkoutToken}-pi`,
        productType: isMiscellaneous ? "M" : "L",
        productTitle: title,
        productDescription: description,
        subjectLabel: subjectName,
        levelLabel: levelName,
        deliveryMode,
        grossAmount,
        platformFeeAmount,
        netAmount,
        lessonCreditCount: 0,
        paidAt,
        miscellaneousReceivedAt: isMiscellaneous ? paidAt : null,
        miscellaneousReceivedByUserId: isMiscellaneous ? tutor.userId : null
      });
    }
  }

  return payments;
}

function buildSeededTutorExpenses(tutor: SeededUserRef): SeededTutorExpense[] {
  const expenses: SeededTutorExpense[] = [];
  const categories = ["stationery", "travel", "petrol", "stock", "other"] as const;

  for (let monthOffset = 0; monthOffset < SEEDED_FINANCE_MONTHS.length; monthOffset += 1) {
    const month = SEEDED_FINANCE_MONTHS[monthOffset]!;
    const daysInMonth = getDaysInMonth(month.year, month.month);

    for (let expenseIndex = 0; expenseIndex < SEEDED_FINANCE_EXPENSE_COUNT_PER_MONTH; expenseIndex += 1) {
      const slot = expenseIndex + 1;
      const random = createSeededRandom(
        tutor.record.index * 2000 + month.month * 100 + slot * 29
      );
      const category = categories[(tutor.record.index + monthOffset + expenseIndex) % categories.length]!;
      const day = Math.min(
        daysInMonth,
        1 + Math.floor(random() * Math.max(daysInMonth - 1, 1))
      );
      const expenseDate = formatDateOnly(month.year, month.month, day);
      const receiptKey = `${SEEDED_FINANCE_RECEIPT_PREFIX}/${tutor.userId}/${month.year}${padTwoDigits(month.month)}/${padTwoDigits(slot)}.txt`;

      let title = "Business expense";
      let description: string | null = null;
      let amount = 0;
      let stockQuantity: number | null = null;
      let remainingStockQuantity: number | null = null;

      switch (category) {
        case "travel":
          amount = roundCurrency(14 + random() * 22);
          title = `Mileage to ${tutor.record.town} lessons`;
          description = `Local travel costs for home tutoring sessions in ${tutor.record.town}.`;
          break;
        case "petrol":
          amount = roundCurrency(28 + random() * 26);
          title = "Petrol for tutoring travel";
          description = `Fuel costs for ${tutor.record.town} and nearby lesson journeys.`;
          break;
        case "stock":
          amount = roundCurrency(22 + random() * 36);
          stockQuantity = 8 + Math.floor(random() * 15);
          remainingStockQuantity = Math.max(1, stockQuantity - (2 + ((tutor.record.index + slot) % 5)));
          title = pickOne(
            [
              "GCSE revision workbook packs",
              "Scientific calculator stock",
              "Graph paper and formula sheet packs",
              "Homework printout bundles"
            ],
            random
          );
          description = `Printed stock kept ready for tutoring sessions and revision handouts.`;
          break;
        case "other":
          amount = roundCurrency(12 + random() * 30);
          title = pickOne(
            [
              "Video meeting subscription",
              "Tutor profile promotion",
              "Planning software subscription",
              "Teaching resource licence"
            ],
            random
          );
          description = "General tutoring business overhead.";
          break;
        default:
          amount = roundCurrency(8 + random() * 18);
          title = pickOne(
            [
              "Exercise books and lined paper",
              "Printer ink and worksheets",
              "Whiteboard markers and pens",
              "Stationery restock"
            ],
            random
          );
          description = "Day-to-day teaching materials and stationery.";
          break;
      }

      expenses.push({
        tutorUserId: tutor.userId,
        expenseCategory: getExpenseCategoryCode(category),
        title,
        description,
        amount,
        expenseDate,
        stockQuantity,
        remainingStockQuantity,
        receiptBucket: "seed-data",
        receiptKey,
        receiptFileName: null
      });
    }
  }

  return expenses;
}

async function replaceTutorFinanceSeedData(
  db: SeedDb,
  tutor: SeededUserRef,
  parents: readonly SeededUserRef[]
): Promise<{ payments: number; expenses: number }> {
  const paymentRows = buildSeededTutorPaymentOrders(tutor, parents);
  const expenseRows = buildSeededTutorExpenses(tutor);

  await db.execute(
    `
      DELETE FROM user_tutor_payment_order
      WHERE tutorUserId = ?
        AND stripeCheckoutSessionId LIKE ?
        AND paidAt >= ?
        AND paidAt < ?
    `,
    [
      tutor.userId,
      `${SEEDED_FINANCE_CHECKOUT_PREFIX}-%`,
      `${SEEDED_FINANCE_START_DATE} 00:00:00`,
      SEEDED_FINANCE_END_EXCLUSIVE
    ]
  );

  await db.execute(
    `
      DELETE FROM user_tutor_finance_expense
      WHERE tutorUserId = ?
        AND receiptKey LIKE ?
        AND expenseDate >= ?
        AND expenseDate <= ?
    `,
    [tutor.userId, `${SEEDED_FINANCE_RECEIPT_PREFIX}/%`, SEEDED_FINANCE_START_DATE, SEEDED_FINANCE_END_DATE]
  );

  if (paymentRows.length > 0) {
    const paymentValuesSql = paymentRows
      .map(() => "(?, ?, NULL, ?, ?, 'A', 'GBP', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .join(", ");
    const paymentParams: Array<number | string | null> = [];

    for (const row of paymentRows) {
      paymentParams.push(
        row.tutorUserId,
        row.purchaserUserId,
        row.stripeCheckoutSessionId,
        row.stripePaymentIntentId,
        row.productType,
        row.productTitle,
        row.productDescription,
        row.subjectLabel,
        row.levelLabel,
        row.deliveryMode,
        row.grossAmount,
        row.platformFeeAmount,
        row.netAmount,
        row.lessonCreditCount,
        row.paidAt,
        row.miscellaneousReceivedAt,
        row.miscellaneousReceivedByUserId
      );
    }

    await db.execute(
      `
        INSERT INTO user_tutor_payment_order (
          tutorUserId,
          purchaserUserId,
          paymentProductId,
          stripeCheckoutSessionId,
          stripePaymentIntentId,
          paymentStatus,
          currencyCode,
          productType,
          productTitle,
          productDescription,
          subjectLabel,
          levelLabel,
          deliveryMode,
          grossAmount,
          platformFeeAmount,
          netAmount,
          lessonCreditCount,
          paidAt,
          miscellaneousReceivedAt,
          miscellaneousReceivedByUserId
        ) VALUES ${paymentValuesSql}
      `,
      paymentParams
    );
  }

  if (expenseRows.length > 0) {
    const expenseValuesSql = expenseRows
      .map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .join(", ");
    const expenseParams: Array<number | string | null> = [];

    for (const row of expenseRows) {
      expenseParams.push(
        row.tutorUserId,
        row.expenseCategory,
        row.title,
        row.description,
        row.amount,
        row.expenseDate,
        row.stockQuantity,
        row.remainingStockQuantity,
        row.receiptBucket,
        row.receiptKey,
        row.receiptFileName
      );
    }

    await db.execute(
      `
        INSERT INTO user_tutor_finance_expense (
          tutorUserId,
          expenseCategory,
          title,
          description,
          amount,
          expenseDate,
          stockQuantity,
          remainingStockQuantity,
          receiptBucket,
          receiptKey,
          receiptFileName
        ) VALUES ${expenseValuesSql}
      `,
      expenseParams
    );
  }

  return {
    payments: paymentRows.length,
    expenses: expenseRows.length
  };
}

async function seedSyntheticTutorFinanceActivity(
  db: SeedDb,
  tutors: readonly SeededUserRef[],
  parents: readonly SeededUserRef[]
): Promise<TutorFinanceSeedStats> {
  if (tutors.length === 0 || parents.length === 0) {
    return {
      tutorCount: tutors.length,
      paymentCount: 0,
      expenseCount: 0
    };
  }

  let paymentCount = 0;
  let expenseCount = 0;

  for (const tutor of tutors) {
    const seeded = await replaceTutorFinanceSeedData(db, tutor, parents);
    paymentCount += seeded.payments;
    expenseCount += seeded.expenses;
  }

  return {
    tutorCount: tutors.length,
    paymentCount,
    expenseCount
  };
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

async function resolveTutorLanguageCatalog(db: SeedDb): Promise<TutorLanguageCatalog> {
  const languageNames = [
    "English",
    "Arabic",
    "French",
    "Gujarati",
    "Hindi",
    "Italian",
    "Mandarin",
    "Polish",
    "Spanish",
    "Urdu"
  ] as const satisfies readonly TutorSeedLanguageName[];
  const proficiencyNames = [
    "Intermediate",
    "Advanced",
    "Superior",
    "Master"
  ] as const satisfies readonly TutorSeedLanguageProficiencyName[];
  const languagePlaceholders = languageNames.map(() => "?").join(", ");
  const proficiencyPlaceholders = proficiencyNames.map(() => "?").join(", ");

  const languageRows = await db.query<LanguageLookupRow>(
    `
      SELECT languageId, language
      FROM lan_language
      WHERE language IN (${languagePlaceholders})
    `,
    [...languageNames]
  );
  const proficiencyRows = await db.query<ProficiencyLookupRow>(
    `
      SELECT proficiencyId, proficiency
      FROM lan_proficiency
      WHERE proficiency IN (${proficiencyPlaceholders})
    `,
    [...proficiencyNames]
  );

  const languageIdsByName = new Map<TutorSeedLanguageName, number>();
  for (const row of languageRows) {
    const languageId = toPositiveInteger(row.languageId);
    const language = typeof row.language === "string" ? row.language.trim() : "";

    if (!languageId || language.length === 0) {
      continue;
    }

    if (languageNames.includes(language as TutorSeedLanguageName)) {
      languageIdsByName.set(language as TutorSeedLanguageName, languageId);
    }
  }

  const proficiencyIdsByName = new Map<TutorSeedLanguageProficiencyName, number>();
  for (const row of proficiencyRows) {
    const proficiencyId = toPositiveInteger(row.proficiencyId);
    const proficiency = typeof row.proficiency === "string" ? row.proficiency.trim() : "";

    if (!proficiencyId || proficiency.length === 0) {
      continue;
    }

    if (proficiencyNames.includes(proficiency as TutorSeedLanguageProficiencyName)) {
      proficiencyIdsByName.set(
        proficiency as TutorSeedLanguageProficiencyName,
        proficiencyId
      );
    }
  }

  const missingLanguages = languageNames.filter((language) => !languageIdsByName.has(language));
  const missingProficiencies = proficiencyNames.filter(
    (proficiency) => !proficiencyIdsByName.has(proficiency)
  );

  if (missingLanguages.length > 0 || missingProficiencies.length > 0) {
    const details = [
      missingLanguages.length > 0 ? `languages: ${missingLanguages.join(", ")}` : null,
      missingProficiencies.length > 0
        ? `proficiencies: ${missingProficiencies.join(", ")}`
        : null
    ]
      .filter((value): value is string => value !== null)
      .join("; ");

    throw new Error(
      `Tutor test-user language seeding requires language data. Missing ${details}. Run the language seed before seed:test-users.`
    );
  }

  return {
    languageIdsByName,
    proficiencyIdsByName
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

async function replaceTutorLanguages(
  db: SeedDb,
  userId: number,
  record: SyntheticUserRecord,
  catalog: TutorLanguageCatalog
): Promise<number> {
  await db.execute("DELETE FROM user_language WHERE userId = ?", [userId]);

  const seedRows = buildTutorLanguageSeedRows(record);
  if (seedRows.length === 0) {
    return 0;
  }

  const valuesSql = seedRows.map(() => "(?, ?, ?, ?, ?)").join(", ");
  const params: number[] = [];

  for (const row of seedRows) {
    const languageId = catalog.languageIdsByName.get(row.languageName);
    const spokenProficiencyId = catalog.proficiencyIdsByName.get(row.spokenProficiencyName);
    const writtenProficiencyId = catalog.proficiencyIdsByName.get(row.writtenProficiencyName);

    if (!languageId || !spokenProficiencyId || !writtenProficiencyId) {
      throw new Error(
        `Missing tutor language catalog entry for ${row.languageName} / ${row.spokenProficiencyName} / ${row.writtenProficiencyName}.`
      );
    }

    params.push(
      userId,
      languageId,
      spokenProficiencyId,
      writtenProficiencyId,
      row.native ? 1 : 0
    );
  }

  await db.execute(
    `
      INSERT INTO user_language (
        userId,
        languageId,
        spokenProficiencyId,
        writtenProficiencyId,
        native
      ) VALUES ${valuesSql}
    `,
    params
  );

  return seedRows.length;
}

async function applyTutorAboutContent(
  db: SeedDb,
  userId: number,
  record: SyntheticUserRecord
): Promise<void> {
  const about = buildTutorAboutContent(record);

  await db.execute(
    `
      INSERT INTO user_about (
        userId,
        aboutYou,
        experience,
        methods,
        verifiedBy
      ) VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        aboutYou = VALUES(aboutYou),
        experience = VALUES(experience),
        methods = VALUES(methods),
        verifiedBy = VALUES(verifiedBy)
    `,
    [
      userId,
      about.aboutYou,
      about.experience,
      about.methods,
      SEEDED_TUTOR_ABOUT_VERIFIED_BY_USER_ID
    ]
  );

  await db.execute("DELETE FROM user_about_new WHERE userId = ?", [userId]);
  await db.execute("DELETE FROM user_about_error WHERE userId = ?", [userId]);
  await db.execute(
    `
      UPDATE user_verifications
      SET about = false,
          outstanding = CASE
            WHEN profilePhoto OR profileVideo OR photo_vs_photo_id OR photo OR photoId OR addressId OR dbs OR reference OR groupName OR addSubject OR profileTitle OR qualCert
            THEN true
            ELSE false
          END
      WHERE userId = ?
    `,
    [userId]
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

function shouldSeedProfilePhoto(record: SyntheticUserRecord): boolean {
  return record.index % 5 !== 0;
}

async function setActiveVerifiedProfilePhotoReference(
  db: SeedDb,
  userId: number
): Promise<void> {
  const rows = await db.query<ProfileMediaLookupRow>(
    `
      SELECT mediaId
      FROM user_media_profile
      WHERE userId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
        AND status = 'V'
        AND verifiedBy IS NOT NULL
      ORDER BY slotNo DESC, mediaId DESC
      LIMIT 1
    `,
    [userId, SEEDED_PROFILE_PHOTO_MEDIA_CAT_ID, SEEDED_PROFILE_PHOTO_MEDIA_TYPE_ID]
  );
  const mediaId = toPositiveInteger(rows[0]?.mediaId);

  await db.execute("UPDATE user_details SET photoMediaId = ? WHERE userId = ?", [
    mediaId,
    userId
  ]);
}

async function applySeedProfilePhoto(
  db: SeedDb,
  userId: number,
  record: SyntheticUserRecord
): Promise<boolean> {
  await db.execute(
    `
      DELETE FROM user_media_profile
      WHERE userId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
        AND fileSuffix = ?
    `,
    [
      userId,
      SEEDED_PROFILE_PHOTO_MEDIA_CAT_ID,
      SEEDED_PROFILE_PHOTO_MEDIA_TYPE_ID,
      SEEDED_PROFILE_PHOTO_FILE_SUFFIX
    ]
  );

  if (!shouldSeedProfilePhoto(record)) {
    await setActiveVerifiedProfilePhotoReference(db, userId);
    return false;
  }

  await db.execute(
    `
      INSERT INTO user_media_profile (
        userId,
        mediaCatId,
        mediaTypeId,
        slotNo,
        fileSuffix,
        status,
        verifiedBy
      ) VALUES (?, ?, ?, ?, ?, 'V', ?)
    `,
    [
      userId,
      SEEDED_PROFILE_PHOTO_MEDIA_CAT_ID,
      SEEDED_PROFILE_PHOTO_MEDIA_TYPE_ID,
      1,
      SEEDED_PROFILE_PHOTO_FILE_SUFFIX,
      SEEDED_PROFILE_PHOTO_VERIFIED_BY_USER_ID
    ]
  );

  await setActiveVerifiedProfilePhotoReference(db, userId);
  await db.execute(
    `
      UPDATE user_verifications
      SET profilePhoto = false,
          outstanding = CASE
            WHEN profileVideo OR photo_vs_photo_id OR photo OR photoId OR addressId OR dbs OR reference OR groupName OR addSubject OR profileTitle OR about OR qualCert
            THEN true
            ELSE false
          END
      WHERE userId = ?
    `,
    [userId]
  );

  return true;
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
  const tutorLanguageCatalog = await resolveTutorLanguageCatalog(db);
  const tutorRefs: SeededUserRef[] = [];
  const parentRefs: SeededUserRef[] = [];

  const cohortStats = createCohortStats();
  const townStats = createTownStats();
  let totalCreated = 0;
  let totalSkipped = 0;
  let tutorLanguageProfileCount = 0;
  let tutorLanguageRowCount = 0;
  let seededProfilePhotoCount = 0;

  for (const cohort of COHORTS) {
    for (let index = 1; index <= USERS_PER_COHORT; index += 1) {
      const assignment = townAssignments[index - 1];
      const record = buildSyntheticUserRecord(cohort, index, assignment);
      const authResult = await ensureAuthUser(db, seedAuth, record);

      await applySignupUpsert(db, authResult.userId, countryId, record);
      await applyProfileDetails(db, authResult.userId, record);
      if (await applySeedProfilePhoto(db, authResult.userId, record)) {
        seededProfilePhotoCount += 1;
      }
      await applySeedAccountVerificationStatus(db, authResult.userId);
      if (cohort.accountType === "T") {
        await replaceTutorSubjects(db, authResult.userId, record, tutorSubjectCatalog);
        const languageRows = await replaceTutorLanguages(
          db,
          authResult.userId,
          record,
          tutorLanguageCatalog
        );
        await applyTutorAboutContent(db, authResult.userId, record);
        if (languageRows > 0) {
          tutorLanguageProfileCount += 1;
          tutorLanguageRowCount += languageRows;
        }
        tutorRefs.push({ userId: authResult.userId, record });
      } else if (cohort.accountType === "P") {
        parentRefs.push({ userId: authResult.userId, record });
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

  const tutorFinanceStats = await seedSyntheticTutorFinanceActivity(db, tutorRefs, parentRefs);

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
  logInfo(
    `seedTestUsers: seeded ${tutorLanguageRowCount} tutor language rows across ${tutorLanguageProfileCount} tutors.`
  );
  logInfo(
    `seedTestUsers: seeded ${seededProfilePhotoCount} verified profile photos across test users.`
  );
  logInfo(
    `seedTestUsers: seeded tutor finance activity for ${tutorFinanceStats.tutorCount} tutors from ${SEEDED_FINANCE_START_DATE} to ${SEEDED_FINANCE_END_DATE} (${tutorFinanceStats.paymentCount} payments, ${tutorFinanceStats.expenseCount} expenses).`
  );
  logInfo("seedTestUsers: complete");
}
