import "server-only";

import type { PoolConnection } from "mysql2/promise";

import { execute, getPool, query, type DbRow, type QueryParam } from "@acme/db";

import { getAuthEnv } from "@/lib/auth-env";
import { sendMailMessageForUser } from "@/lib/mail/service";
import { formatUtcInTimeZone, normalizeTimeZone } from "@/lib/member/availability-time";
import { appEnv } from "@/src/config/env";
import {
  createStripeCheckoutSession,
  createStripeConnectAccount,
  createStripeConnectAccountLink,
  fetchStripeCheckoutSession,
  fetchStripeConnectAccount,
  getStripeConfigurationSummary,
  isStripeConfigured
} from "@/lib/business/stripe";
import {
  getSubjectLevelOptionsForSubject,
  getUserSubjectsForMember
} from "@/lib/member/subject-data";
import type { UserSubject } from "@/lib/member/subject-shared";
import {
  formatPounds,
  fromStripeFeeScopeCode,
  fromTutorFinanceExpenseCategoryCode,
  fromTutorPaymentDeliveryModeCode,
  fromTutorPaymentProductTypeCode,
  getBusinessEnvironmentLabel,
  getStripeFeeScopeLabel,
  getTutorFinanceExpenseCategoryLabel,
  getTutorPaymentDeliveryModeLabel,
  getTutorPaymentProductTypeLabel,
  isLessonPaymentProductType,
  isSandboxEnvironment,
  toStripeFeeScopeCode,
  toTutorFinanceExpenseCategoryCode,
  toTutorPaymentDeliveryModeCode,
  toTutorPaymentProductTypeCode,
  type BusinessAppEnvironment,
  type StripeFeeScope,
  type TutorFinanceExpenseCategory,
  type TutorPaymentDeliveryMode,
  type TutorPaymentProductType
} from "@/lib/business/shared";

type FeeSettingRow = DbRow & {
  feeScope?: unknown;
  fixedFeeAmount?: unknown;
  minimumPaymentAmount?: unknown;
};

type UserIdentityRow = DbRow & {
  userId?: unknown;
  email?: unknown;
  accountType?: unknown;
  name?: unknown;
  preferredName?: unknown;
  firstname?: unknown;
  lastname?: unknown;
};

type PaymentProviderRow = DbRow & {
  paymentProviderId?: unknown;
  tutorUserId?: unknown;
  appEnvironment?: unknown;
  stripeAccountId?: unknown;
  detailsSubmitted?: unknown;
  chargesEnabled?: unknown;
  payoutsEnabled?: unknown;
  isSandbox?: unknown;
  onboardingCompletedAt?: unknown;
  lastStripeSyncAt?: unknown;
};

type PaymentProductRow = DbRow & {
  paymentProductId?: unknown;
  tutorUserId?: unknown;
  productType?: unknown;
  title?: unknown;
  description?: unknown;
  subjectId?: unknown;
  subjectLabel?: unknown;
  levelLabel?: unknown;
  levelIdsCsv?: unknown;
  deliveryMode?: unknown;
  priceAmount?: unknown;
  lessonCreditCount?: unknown;
  discountPercent?: unknown;
  isActive?: unknown;
  sortOrder?: unknown;
};

type RelatedTutorRow = DbRow & {
  tutorUserId?: unknown;
  tutorName?: unknown;
  tutorPreferredName?: unknown;
  tutorFirstname?: unknown;
  tutorLastname?: unknown;
};

type CustomerTutorAccessRow = DbRow & {
  tutorUserId?: unknown;
  subjectId?: unknown;
};

type PaymentOrderRow = DbRow & {
  paymentOrderId?: unknown;
  tutorUserId?: unknown;
  purchaserUserId?: unknown;
  paymentProductId?: unknown;
  stripeCheckoutSessionId?: unknown;
  stripePaymentIntentId?: unknown;
  paymentStatus?: unknown;
  productType?: unknown;
  productTitle?: unknown;
  productDescription?: unknown;
  subjectLabel?: unknown;
  levelLabel?: unknown;
  deliveryMode?: unknown;
  grossAmount?: unknown;
  platformFeeAmount?: unknown;
  netAmount?: unknown;
  lessonCreditCount?: unknown;
  paidAt?: unknown;
  miscellaneousReceivedAt?: unknown;
  miscellaneousReceivedByUserId?: unknown;
  purchaserName?: unknown;
  purchaserPreferredName?: unknown;
  purchaserFirstname?: unknown;
  purchaserLastname?: unknown;
  usedLessonCredits?: unknown;
};

type CustomerPurchasedProductStatusRow = DbRow & {
  paymentProductId?: unknown;
  latestPaidAt?: unknown;
  latestReceivedAt?: unknown;
};

type FinanceExpenseRow = DbRow & {
  financeExpenseId?: unknown;
  expenseCategory?: unknown;
  title?: unknown;
  description?: unknown;
  amount?: unknown;
  expenseDate?: unknown;
  stockQuantity?: unknown;
  remainingStockQuantity?: unknown;
  receiptFileName?: unknown;
};

type UnpaidLessonRow = DbRow & {
  lessonBookingId?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  studentUserId?: unknown;
  bookingName?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
  timeZone?: unknown;
  requesterName?: unknown;
  requesterPreferredName?: unknown;
  requesterFirstname?: unknown;
  requesterLastname?: unknown;
  studentName?: unknown;
  studentPreferredName?: unknown;
  studentFirstname?: unknown;
  studentLastname?: unknown;
};

type CompatibleCreditRow = DbRow & {
  paymentOrderId?: unknown;
  remainingCredits?: unknown;
};

type StockExpenseRow = DbRow & {
  financeExpenseId?: unknown;
  title?: unknown;
  remainingStockQuantity?: unknown;
};

type SubjectLabelRow = DbRow & {
  subject?: unknown;
};

function toNullableText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
}

function toInteger(value: unknown): number {
  return Math.trunc(toNumber(value));
}

function toPositiveInteger(value: unknown): number | null {
  const parsed = toInteger(value);
  return parsed > 0 ? parsed : null;
}

function toBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

function normalizeMoneyString(value: string): number {
  return Math.round(Number.parseFloat(value.trim()) * 100) / 100;
}

function formatShortDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function formatDateOnlyLabel(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${value}T00:00:00Z`));
}

function toDateOnlyString(value: unknown): string | null {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }

  const date = toDate(value);
  return date ? date.toISOString().slice(0, 10) : null;
}

function getDisplayNameFromParts(
  preferredName: unknown,
  firstName: unknown,
  lastName: unknown,
  fallbackName: unknown,
  fallbackLabel: string
): string {
  const preferred = toNullableText(preferredName);
  if (preferred) {
    return preferred;
  }

  const fullName = [toNullableText(firstName), toNullableText(lastName)]
    .filter(Boolean)
    .join(" ")
    .trim();
  if (fullName.length > 0) {
    return fullName;
  }

  const fallback = toNullableText(fallbackName);
  return fallback ?? fallbackLabel;
}

function getCurrentEnvironment(): BusinessAppEnvironment {
  return appEnv;
}

function getStripeModeLabel(value: "test" | "live" | null): string {
  switch (value) {
    case "live":
      return "Live mode";
    case "test":
      return "Test mode";
    default:
      return "Not configured";
  }
}

function buildInClause(values: number[]): { sql: string; params: QueryParam[] } {
  return {
    sql: values.map(() => "?").join(", "),
    params: values
  };
}

function parseCsvIntegerList(value: unknown): number[] {
  if (typeof value !== "string" || value.trim().length === 0) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .split(",")
        .map((entry) => Number.parseInt(entry.trim(), 10))
        .filter((entry) => Number.isInteger(entry) && entry > 0)
    )
  ).sort((left, right) => left - right);
}

function toSortedUniqueLabels(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value && value.length > 0))
    )
  ).sort((left, right) => left.localeCompare(right));
}

function formatSummaryList(values: string[], maxVisible = 3): string | null {
  if (values.length === 0) {
    return null;
  }

  if (values.length === 1) {
    return values[0] ?? null;
  }

  if (values.length === 2) {
    return `${values[0]} and ${values[1]}`;
  }

  if (values.length <= maxVisible) {
    return `${values.slice(0, -1).join(", ")} and ${values[values.length - 1]}`;
  }

  const visible = values.slice(0, maxVisible).join(", ");
  return `${visible} +${values.length - maxVisible} more`;
}

function getStoredPaymentProductKey(paymentProductId: number): string {
  return `stored:${paymentProductId}`;
}

function getGeneratedPaymentProductKey(input: {
  tutorUserId: number;
  deliveryMode: TutorPaymentDeliveryMode;
  priceAmount: number;
}): string {
  return `generated:${input.tutorUserId}:${input.deliveryMode}:${Math.round(input.priceAmount * 100)}`;
}

function getPaymentKind(productType: TutorPaymentProductType): "lesson" | "miscellaneous" {
  return isLessonPaymentProductType(productType) ? "lesson" : "miscellaneous";
}

export type PaymentCard = {
  productKey: string;
  paymentProductId: number | null;
  tutorUserId: number;
  source: "generated" | "stored";
  kind: "lesson" | "miscellaneous";
  productType: TutorPaymentProductType;
  productTypeLabel: string;
  title: string;
  description: string | null;
  subjectId: number | null;
  subjectLabel: string | null;
  subjectSummaryLabel: string | null;
  levelIds: number[];
  levelLabel: string | null;
  deliveryMode: TutorPaymentDeliveryMode | null;
  deliveryModeLabel: string;
  priceAmount: number;
  priceLabel: string;
  lessonCreditCount: number;
  isActive: boolean;
  autoCreated: boolean;
  canEdit: boolean;
  canToggleVisibility: boolean;
};

export type CustomerPaymentCard = PaymentCard & {
  canPayNow: boolean;
  payDisabledReason: string | null;
  purchaseStatus: "available" | "purchased" | "received";
  purchaseStatusLabel: string | null;
};

function mapPaymentProductRow(row: PaymentProductRow): PaymentCard {
  const productType = fromTutorPaymentProductTypeCode(row.productType);
  const deliveryMode = fromTutorPaymentDeliveryModeCode(row.deliveryMode);
  const priceAmount = toNumber(row.priceAmount);
  const lessonCreditCount = toInteger(row.lessonCreditCount);
  const paymentProductId = toInteger(row.paymentProductId);
  const subjectId = toPositiveInteger(row.subjectId);

  return {
    productKey: getStoredPaymentProductKey(paymentProductId),
    paymentProductId,
    tutorUserId: toInteger(row.tutorUserId),
    source: "stored",
    kind: getPaymentKind(productType),
    productType,
    productTypeLabel: getTutorPaymentProductTypeLabel(productType),
    title: toNullableText(row.title) ?? "Untitled payment",
    description: toNullableText(row.description),
    subjectId,
    subjectLabel: toNullableText(row.subjectLabel),
    subjectSummaryLabel: toNullableText(row.subjectLabel),
    levelIds: parseCsvIntegerList(row.levelIdsCsv),
    levelLabel: toNullableText(row.levelLabel),
    deliveryMode,
    deliveryModeLabel: getTutorPaymentDeliveryModeLabel(deliveryMode),
    priceAmount,
    priceLabel: formatPounds(priceAmount),
    lessonCreditCount,
    isActive: toBoolean(row.isActive),
    autoCreated: false,
    canEdit: true,
    canToggleVisibility: true
  };
}

export type AdminStripeFeesPageData = {
  items: Array<{
    scope: StripeFeeScope;
    label: string;
    fixedFeeAmount: number;
    fixedFeeAmountLabel: string;
    minimumPaymentAmount: number;
    minimumPaymentAmountLabel: string;
  }>;
};

export type TutorPaymentProviderPageData = {
  currentEnvironment: BusinessAppEnvironment;
  currentEnvironmentLabel: string;
  stripeModeLabel: string;
  modeSummaryLabel: string;
  configurationIssueMessage: string | null;
  configurationIssueTone: "default" | "destructive" | null;
  setupEnabled: boolean;
  accountId: string | null;
  detailsSubmitted: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  onboardingComplete: boolean;
  lastSyncedLabel: string | null;
  statusLabel: string;
};

export type TutorPaymentsPageData = {
  providerReady: boolean;
  providerStatusLabel: string;
  relatedCustomerCount: number;
  generatedCards: PaymentCard[];
  customCards: PaymentCard[];
};

export type CustomerPaymentsPageData = {
  relatedTutorCount: number;
  tutors: Array<{
    tutorUserId: number;
    tutorName: string;
    providerReady: boolean;
    providerStatusLabel: string;
    cards: CustomerPaymentCard[];
  }>;
};

export type TutorFinancesPageData = {
  fromDate: string;
  toDate: string;
  summary: {
    grossPayments: number;
    grossPaymentsLabel: string;
    platformFees: number;
    platformFeesLabel: string;
    netPayments: number;
    netPaymentsLabel: string;
    expenses: number;
    expensesLabel: string;
    remainingLessonCredits: number;
    unpaidLessons: number;
  };
  payments: Array<{
    paymentOrderId: number;
    purchaserUserId: number;
    purchaserLabel: string;
    productTitle: string;
    productType: TutorPaymentProductType;
    productTypeLabel: string;
    paymentKind: "lesson" | "miscellaneous";
    grossAmountLabel: string;
    platformFeeAmountLabel: string;
    netAmountLabel: string;
    paidAtLabel: string;
    lessonCreditCount: number;
    remainingLessonCredits: number;
    isMiscellaneousReceived: boolean;
    miscellaneousReceivedAtLabel: string | null;
  }>;
  expenses: Array<{
    financeExpenseId: number;
    title: string;
    categoryLabel: string;
    amountLabel: string;
    expenseDateLabel: string;
    description: string | null;
    receiptFileName: string | null;
    stockQuantity: number;
    remainingStockQuantity: number;
  }>;
  unpaidLessons: Array<{
    lessonBookingId: number;
    lessonLabel: string;
    studentLabel: string;
    compatibleCredits: number;
    canApplyCredit: boolean;
  }>;
  stockItems: Array<{
    financeExpenseId: number;
    title: string;
    remainingStockQuantity: number;
  }>;
};

export type TutorBankStatementPageData = {
  fromDate: string;
  toDate: string;
  summary: {
    totalIn: number;
    totalInLabel: string;
    totalOut: number;
    totalOutLabel: string;
    netMovement: number;
    netMovementLabel: string;
  };
  transactions: Array<{
    transactionId: string;
    postedOn: string;
    postedOnLabel: string;
    direction: "in" | "out";
    directionLabel: string;
    title: string;
    subtitle: string;
    amount: number;
    amountLabel: string;
    moneyInLabel: string | null;
    moneyOutLabel: string | null;
  }>;
};

function getDeliverySortOrder(value: TutorPaymentDeliveryMode | null): number {
  switch (value) {
    case "either":
      return 0;
    case "online":
      return 1;
    case "inPerson":
      return 2;
    default:
      return 3;
  }
}

function sortPaymentCards(cards: PaymentCard[]): PaymentCard[] {
  return [...cards].sort((left, right) => {
    if (left.autoCreated !== right.autoCreated) {
      return left.autoCreated ? -1 : 1;
    }

    if (left.kind !== right.kind) {
      return left.kind === "lesson" ? -1 : 1;
    }

    if (left.priceAmount !== right.priceAmount) {
      return left.priceAmount - right.priceAmount;
    }

    const deliverySort = getDeliverySortOrder(left.deliveryMode) - getDeliverySortOrder(right.deliveryMode);
    if (deliverySort !== 0) {
      return deliverySort;
    }

    return left.title.localeCompare(right.title);
  });
}

function buildGeneratedLessonPaymentCards(
  tutorUserId: number,
  subjects: UserSubject[]
): PaymentCard[] {
  type Bucket = {
    deliveryMode: TutorPaymentDeliveryMode;
    priceAmount: number;
    subjectIds: Set<number>;
    subjectLabels: string[];
    levelIds: Set<number>;
    levelLabels: string[];
  };

  const buckets = new Map<string, Bucket>();

  function addToBucket(
    deliveryMode: TutorPaymentDeliveryMode,
    priceAmount: number,
    subject: UserSubject
  ) {
    if (!Number.isFinite(priceAmount) || priceAmount <= 0) {
      return;
    }

    const key = `${deliveryMode}:${Math.round(priceAmount * 100)}`;
    const current =
      buckets.get(key) ??
      ({
        deliveryMode,
        priceAmount,
        subjectIds: new Set<number>(),
        subjectLabels: [],
        levelIds: new Set<number>(),
        levelLabels: []
      } satisfies Bucket);

    current.subjectIds.add(subject.subjectId);
    current.subjectLabels.push(subject.subject);
    current.levelIds.add(subject.subLevelId);
    current.levelLabels.push(subject.levelItem);
    buckets.set(key, current);
  }

  for (const subject of subjects) {
    const inPerson = subject.inPerson ?? 0;
    const online = subject.online ?? 0;

    if (inPerson > 0 && online > 0 && inPerson === online) {
      addToBucket("either", inPerson, subject);
      continue;
    }

    if (inPerson > 0) {
      addToBucket("inPerson", inPerson, subject);
    }

    if (online > 0) {
      addToBucket("online", online, subject);
    }
  }

  return sortPaymentCards(
    Array.from(buckets.values()).map((bucket) => {
      const subjectLabels = toSortedUniqueLabels(bucket.subjectLabels);
      const levelLabels = toSortedUniqueLabels(bucket.levelLabels);
      const subjectSummaryLabel = formatSummaryList(subjectLabels, 4);
      const levelLabel = formatSummaryList(levelLabels, 4);
      const deliveryModeLabel = getTutorPaymentDeliveryModeLabel(bucket.deliveryMode);
      const deliverySentence =
        bucket.deliveryMode === "either"
          ? "Available for online or in-person lessons."
          : `Available for ${deliveryModeLabel.toLowerCase()} lessons.`;

      return {
        productKey: getGeneratedPaymentProductKey({
          tutorUserId,
          deliveryMode: bucket.deliveryMode,
          priceAmount: bucket.priceAmount
        }),
        paymentProductId: null,
        tutorUserId,
        source: "generated",
        kind: "lesson",
        productType: "singleLesson",
        productTypeLabel: "Single lesson",
        title: "A Single Lesson",
        description: `${subjectSummaryLabel ? `Use this for ${subjectSummaryLabel} lessons` : "Use this for a lesson"}${levelLabel ? ` across ${levelLabel}` : ""}. ${deliverySentence}`,
        subjectId: bucket.subjectIds.size === 1 ? Array.from(bucket.subjectIds)[0] ?? null : null,
        subjectLabel: bucket.subjectIds.size === 1 ? subjectSummaryLabel : null,
        subjectSummaryLabel,
        levelIds: Array.from(bucket.levelIds).sort((left, right) => left - right),
        levelLabel,
        deliveryMode: bucket.deliveryMode,
        deliveryModeLabel,
        priceAmount: bucket.priceAmount,
        priceLabel: formatPounds(bucket.priceAmount),
        lessonCreditCount: 1,
        isActive: true,
        autoCreated: true,
        canEdit: false,
        canToggleVisibility: false
      } satisfies PaymentCard;
    })
  );
}

function filterUserSubjectsByAllowedIds(subjects: UserSubject[], allowedSubjectIds: Set<number>): UserSubject[] {
  if (allowedSubjectIds.size === 0) {
    return subjects;
  }

  return subjects.filter((subject) => allowedSubjectIds.has(subject.subjectId));
}

async function loadUserIdentity(userId: number): Promise<{
  userId: number;
  email: string | null;
  accountType: string | null;
  displayName: string;
}> {
  const rows = await query<UserIdentityRow>(
    `
      SELECT
        u.userId,
        u.email,
        u.accountType,
        u.name,
        d.preferredName,
        d.firstname,
        d.lastname
      FROM user u
      LEFT JOIN user_details d ON d.userId = u.userId
      WHERE u.userId = ?
      LIMIT 1
    `,
    [userId]
  );

  const row = rows[0];
  if (!row) {
    throw new Error("User not found.");
  }

  return {
    userId,
    email: toNullableText(row.email),
    accountType: toNullableText(row.accountType),
    displayName: getDisplayNameFromParts(
      row.preferredName,
      row.firstname,
      row.lastname,
      row.name,
      `User ${userId}`
    )
  };
}

async function loadSubjectLabelById(subjectId: number): Promise<string | null> {
  const rows = await query<SubjectLabelRow>(
    `
      SELECT subject
      FROM sub_subject
      WHERE subjectId = ?
      LIMIT 1
    `,
    [subjectId]
  );

  return toNullableText(rows[0]?.subject);
}

async function resolvePaymentProductSubjectSelection(input: {
  subjectId: number | null;
  levelIds: number[];
}): Promise<{
  subjectId: number | null;
  subjectLabel: string | null;
  levelIds: number[];
  levelIdsCsv: string | null;
  levelLabel: string | null;
}> {
  if (!input.subjectId) {
    return {
      subjectId: null,
      subjectLabel: null,
      levelIds: [],
      levelIdsCsv: null,
      levelLabel: null
    };
  }

  const subjectLabel = await loadSubjectLabelById(input.subjectId);
  if (!subjectLabel) {
    throw new Error("Select a valid subject.");
  }

  const selectedIds = Array.from(new Set(input.levelIds.filter((value) => Number.isInteger(value) && value > 0))).sort(
    (left, right) => left - right
  );

  if (selectedIds.length === 0) {
    return {
      subjectId: input.subjectId,
      subjectLabel,
      levelIds: [],
      levelIdsCsv: null,
      levelLabel: null
    };
  }

  const levelOptions = await getSubjectLevelOptionsForSubject(input.subjectId);
  const levelLabelMap = new Map(levelOptions.map((option) => [option.subLevelId, option.levelItem]));
  const validLevelIds = selectedIds.filter((levelId) => levelLabelMap.has(levelId));

  return {
    subjectId: input.subjectId,
    subjectLabel,
    levelIds: validLevelIds,
    levelIdsCsv: validLevelIds.length > 0 ? validLevelIds.join(",") : null,
    levelLabel: formatSummaryList(
      validLevelIds
        .map((levelId) => levelLabelMap.get(levelId) ?? null)
        .filter((value): value is string => value !== null),
      4
    )
  };
}

async function loadStripeFeeSettingsMap(): Promise<
  Record<StripeFeeScope, { fixedFeeAmount: number; minimumPaymentAmount: number }>
> {
  const rows = await query<FeeSettingRow>(
    `
      SELECT feeScope, fixedFeeAmount, minimumPaymentAmount
      FROM company_stripe_fee_setting
    `
  );

  const map: Record<StripeFeeScope, { fixedFeeAmount: number; minimumPaymentAmount: number }> = {
    lesson: { fixedFeeAmount: 0, minimumPaymentAmount: 0 },
    miscellaneous: { fixedFeeAmount: 0, minimumPaymentAmount: 0 }
  };

  for (const row of rows) {
    const scope = fromStripeFeeScopeCode(row.feeScope);
    map[scope] = {
      fixedFeeAmount: toNumber(row.fixedFeeAmount),
      minimumPaymentAmount: toNumber(row.minimumPaymentAmount)
    };
  }

  return map;
}

function calculatePlatformFeeAmount(
  scope: StripeFeeScope,
  grossAmount: number,
  feeSettings: Record<StripeFeeScope, { fixedFeeAmount: number; minimumPaymentAmount: number }>
): number {
  const feeSetting = feeSettings[scope];
  if (grossAmount < feeSetting.minimumPaymentAmount) {
    return 0;
  }

  return Math.round(feeSetting.fixedFeeAmount * 100) / 100;
}

async function loadPaymentProviderRowForEnvironment(
  tutorUserId: number,
  environmentValue: BusinessAppEnvironment
): Promise<PaymentProviderRow | null> {
  const rows = await query<PaymentProviderRow>(
    `
      SELECT
        paymentProviderId,
        tutorUserId,
        appEnvironment,
        stripeAccountId,
        detailsSubmitted,
        chargesEnabled,
        payoutsEnabled,
        isSandbox,
        onboardingCompletedAt,
        lastStripeSyncAt
      FROM user_tutor_payment_provider
      WHERE tutorUserId = ?
        AND providerCode = 'stripe'
        AND appEnvironment = ?
      LIMIT 1
    `,
    [tutorUserId, environmentValue]
  );

  return rows[0] ?? null;
}

function isPaymentProviderReady(row: PaymentProviderRow | null): boolean {
  return (
    isStripeConfigured() &&
    Boolean(toNullableText(row?.stripeAccountId)) &&
    toBoolean(row?.chargesEnabled) &&
    toBoolean(row?.payoutsEnabled)
  );
}

async function upsertPaymentProviderRow(params: {
  tutorUserId: number;
  environmentValue: BusinessAppEnvironment;
  stripeAccountId: string;
  detailsSubmitted: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
}): Promise<void> {
  await execute(
    `
      INSERT INTO user_tutor_payment_provider (
        tutorUserId,
        providerCode,
        appEnvironment,
        stripeAccountId,
        detailsSubmitted,
        chargesEnabled,
        payoutsEnabled,
        isSandbox,
        onboardingCompletedAt,
        lastStripeSyncAt
      )
      VALUES (?, 'stripe', ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        stripeAccountId = VALUES(stripeAccountId),
        detailsSubmitted = VALUES(detailsSubmitted),
        chargesEnabled = VALUES(chargesEnabled),
        payoutsEnabled = VALUES(payoutsEnabled),
        isSandbox = VALUES(isSandbox),
        onboardingCompletedAt = VALUES(onboardingCompletedAt),
        lastStripeSyncAt = VALUES(lastStripeSyncAt)
    `,
    [
      params.tutorUserId,
      params.environmentValue,
      params.stripeAccountId,
      params.detailsSubmitted,
      params.chargesEnabled,
      params.payoutsEnabled,
      isSandboxEnvironment(params.environmentValue),
      params.detailsSubmitted ? new Date() : null
    ]
  );
}

async function loadTutorProducts(tutorUserId: number): Promise<PaymentProductRow[]> {
  return query<PaymentProductRow>(
    `
      SELECT
        paymentProductId,
        tutorUserId,
        productType,
        title,
        description,
        subjectId,
        subjectLabel,
        levelLabel,
        levelIdsCsv,
        deliveryMode,
        priceAmount,
        lessonCreditCount,
        discountPercent,
        isActive,
        sortOrder
      FROM user_tutor_payment_product
      WHERE tutorUserId = ?
      ORDER BY isActive DESC, sortOrder ASC, paymentProductId ASC
    `,
    [tutorUserId]
  );
}

async function loadCustomerCountsForTutor(tutorUserId: number): Promise<number> {
  const rows = await query<DbRow & { totalCustomers?: unknown }>(
    `
      SELECT COUNT(*) AS totalCustomers
      FROM (
        SELECT requesterUserId AS participantUserId
        FROM user_block_booking_request
        WHERE tutorUserId = ?
          AND bookingStatus = 'A'

        UNION

        SELECT studentUserId AS participantUserId
        FROM user_block_booking_request
        WHERE tutorUserId = ?
          AND bookingStatus = 'A'
          AND studentUserId IS NOT NULL
      ) participants
    `,
    [tutorUserId, tutorUserId]
  );

  return toInteger(rows[0]?.totalCustomers);
}

export async function getAdminStripeFeesPageData(): Promise<AdminStripeFeesPageData> {
  const map = await loadStripeFeeSettingsMap();
  const scopes: StripeFeeScope[] = ["lesson", "miscellaneous"];

  return {
    items: scopes.map((scope) => ({
      scope,
      label: getStripeFeeScopeLabel(scope),
      fixedFeeAmount: map[scope].fixedFeeAmount,
      fixedFeeAmountLabel: formatPounds(map[scope].fixedFeeAmount),
      minimumPaymentAmount: map[scope].minimumPaymentAmount,
      minimumPaymentAmountLabel: formatPounds(map[scope].minimumPaymentAmount)
    }))
  };
}

export async function saveAdminStripeFees(input: {
  adminUserId: number;
  lessonFixedFeeAmount: string;
  lessonMinimumPaymentAmount: string;
  miscellaneousFixedFeeAmount: string;
  miscellaneousMinimumPaymentAmount: string;
}): Promise<void> {
  const items = [
    {
      scope: "lesson" as const,
      fixedFeeAmount: normalizeMoneyString(input.lessonFixedFeeAmount),
      minimumPaymentAmount: normalizeMoneyString(input.lessonMinimumPaymentAmount)
    },
    {
      scope: "miscellaneous" as const,
      fixedFeeAmount: normalizeMoneyString(input.miscellaneousFixedFeeAmount),
      minimumPaymentAmount: normalizeMoneyString(input.miscellaneousMinimumPaymentAmount)
    }
  ];

  for (const item of items) {
    await execute(
      `
        INSERT INTO company_stripe_fee_setting (
          feeScope,
          fixedFeeAmount,
          minimumPaymentAmount,
          updatedByUserId
        )
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          fixedFeeAmount = VALUES(fixedFeeAmount),
          minimumPaymentAmount = VALUES(minimumPaymentAmount),
          updatedByUserId = VALUES(updatedByUserId)
      `,
      [
        toStripeFeeScopeCode(item.scope),
        item.fixedFeeAmount,
        item.minimumPaymentAmount,
        input.adminUserId
      ]
    );
  }
}

export async function getTutorPaymentProviderPageData(
  tutorUserId: number
): Promise<TutorPaymentProviderPageData> {
  const currentEnvironment = getCurrentEnvironment();
  const currentEnvironmentLabel = getBusinessEnvironmentLabel(currentEnvironment);
  const [row] = await Promise.all([
    loadPaymentProviderRowForEnvironment(tutorUserId, currentEnvironment)
  ]);
  const stripeConfiguration = getStripeConfigurationSummary();
  const detailsSubmitted = toBoolean(row?.detailsSubmitted);
  const chargesEnabled = toBoolean(row?.chargesEnabled);
  const payoutsEnabled = toBoolean(row?.payoutsEnabled);
  const onboardingComplete = detailsSubmitted && chargesEnabled && payoutsEnabled;
  const lastSyncedAt = toDate(row?.lastStripeSyncAt);
  const accountId = toNullableText(row?.stripeAccountId);

  return {
    currentEnvironment,
    currentEnvironmentLabel,
    stripeModeLabel: getStripeModeLabel(stripeConfiguration.effectiveMode),
    modeSummaryLabel: stripeConfiguration.effectiveMode
      ? `This Tutor Seekers site is currently connected to Stripe ${getStripeModeLabel(
          stripeConfiguration.effectiveMode
        ).toLowerCase()}.`
      : "This Tutor Seekers site is not connected to Stripe yet.",
    configurationIssueMessage: stripeConfiguration.issueMessage,
    configurationIssueTone: stripeConfiguration.issueTone,
    setupEnabled: stripeConfiguration.onboardingAvailable,
    accountId,
    detailsSubmitted,
    chargesEnabled,
    payoutsEnabled,
    onboardingComplete,
    lastSyncedLabel: lastSyncedAt ? formatShortDate(lastSyncedAt) : null,
    statusLabel: onboardingComplete
      ? "Your Stripe account is ready to receive online payments from parents and students."
      : accountId
        ? "Your Stripe account exists, but Stripe still needs a few more details before you can take payments."
        : stripeConfiguration.onboardingAvailable
          ? "Start Stripe onboarding for the account that should receive your tutor payments."
          : "Stripe setup is not available on this site until the Stripe keys are configured correctly."
  };
}

export async function refreshTutorStripeProviderStatus(input: {
  tutorUserId: number;
}): Promise<void> {
  const currentEnvironment = getCurrentEnvironment();
  const row = await loadPaymentProviderRowForEnvironment(input.tutorUserId, currentEnvironment);
  const stripeAccountId = toNullableText(row?.stripeAccountId);
  if (!stripeAccountId) {
    return;
  }

  const status = await fetchStripeConnectAccount({ accountId: stripeAccountId });
  await upsertPaymentProviderRow({
    tutorUserId: input.tutorUserId,
    environmentValue: currentEnvironment,
    stripeAccountId,
    detailsSubmitted: status.detailsSubmitted,
    chargesEnabled: status.chargesEnabled,
    payoutsEnabled: status.payoutsEnabled
  });
}

export async function createTutorStripeConnectOnboardingUrl(input: {
  tutorUserId: number;
}): Promise<string> {
  const currentEnvironment = getCurrentEnvironment();
  const userIdentity = await loadUserIdentity(input.tutorUserId);
  const existingRow = await loadPaymentProviderRowForEnvironment(input.tutorUserId, currentEnvironment);
  let stripeAccountId = toNullableText(existingRow?.stripeAccountId);

  if (!stripeAccountId) {
    const createdAccount = await createStripeConnectAccount({
      email: userIdentity.email,
      tutorUserId: input.tutorUserId
    });
    stripeAccountId = createdAccount.accountId;
    await upsertPaymentProviderRow({
      tutorUserId: input.tutorUserId,
      environmentValue: currentEnvironment,
      stripeAccountId,
      detailsSubmitted: false,
      chargesEnabled: false,
      payoutsEnabled: false
    });
  }

  const baseUrl = getAuthEnv().baseURL.replace(/\/$/, "");
  const accountLink = await createStripeConnectAccountLink({
    accountId: stripeAccountId,
    returnUrl: `${baseUrl}/member/payment-provider?refresh=1`,
    refreshUrl: `${baseUrl}/member/payment-provider?refresh=1`
  });

  return accountLink.url;
}

export async function isTutorPaymentsEnabledForCurrentEnvironment(
  tutorUserId: number
): Promise<boolean> {
  const row = await loadPaymentProviderRowForEnvironment(tutorUserId, getCurrentEnvironment());
  return isPaymentProviderReady(row);
}

export async function getTutorPaymentsPageData(tutorUserId: number): Promise<TutorPaymentsPageData> {
  const [providerRow, customerCount, products, userSubjects] = await Promise.all([
    loadPaymentProviderRowForEnvironment(tutorUserId, getCurrentEnvironment()),
    loadCustomerCountsForTutor(tutorUserId),
    loadTutorProducts(tutorUserId),
    getUserSubjectsForMember(tutorUserId)
  ]);

  const providerReady = isPaymentProviderReady(providerRow);
  const customCards = sortPaymentCards(products.map(mapPaymentProductRow));
  const generatedCards = buildGeneratedLessonPaymentCards(tutorUserId, userSubjects);

  return {
    providerReady,
    providerStatusLabel: providerReady
      ? "Stripe is connected for this environment."
      : isStripeConfigured()
        ? "Complete Stripe Connect before parents and students can pay online."
        : "Stripe keys are not configured in this environment yet.",
    relatedCustomerCount: customerCount,
    generatedCards,
    customCards
  };
}

export async function saveTutorPaymentProduct(input: {
  tutorUserId: number;
  paymentProductId?: number;
  paymentType: "lesson" | "miscellaneous";
  title: string;
  description: string;
  subjectId: number | null;
  levelIds: number[];
  deliveryMode: TutorPaymentDeliveryMode | null;
  priceAmount: string;
  lessonCreditCount: number;
  isActive: boolean;
}): Promise<void> {
  const priceAmount = normalizeMoneyString(input.priceAmount);
  const productType: TutorPaymentProductType =
    input.paymentType === "miscellaneous"
      ? "miscellaneous"
      : input.lessonCreditCount > 1
        ? "lessonBundle"
        : "singleLesson";
  const subjectSelection = await resolvePaymentProductSubjectSelection({
    subjectId: input.subjectId,
    levelIds: input.levelIds
  });

  if (input.paymentProductId) {
    const result = await execute(
      `
        UPDATE user_tutor_payment_product
        SET
          productType = ?,
          title = ?,
          description = ?,
          subjectId = ?,
          subjectLabel = ?,
          levelLabel = ?,
          levelIdsCsv = ?,
          deliveryMode = ?,
          priceAmount = ?,
          lessonCreditCount = ?,
          discountPercent = NULL,
          isActive = ?
        WHERE paymentProductId = ?
          AND tutorUserId = ?
      `,
      [
        toTutorPaymentProductTypeCode(productType),
        input.title.trim(),
        input.description.trim() || null,
        subjectSelection.subjectId,
        subjectSelection.subjectLabel,
        subjectSelection.levelLabel,
        subjectSelection.levelIdsCsv,
        toTutorPaymentDeliveryModeCode(input.deliveryMode),
        priceAmount,
        input.lessonCreditCount,
        input.isActive,
        input.paymentProductId,
        input.tutorUserId
      ]
    );

    if (result.affectedRows === 0) {
      throw new Error("That payment option could not be found.");
    }

    return;
  }

  const sortOrderRows = await query<DbRow & { nextSortOrder?: unknown }>(
    `
      SELECT COALESCE(MAX(sortOrder), 0) + 1 AS nextSortOrder
      FROM user_tutor_payment_product
      WHERE tutorUserId = ?
    `,
    [input.tutorUserId]
  );

  await execute(
    `
      INSERT INTO user_tutor_payment_product (
        tutorUserId,
        productType,
        title,
        description,
        subjectId,
        subjectLabel,
        levelLabel,
        levelIdsCsv,
        deliveryMode,
        priceAmount,
        lessonCreditCount,
        discountPercent,
        isActive,
        sortOrder
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      input.tutorUserId,
      toTutorPaymentProductTypeCode(productType),
      input.title.trim(),
      input.description.trim() || null,
      subjectSelection.subjectId,
      subjectSelection.subjectLabel,
      subjectSelection.levelLabel,
      subjectSelection.levelIdsCsv,
      toTutorPaymentDeliveryModeCode(input.deliveryMode),
      priceAmount,
      input.lessonCreditCount,
      null,
      input.isActive,
      toInteger(sortOrderRows[0]?.nextSortOrder)
    ]
  );
}

export async function setTutorPaymentProductActive(input: {
  tutorUserId: number;
  paymentProductId: number;
  isActive: boolean;
}): Promise<void> {
  const result = await execute(
    `
      UPDATE user_tutor_payment_product
      SET isActive = ?
      WHERE paymentProductId = ?
        AND tutorUserId = ?
    `,
    [input.isActive, input.paymentProductId, input.tutorUserId]
  );

  if (result.affectedRows === 0) {
    throw new Error("That payment option could not be found.");
  }
}

async function loadRelatedTutorRowsForCustomer(customerUserId: number): Promise<RelatedTutorRow[]> {
  return query<RelatedTutorRow>(
    `
      SELECT DISTINCT
        tutor.userId AS tutorUserId,
        tutor.name AS tutorName,
        tutorDetails.preferredName AS tutorPreferredName,
        tutorDetails.firstname AS tutorFirstname,
        tutorDetails.lastname AS tutorLastname
      FROM user_block_booking_request request
      INNER JOIN user tutor ON tutor.userId = request.tutorUserId
      LEFT JOIN user_details tutorDetails ON tutorDetails.userId = tutor.userId
      WHERE request.bookingStatus = 'A'
        AND (request.requesterUserId = ? OR request.studentUserId = ?)
      ORDER BY tutorDetails.preferredName ASC, tutorDetails.firstname ASC, tutorDetails.lastname ASC, tutor.name ASC
    `,
    [customerUserId, customerUserId]
  );
}

async function loadProviderRowsForTutors(
  tutorUserIds: number[],
  environmentValue: BusinessAppEnvironment
): Promise<Map<number, PaymentProviderRow>> {
  if (tutorUserIds.length === 0) {
    return new Map();
  }

  const inClause = buildInClause(tutorUserIds);
  const rows = await query<PaymentProviderRow>(
    `
      SELECT
        paymentProviderId,
        tutorUserId,
        appEnvironment,
        stripeAccountId,
        detailsSubmitted,
        chargesEnabled,
        payoutsEnabled,
        isSandbox,
        onboardingCompletedAt,
        lastStripeSyncAt
      FROM user_tutor_payment_provider
      WHERE providerCode = 'stripe'
        AND appEnvironment = ?
        AND tutorUserId IN (${inClause.sql})
    `,
    [environmentValue, ...inClause.params]
  );

  return new Map(rows.map((row) => [toInteger(row.tutorUserId), row]));
}

async function loadActiveProductsForTutors(tutorUserIds: number[]): Promise<PaymentProductRow[]> {
  if (tutorUserIds.length === 0) {
    return [];
  }

  const inClause = buildInClause(tutorUserIds);
  return query<PaymentProductRow>(
    `
      SELECT
        paymentProductId,
        tutorUserId,
        productType,
        title,
        description,
        subjectId,
        subjectLabel,
        levelLabel,
        levelIdsCsv,
        deliveryMode,
        priceAmount,
        lessonCreditCount,
        discountPercent,
        isActive,
        sortOrder
      FROM user_tutor_payment_product
      WHERE isActive = 1
        AND tutorUserId IN (${inClause.sql})
      ORDER BY sortOrder ASC, paymentProductId ASC
    `,
    inClause.params
  );
}

async function loadCustomerTutorAccessMap(
  customerUserId: number
): Promise<Map<number, { hasRelationship: boolean; subjectIds: Set<number> }>> {
  const rows = await query<CustomerTutorAccessRow>(
    `
      SELECT tutorUserId, subjectId
      FROM user_block_booking_request
      WHERE bookingStatus = 'A'
        AND (requesterUserId = ? OR studentUserId = ?)
    `,
    [customerUserId, customerUserId]
  );

  const map = new Map<number, { hasRelationship: boolean; subjectIds: Set<number> }>();
  for (const row of rows) {
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    if (!tutorUserId) {
      continue;
    }

    const current =
      map.get(tutorUserId) ?? {
        hasRelationship: true,
        subjectIds: new Set<number>()
      };

    const subjectId = toPositiveInteger(row.subjectId);
    if (subjectId) {
      current.subjectIds.add(subjectId);
    }

    map.set(tutorUserId, current);
  }

  return map;
}

async function loadCustomerTutorAccess(
  customerUserId: number,
  tutorUserId: number
): Promise<{ hasRelationship: boolean; subjectIds: Set<number> }> {
  const rows = await query<CustomerTutorAccessRow>(
    `
      SELECT tutorUserId, subjectId
      FROM user_block_booking_request
      WHERE tutorUserId = ?
        AND bookingStatus = 'A'
        AND (requesterUserId = ? OR studentUserId = ?)
    `,
    [tutorUserId, customerUserId, customerUserId]
  );

  const subjectIds = new Set<number>();
  for (const row of rows) {
    const subjectId = toPositiveInteger(row.subjectId);
    if (subjectId) {
      subjectIds.add(subjectId);
    }
  }

  return {
    hasRelationship: rows.length > 0,
    subjectIds
  };
}

function isStoredProductAccessibleForCustomer(
  product: PaymentCard,
  subjectIds: Set<number>
): boolean {
  if (product.kind !== "lesson" || subjectIds.size === 0) {
    return true;
  }

  if (product.subjectId) {
    return subjectIds.has(product.subjectId);
  }

  return true;
}

async function loadPurchasedProductStatusRowsForCustomer(
  customerUserId: number
): Promise<Map<number, CustomerPurchasedProductStatusRow>> {
  const rows = await query<CustomerPurchasedProductStatusRow>(
    `
      SELECT
        paymentProductId,
        MAX(paidAt) AS latestPaidAt,
        MAX(miscellaneousReceivedAt) AS latestReceivedAt
      FROM user_tutor_payment_order
      WHERE purchaserUserId = ?
        AND paymentStatus = 'A'
        AND paymentProductId IS NOT NULL
      GROUP BY paymentProductId
    `,
    [customerUserId]
  );

  return new Map(
    rows
      .map((row) => {
        const paymentProductId = toPositiveInteger(row.paymentProductId);
        return paymentProductId ? ([paymentProductId, row] as const) : null;
      })
      .filter((entry): entry is readonly [number, CustomerPurchasedProductStatusRow] => entry !== null)
  );
}

async function hasCustomerPurchasedProduct(
  customerUserId: number,
  paymentProductId: number
): Promise<boolean> {
  const rows = await query<DbRow & { totalRows?: unknown }>(
    `
      SELECT COUNT(*) AS totalRows
      FROM user_tutor_payment_order
      WHERE purchaserUserId = ?
        AND paymentProductId = ?
        AND paymentStatus = 'A'
      LIMIT 1
    `,
    [customerUserId, paymentProductId]
  );

  return toInteger(rows[0]?.totalRows) > 0;
}

async function loadStoredPaymentProductForCustomer(
  paymentProductId: number,
  purchaserUserId: number
): Promise<{
  product: PaymentCard;
  tutorUserId: number;
}> {
  const rows = await query<PaymentProductRow>(
    `
      SELECT
        product.paymentProductId,
        product.tutorUserId,
        product.productType,
        product.title,
        product.description,
        product.subjectId,
        product.subjectLabel,
        product.levelLabel,
        product.levelIdsCsv,
        product.deliveryMode,
        product.priceAmount,
        product.lessonCreditCount,
        product.discountPercent,
        product.isActive
      FROM user_tutor_payment_product product
      WHERE product.paymentProductId = ?
        AND product.isActive = 1
        AND EXISTS (
          SELECT 1
          FROM user_block_booking_request request
          WHERE request.tutorUserId = product.tutorUserId
            AND request.bookingStatus = 'A'
            AND (request.requesterUserId = ? OR request.studentUserId = ?)
        )
      LIMIT 1
    `,
    [paymentProductId, purchaserUserId, purchaserUserId]
  );

  const row = rows[0];
  if (!row) {
    throw new Error("That payment option is not available to you.");
  }

  const product = mapPaymentProductRow(row);
  const access = await loadCustomerTutorAccess(purchaserUserId, toInteger(row.tutorUserId));
  if (!access.hasRelationship || !isStoredProductAccessibleForCustomer(product, access.subjectIds)) {
    throw new Error("That payment option is not available to you.");
  }

  return {
    product,
    tutorUserId: toInteger(row.tutorUserId)
  };
}

export async function getCustomerPaymentsPageData(
  customerUserId: number
): Promise<CustomerPaymentsPageData> {
  const currentEnvironment = getCurrentEnvironment();
  const relatedTutorRows = await loadRelatedTutorRowsForCustomer(customerUserId);
  const tutorUserIds = relatedTutorRows
    .map((row) => toInteger(row.tutorUserId))
    .filter((value) => value > 0);
  const [providerRows, productRows, accessMap, purchasedStatusRows, tutorSubjectsEntries] = await Promise.all([
    loadProviderRowsForTutors(tutorUserIds, currentEnvironment),
    loadActiveProductsForTutors(tutorUserIds),
    loadCustomerTutorAccessMap(customerUserId),
    loadPurchasedProductStatusRowsForCustomer(customerUserId),
    Promise.all(
      tutorUserIds.map(async (tutorUserId) => [tutorUserId, await getUserSubjectsForMember(tutorUserId)] as const)
    )
  ]);

  const productGroups = new Map<number, PaymentCard[]>();
  for (const row of productRows) {
    const tutorUserId = toInteger(row.tutorUserId);
    const access = accessMap.get(tutorUserId);
    if (!access?.hasRelationship) {
      continue;
    }

    const product = mapPaymentProductRow(row);
    if (!isStoredProductAccessibleForCustomer(product, access.subjectIds)) {
      continue;
    }

    const current = productGroups.get(tutorUserId) ?? [];
    current.push(product);
    productGroups.set(tutorUserId, current);
  }

  const tutorSubjectsMap = new Map(tutorSubjectsEntries);

  return {
    relatedTutorCount: relatedTutorRows.length,
    tutors: relatedTutorRows.map((row) => {
      const tutorUserId = toInteger(row.tutorUserId);
      const providerRow = providerRows.get(tutorUserId) ?? null;
      const providerReady = isPaymentProviderReady(providerRow);
      const access = accessMap.get(tutorUserId) ?? { hasRelationship: true, subjectIds: new Set<number>() };
      const generatedCards = buildGeneratedLessonPaymentCards(
        tutorUserId,
        filterUserSubjectsByAllowedIds(tutorSubjectsMap.get(tutorUserId) ?? [], access.subjectIds)
      );
      const cards = sortPaymentCards([...(productGroups.get(tutorUserId) ?? []), ...generatedCards]).map(
        (card): CustomerPaymentCard => {
          const statusRow = card.paymentProductId ? purchasedStatusRows.get(card.paymentProductId) ?? null : null;
          const latestPaidAt = toDate(statusRow?.latestPaidAt);
          const latestReceivedAt = toDate(statusRow?.latestReceivedAt);
          const purchaseStatus =
            card.kind === "miscellaneous" && latestReceivedAt
              ? "received"
              : card.kind === "miscellaneous" && latestPaidAt
                ? "purchased"
                : "available";
          const purchaseStatusLabel =
            purchaseStatus === "received"
              ? `Received on ${formatShortDate(latestReceivedAt ?? new Date())}`
              : purchaseStatus === "purchased"
                ? `Purchased on ${formatShortDate(latestPaidAt ?? new Date())}`
                : null;

          let canPayNow = providerReady;
          let payDisabledReason = providerReady ? null : "Tutor payment provider is not connected yet.";

          if (purchaseStatus !== "available") {
            canPayNow = false;
            payDisabledReason =
              purchaseStatus === "received"
                ? "This miscellaneous payment has already been marked as received."
                : "This miscellaneous payment has already been purchased.";
          }

          return {
            ...card,
            canPayNow,
            payDisabledReason,
            purchaseStatus,
            purchaseStatusLabel
          };
        }
      );

      return {
        tutorUserId,
        tutorName: getDisplayNameFromParts(
          row.tutorPreferredName,
          row.tutorFirstname,
          row.tutorLastname,
          row.tutorName,
          "Tutor"
        ),
        providerReady,
        providerStatusLabel: providerReady
          ? "Ready to pay online."
          : "Ask the tutor to finish connecting Stripe in this environment.",
        cards
      };
    })
  };
}

function parseGeneratedPaymentProductKey(value: string): {
  tutorUserId: number;
  deliveryMode: TutorPaymentDeliveryMode;
  priceAmount: number;
} | null {
  const match = /^generated:(\d+):(either|online|inPerson):(\d+)$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const tutorUserId = Number.parseInt(match[1] ?? "", 10);
  const deliveryMode = match[2] as TutorPaymentDeliveryMode;
  const pricePence = Number.parseInt(match[3] ?? "", 10);
  if (!Number.isInteger(tutorUserId) || tutorUserId <= 0 || !Number.isInteger(pricePence) || pricePence <= 0) {
    return null;
  }

  return {
    tutorUserId,
    deliveryMode,
    priceAmount: pricePence / 100
  };
}

async function loadGeneratedPaymentProductForCustomer(
  productKey: string,
  purchaserUserId: number
): Promise<{
  product: PaymentCard;
  tutorUserId: number;
}> {
  const parsed = parseGeneratedPaymentProductKey(productKey);
  if (!parsed) {
    throw new Error("That payment option is not available to you.");
  }

  const access = await loadCustomerTutorAccess(purchaserUserId, parsed.tutorUserId);
  if (!access.hasRelationship) {
    throw new Error("That payment option is not available to you.");
  }

  const tutorSubjects = await getUserSubjectsForMember(parsed.tutorUserId);
  const product = buildGeneratedLessonPaymentCards(
    parsed.tutorUserId,
    filterUserSubjectsByAllowedIds(tutorSubjects, access.subjectIds)
  ).find((card) => card.productKey === productKey);

  if (!product) {
    throw new Error("That payment option is not available to you.");
  }

  return {
    product,
    tutorUserId: parsed.tutorUserId
  };
}

async function loadPaymentProductForCustomer(
  productKey: string,
  purchaserUserId: number
): Promise<{
  product: PaymentCard;
  tutorUserId: number;
}> {
  if (productKey.startsWith("stored:")) {
    const paymentProductId = Number.parseInt(productKey.slice("stored:".length), 10);
    if (!Number.isInteger(paymentProductId) || paymentProductId <= 0) {
      throw new Error("That payment option is not available to you.");
    }

    return loadStoredPaymentProductForCustomer(paymentProductId, purchaserUserId);
  }

  if (productKey.startsWith("generated:")) {
    return loadGeneratedPaymentProductForCustomer(productKey, purchaserUserId);
  }

  throw new Error("That payment option is not available to you.");
}

export async function createCustomerCheckoutSession(input: {
  purchaserUserId: number;
  productKey: string;
}): Promise<{ url: string }> {
  const currentEnvironment = getCurrentEnvironment();
  const [accessibleProduct, providerRow, feeSettings, purchaser] = await Promise.all([
    loadPaymentProductForCustomer(input.productKey, input.purchaserUserId),
    (async () => {
      const product = await loadPaymentProductForCustomer(input.productKey, input.purchaserUserId);
      return loadPaymentProviderRowForEnvironment(product.tutorUserId, currentEnvironment);
    })(),
    loadStripeFeeSettingsMap(),
    loadUserIdentity(input.purchaserUserId)
  ]);

  const stripeAccountId = toNullableText(providerRow?.stripeAccountId);
  const providerReady = Boolean(stripeAccountId) && isPaymentProviderReady(providerRow);
  if (!providerReady || !stripeAccountId) {
    throw new Error("The tutor cannot accept Stripe payments yet.");
  }

  const product = accessibleProduct.product;
  if (
    product.kind === "miscellaneous" &&
    product.paymentProductId &&
    (await hasCustomerPurchasedProduct(input.purchaserUserId, product.paymentProductId))
  ) {
    throw new Error("That miscellaneous payment has already been purchased.");
  }

  const feeScope: StripeFeeScope = isLessonPaymentProductType(product.productType)
    ? "lesson"
    : "miscellaneous";
  const platformFeeAmount = calculatePlatformFeeAmount(
    feeScope,
    product.priceAmount,
    feeSettings
  );

  const baseUrl = getAuthEnv().baseURL.replace(/\/$/, "");
  const checkoutSession = await createStripeCheckoutSession({
    title: product.title,
    description: product.description,
    grossAmountPence: Math.round(product.priceAmount * 100),
    applicationFeePence: Math.round(platformFeeAmount * 100),
    destinationAccountId: stripeAccountId,
    successUrl: `${baseUrl}/member/payments?checkoutSessionId={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${baseUrl}/member/payments?status=cancelled`,
    metadata: {
      tutorUserId: String(accessibleProduct.tutorUserId),
      purchaserUserId: String(input.purchaserUserId),
      paymentProductKey: input.productKey,
      purchaserName: purchaser.displayName
    }
  });

  await execute(
    `
      INSERT INTO user_tutor_payment_order (
        tutorUserId,
        purchaserUserId,
        paymentProductId,
        stripeCheckoutSessionId,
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
        lessonCreditCount
      )
      VALUES (?, ?, ?, ?, 'P', 'GBP', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        tutorUserId = VALUES(tutorUserId),
        purchaserUserId = VALUES(purchaserUserId),
        paymentProductId = VALUES(paymentProductId),
        productType = VALUES(productType),
        productTitle = VALUES(productTitle),
        productDescription = VALUES(productDescription),
        subjectLabel = VALUES(subjectLabel),
        levelLabel = VALUES(levelLabel),
        deliveryMode = VALUES(deliveryMode),
        grossAmount = VALUES(grossAmount),
        platformFeeAmount = VALUES(platformFeeAmount),
        netAmount = VALUES(netAmount),
        lessonCreditCount = VALUES(lessonCreditCount)
    `,
    [
      accessibleProduct.tutorUserId,
      input.purchaserUserId,
      product.paymentProductId,
      checkoutSession.checkoutSessionId,
      toTutorPaymentProductTypeCode(product.productType),
      product.title,
      product.description,
      product.subjectSummaryLabel ?? product.subjectLabel,
      product.levelLabel,
      toTutorPaymentDeliveryModeCode(product.deliveryMode),
      product.priceAmount,
      platformFeeAmount,
      Math.max(0, product.priceAmount - platformFeeAmount),
      product.lessonCreditCount
    ]
  );

  return { url: checkoutSession.url };
}

async function loadOrderByCheckoutSession(
  connection: PoolConnection,
  checkoutSessionId: string
): Promise<PaymentOrderRow | null> {
  const [rows] = await connection.query<PaymentOrderRow[]>(
    `
      SELECT
        paymentOrderId,
        tutorUserId,
        purchaserUserId,
        stripeCheckoutSessionId,
        stripePaymentIntentId,
        paymentStatus,
        productTitle,
        grossAmount
      FROM user_tutor_payment_order
      WHERE stripeCheckoutSessionId = ?
      LIMIT 1
    `,
    [checkoutSessionId]
  );

  return rows[0] ?? null;
}

export async function finalizeCustomerCheckoutSession(input: {
  purchaserUserId: number;
  checkoutSessionId: string;
}): Promise<"paid" | "pending" | "invalid"> {
  const session = await fetchStripeCheckoutSession({ checkoutSessionId: input.checkoutSessionId });
  const connection = await getPool().getConnection();
  let shouldSendMessage = false;
  let recipientTutorUserId: number | null = null;
  let senderName = "A student / parent";
  let productTitle = "Payment";
  let grossAmount = 0;

  try {
    await connection.beginTransaction();

    const order = await loadOrderByCheckoutSession(connection, input.checkoutSessionId);
    if (!order || toInteger(order.purchaserUserId) !== input.purchaserUserId) {
      await connection.rollback();
      return "invalid";
    }

    if (session.paymentStatus !== "paid") {
      await connection.commit();
      return "pending";
    }

    if ((toNullableText(order.paymentStatus) ?? "P") !== "A") {
      recipientTutorUserId = toInteger(order.tutorUserId);
      const purchaser = await loadUserIdentity(input.purchaserUserId);
      senderName = purchaser.displayName;
      productTitle = toNullableText(order.productTitle) ?? "Payment";
      grossAmount = toNumber(order.grossAmount);
      shouldSendMessage = true;
    }

    await connection.execute(
      `
        UPDATE user_tutor_payment_order
        SET
          paymentStatus = 'A',
          stripePaymentIntentId = ?,
          paidAt = COALESCE(paidAt, NOW())
        WHERE paymentOrderId = ?
      `,
      [session.paymentIntentId, toInteger(order.paymentOrderId)]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (shouldSendMessage && recipientTutorUserId) {
    void sendMailMessageForUser({
      senderUserId: input.purchaserUserId,
      recipientId: recipientTutorUserId,
      message: `${senderName} has made a payment of ${formatPounds(grossAmount)} for "${productTitle}".`
    }).catch(() => undefined);
  }

  return "paid";
}

async function loadCompatibleCreditsCount(
  connection: PoolConnection,
  input: { tutorUserId: number; requesterUserId: number; studentUserId: number | null }
): Promise<number> {
  const params: QueryParam[] = [input.tutorUserId, input.requesterUserId];
  let purchaserMatchSql = "payment.purchaserUserId = ?";
  if (input.studentUserId && input.studentUserId > 0) {
    purchaserMatchSql = "(payment.purchaserUserId = ? OR payment.purchaserUserId = ?)";
    params.push(input.studentUserId);
  }

  const [rows] = await connection.query<CompatibleCreditRow[]>(
    `
      SELECT
        payment.paymentOrderId,
        GREATEST(payment.lessonCreditCount - COUNT(assignment.paymentOrderLessonId), 0) AS remainingCredits
      FROM user_tutor_payment_order payment
      LEFT JOIN user_tutor_payment_order_lesson assignment ON assignment.paymentOrderId = payment.paymentOrderId
      WHERE payment.tutorUserId = ?
        AND payment.paymentStatus = 'A'
        AND payment.lessonCreditCount > 0
        AND ${purchaserMatchSql}
      GROUP BY payment.paymentOrderId, payment.lessonCreditCount
      HAVING remainingCredits > 0
    `,
    params
  );

  return rows.reduce((total, row) => total + toInteger(row.remainingCredits), 0);
}

export async function getTutorFinancesPageData(input: {
  tutorUserId: number;
  fromDate: string;
  toDate: string;
}): Promise<TutorFinancesPageData> {
  const [paymentRows, expenseRows, unpaidLessonRows, stockRows, remainingCreditsRow] =
    await Promise.all([
      query<PaymentOrderRow>(
        `
          SELECT
            payment.paymentOrderId,
            payment.purchaserUserId,
            payment.productType,
            payment.productTitle,
            payment.grossAmount,
            payment.platformFeeAmount,
            payment.netAmount,
            payment.lessonCreditCount,
            payment.paidAt,
            payment.miscellaneousReceivedAt,
            purchaser.name AS purchaserName,
            purchaserDetails.preferredName AS purchaserPreferredName,
            purchaserDetails.firstname AS purchaserFirstname,
            purchaserDetails.lastname AS purchaserLastname,
            COUNT(assignment.paymentOrderLessonId) AS usedLessonCredits
          FROM user_tutor_payment_order payment
          INNER JOIN user purchaser ON purchaser.userId = payment.purchaserUserId
          LEFT JOIN user_details purchaserDetails ON purchaserDetails.userId = purchaser.userId
          LEFT JOIN user_tutor_payment_order_lesson assignment ON assignment.paymentOrderId = payment.paymentOrderId
          WHERE payment.tutorUserId = ?
            AND payment.paymentStatus = 'A'
            AND payment.paidAt >= ?
            AND payment.paidAt < DATE_ADD(?, INTERVAL 1 DAY)
          GROUP BY
            payment.paymentOrderId,
            payment.purchaserUserId,
            payment.productType,
            payment.productTitle,
            payment.grossAmount,
            payment.platformFeeAmount,
            payment.netAmount,
            payment.lessonCreditCount,
            payment.paidAt,
            payment.miscellaneousReceivedAt,
            purchaser.name,
            purchaserDetails.preferredName,
            purchaserDetails.firstname,
            purchaserDetails.lastname
          ORDER BY payment.paidAt DESC, payment.paymentOrderId DESC
        `,
        [input.tutorUserId, input.fromDate, input.toDate]
      ),
      query<FinanceExpenseRow>(
        `
          SELECT
            financeExpenseId,
            expenseCategory,
            title,
            description,
            amount,
            expenseDate,
            stockQuantity,
            remainingStockQuantity,
            receiptFileName
          FROM user_tutor_finance_expense
          WHERE tutorUserId = ?
            AND expenseDate >= ?
            AND expenseDate <= ?
          ORDER BY expenseDate DESC, financeExpenseId DESC
        `,
        [input.tutorUserId, input.fromDate, input.toDate]
      ),
      query<UnpaidLessonRow>(
        `
          SELECT
            lesson.lessonBookingId,
            lesson.tutorUserId,
            lesson.requesterUserId,
            lesson.studentUserId,
            request.bookingName,
            lesson.bookedStartUtc,
            lesson.bookedEndUtc,
            settings.timeZone,
            requester.name AS requesterName,
            requesterDetails.preferredName AS requesterPreferredName,
            requesterDetails.firstname AS requesterFirstname,
            requesterDetails.lastname AS requesterLastname,
            student.name AS studentName,
            studentDetails.preferredName AS studentPreferredName,
            studentDetails.firstname AS studentFirstname,
            studentDetails.lastname AS studentLastname
          FROM user_lesson_booking lesson
          LEFT JOIN user_block_booking_request request ON request.blockBookingRequestId = lesson.blockBookingRequestId
          LEFT JOIN user_tutor_availability_setting settings ON settings.userId = lesson.tutorUserId
          INNER JOIN user requester ON requester.userId = lesson.requesterUserId
          LEFT JOIN user_details requesterDetails ON requesterDetails.userId = requester.userId
          LEFT JOIN user student ON student.userId = lesson.studentUserId
          LEFT JOIN user_details studentDetails ON studentDetails.userId = student.userId
          WHERE lesson.tutorUserId = ?
            AND lesson.cancelledAt IS NULL
            AND lesson.paidAt IS NULL
            AND lesson.bookedStartUtc >= ?
            AND lesson.bookedStartUtc < DATE_ADD(?, INTERVAL 1 DAY)
          ORDER BY lesson.bookedStartUtc ASC, lesson.lessonBookingId ASC
        `,
        [input.tutorUserId, input.fromDate, input.toDate]
      ),
      query<StockExpenseRow>(
        `
          SELECT financeExpenseId, title, remainingStockQuantity
          FROM user_tutor_finance_expense
          WHERE tutorUserId = ?
            AND remainingStockQuantity > 0
          ORDER BY expenseDate DESC, financeExpenseId DESC
        `,
        [input.tutorUserId]
      ),
      query<DbRow & { remainingLessonCredits?: unknown }>(
        `
          SELECT COALESCE(SUM(remainingCredits.remainingLessonCredits), 0) AS remainingLessonCredits
          FROM (
            SELECT
              payment.paymentOrderId,
              GREATEST(payment.lessonCreditCount - COUNT(assignment.paymentOrderLessonId), 0) AS remainingLessonCredits
            FROM user_tutor_payment_order payment
            LEFT JOIN user_tutor_payment_order_lesson assignment ON assignment.paymentOrderId = payment.paymentOrderId
            WHERE payment.tutorUserId = ?
              AND payment.paymentStatus = 'A'
              AND payment.lessonCreditCount > 0
            GROUP BY payment.paymentOrderId, payment.lessonCreditCount
          ) remainingCredits
        `,
        [input.tutorUserId]
      )
    ]);

  const compatibleCreditsByLesson = new Map<number, number>();
  if (unpaidLessonRows.length > 0) {
    const connection = await getPool().getConnection();
    try {
      for (const row of unpaidLessonRows) {
        compatibleCreditsByLesson.set(
          toInteger(row.lessonBookingId),
          await loadCompatibleCreditsCount(connection, {
            tutorUserId: input.tutorUserId,
            requesterUserId: toInteger(row.requesterUserId),
            studentUserId:
              row.studentUserId === null ? null : toInteger(row.studentUserId)
          })
        );
      }
    } finally {
      connection.release();
    }
  }

  const grossPayments = paymentRows.reduce((total, row) => total + toNumber(row.grossAmount), 0);
  const platformFees = paymentRows.reduce(
    (total, row) => total + toNumber(row.platformFeeAmount),
    0
  );
  const netPayments = paymentRows.reduce((total, row) => total + toNumber(row.netAmount), 0);
  const expenses = expenseRows.reduce((total, row) => total + toNumber(row.amount), 0);
  const remainingLessonCredits = toInteger(remainingCreditsRow[0]?.remainingLessonCredits);

  return {
    fromDate: input.fromDate,
    toDate: input.toDate,
    summary: {
      grossPayments,
      grossPaymentsLabel: formatPounds(grossPayments),
      platformFees,
      platformFeesLabel: formatPounds(platformFees),
      netPayments,
      netPaymentsLabel: formatPounds(netPayments),
      expenses,
      expensesLabel: formatPounds(expenses),
      remainingLessonCredits,
      unpaidLessons: unpaidLessonRows.length
    },
    payments: paymentRows.map((row) => {
      const productType = fromTutorPaymentProductTypeCode(row.productType);
      const paymentKind = getPaymentKind(productType);
      const lessonCreditCount = toInteger(row.lessonCreditCount);
      const usedLessonCredits = toInteger(row.usedLessonCredits);
      const miscellaneousReceivedAt = toDate(row.miscellaneousReceivedAt);
      return {
        paymentOrderId: toInteger(row.paymentOrderId),
        purchaserUserId: toInteger(row.purchaserUserId),
        purchaserLabel: getDisplayNameFromParts(
          row.purchaserPreferredName,
          row.purchaserFirstname,
          row.purchaserLastname,
          row.purchaserName,
          `User ${toInteger(row.purchaserUserId)}`
        ),
        productTitle: toNullableText(row.productTitle) ?? "Payment",
        productType,
        productTypeLabel: getTutorPaymentProductTypeLabel(productType),
        paymentKind,
        grossAmountLabel: formatPounds(toNumber(row.grossAmount)),
        platformFeeAmountLabel: formatPounds(toNumber(row.platformFeeAmount)),
        netAmountLabel: formatPounds(toNumber(row.netAmount)),
        paidAtLabel: formatShortDate(toDate(row.paidAt) ?? new Date()),
        lessonCreditCount,
        remainingLessonCredits: Math.max(lessonCreditCount - usedLessonCredits, 0),
        isMiscellaneousReceived: miscellaneousReceivedAt !== null,
        miscellaneousReceivedAtLabel: miscellaneousReceivedAt
          ? formatShortDate(miscellaneousReceivedAt)
          : null
      };
    }),
    expenses: expenseRows.map((row) => ({
      financeExpenseId: toInteger(row.financeExpenseId),
      title: toNullableText(row.title) ?? "Expense",
      categoryLabel: getTutorFinanceExpenseCategoryLabel(
        fromTutorFinanceExpenseCategoryCode(row.expenseCategory)
      ),
      amountLabel: formatPounds(toNumber(row.amount)),
      expenseDateLabel: formatDateOnlyLabel(
        toDateOnlyString(row.expenseDate) ?? new Date().toISOString().slice(0, 10)
      ),
      description: toNullableText(row.description),
      receiptFileName: toNullableText(row.receiptFileName),
      stockQuantity: toInteger(row.stockQuantity),
      remainingStockQuantity: toInteger(row.remainingStockQuantity)
    })),
    unpaidLessons: unpaidLessonRows.map((row) => {
      const lessonBookingId = toInteger(row.lessonBookingId);
      const timeZone = normalizeTimeZone(toNullableText(row.timeZone));
      const start = formatUtcInTimeZone(toDate(row.bookedStartUtc) ?? new Date(), timeZone);
      const end = formatUtcInTimeZone(toDate(row.bookedEndUtc) ?? new Date(), timeZone);
      const studentLabel =
        row.studentUserId !== null && toInteger(row.studentUserId) > 0
          ? getDisplayNameFromParts(
              row.studentPreferredName,
              row.studentFirstname,
              row.studentLastname,
              row.studentName,
              "Student"
            )
          : getDisplayNameFromParts(
              row.requesterPreferredName,
              row.requesterFirstname,
              row.requesterLastname,
              row.requesterName,
              "Student / parent"
            );
      const bookingName = toNullableText(row.bookingName) ?? "Lesson";
      const compatibleCredits = compatibleCreditsByLesson.get(lessonBookingId) ?? 0;
      return {
        lessonBookingId,
        lessonLabel: `${bookingName} • ${formatDateOnlyLabel(start.date)} • ${start.time} - ${end.time}`,
        studentLabel,
        compatibleCredits,
        canApplyCredit: compatibleCredits > 0
      };
    }),
    stockItems: stockRows.map((row) => ({
      financeExpenseId: toInteger(row.financeExpenseId),
      title: toNullableText(row.title) ?? "Stock item",
      remainingStockQuantity: toInteger(row.remainingStockQuantity)
    }))
  };
}

export async function getTutorBankStatementPageData(input: {
  tutorUserId: number;
  fromDate: string;
  toDate: string;
}): Promise<TutorBankStatementPageData> {
  const [paymentRows, expenseRows] = await Promise.all([
    query<PaymentOrderRow>(
      `
        SELECT
          payment.paymentOrderId,
          payment.purchaserUserId,
          payment.productType,
          payment.productTitle,
          payment.netAmount,
          payment.paidAt,
          purchaser.name AS purchaserName,
          purchaserDetails.preferredName AS purchaserPreferredName,
          purchaserDetails.firstname AS purchaserFirstname,
          purchaserDetails.lastname AS purchaserLastname
        FROM user_tutor_payment_order payment
        INNER JOIN user purchaser ON purchaser.userId = payment.purchaserUserId
        LEFT JOIN user_details purchaserDetails ON purchaserDetails.userId = purchaser.userId
        WHERE payment.tutorUserId = ?
          AND payment.paymentStatus = 'A'
          AND payment.paidAt >= ?
          AND payment.paidAt < DATE_ADD(?, INTERVAL 1 DAY)
        ORDER BY payment.paidAt DESC, payment.paymentOrderId DESC
      `,
      [input.tutorUserId, input.fromDate, input.toDate]
    ),
    query<FinanceExpenseRow>(
      `
        SELECT
          financeExpenseId,
          expenseCategory,
          title,
          description,
          amount,
          expenseDate
        FROM user_tutor_finance_expense
        WHERE tutorUserId = ?
          AND expenseDate >= ?
          AND expenseDate <= ?
        ORDER BY expenseDate DESC, financeExpenseId DESC
      `,
      [input.tutorUserId, input.fromDate, input.toDate]
    )
  ]);

  const transactions = [
    ...paymentRows.map((row) => {
      const postedAt = toDate(row.paidAt) ?? new Date();
      const productType = fromTutorPaymentProductTypeCode(row.productType);
      const amount = toNumber(row.netAmount);
      return {
        transactionId: `payment-${toInteger(row.paymentOrderId)}`,
        postedOn: postedAt.toISOString(),
        postedOnLabel: formatShortDate(postedAt),
        direction: "in" as const,
        directionLabel: "Money in",
        title: toNullableText(row.productTitle) ?? "Payment received",
        subtitle: `${getDisplayNameFromParts(
          row.purchaserPreferredName,
          row.purchaserFirstname,
          row.purchaserLastname,
          row.purchaserName,
          `User ${toInteger(row.purchaserUserId)}`
        )} • ${getTutorPaymentProductTypeLabel(productType)}`,
        amount,
        amountLabel: formatPounds(amount),
        moneyInLabel: formatPounds(amount),
        moneyOutLabel: null
      };
    }),
    ...expenseRows.map((row) => {
      const expenseDate = toDateOnlyString(row.expenseDate) ?? input.fromDate;
      const amount = toNumber(row.amount);
      return {
        transactionId: `expense-${toInteger(row.financeExpenseId)}`,
        postedOn: `${expenseDate}T00:00:00.000Z`,
        postedOnLabel: formatDateOnlyLabel(expenseDate),
        direction: "out" as const,
        directionLabel: "Money out",
        title: toNullableText(row.title) ?? "Expense",
        subtitle: `${getTutorFinanceExpenseCategoryLabel(
          fromTutorFinanceExpenseCategoryCode(row.expenseCategory)
        )}${toNullableText(row.description) ? ` • ${toNullableText(row.description)}` : ""}`,
        amount,
        amountLabel: formatPounds(amount),
        moneyInLabel: null,
        moneyOutLabel: formatPounds(amount)
      };
    })
  ].sort((left, right) => {
    const dateCompare = right.postedOn.localeCompare(left.postedOn);
    if (dateCompare !== 0) {
      return dateCompare;
    }

    return left.transactionId.localeCompare(right.transactionId);
  });

  const totalIn = transactions
    .filter((transaction) => transaction.direction === "in")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const totalOut = transactions
    .filter((transaction) => transaction.direction === "out")
    .reduce((total, transaction) => total + transaction.amount, 0);
  const netMovement = totalIn - totalOut;

  return {
    fromDate: input.fromDate,
    toDate: input.toDate,
    summary: {
      totalIn,
      totalInLabel: formatPounds(totalIn),
      totalOut,
      totalOutLabel: formatPounds(totalOut),
      netMovement,
      netMovementLabel: formatPounds(netMovement)
    },
    transactions
  };
}

export async function markTutorMiscellaneousPaymentReceived(input: {
  tutorUserId: number;
  paymentOrderId: number;
}): Promise<void> {
  const connection = await getPool().getConnection();
  let purchaserUserId: number | null = null;
  let productTitle = "Payment";
  let shouldSendMessage = false;

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<PaymentOrderRow[]>(
      `
        SELECT
          paymentOrderId,
          purchaserUserId,
          productType,
          productTitle,
          miscellaneousReceivedAt
        FROM user_tutor_payment_order
        WHERE paymentOrderId = ?
          AND tutorUserId = ?
          AND paymentStatus = 'A'
        LIMIT 1
      `,
      [input.paymentOrderId, input.tutorUserId]
    );

    const order = rows[0];
    if (!order) {
      throw new Error("That payment could not be found.");
    }

    const productType = fromTutorPaymentProductTypeCode(order.productType);
    if (productType !== "miscellaneous") {
      throw new Error("Only miscellaneous payments can be marked as received.");
    }

    purchaserUserId = toInteger(order.purchaserUserId);
    productTitle = toNullableText(order.productTitle) ?? "Payment";
    shouldSendMessage = toDate(order.miscellaneousReceivedAt) === null && purchaserUserId > 0;

    await connection.execute(
      `
        UPDATE user_tutor_payment_order
        SET
          miscellaneousReceivedAt = COALESCE(miscellaneousReceivedAt, NOW()),
          miscellaneousReceivedByUserId = COALESCE(miscellaneousReceivedByUserId, ?)
        WHERE paymentOrderId = ?
      `,
      [input.tutorUserId, input.paymentOrderId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (shouldSendMessage && purchaserUserId) {
    void sendMailMessageForUser({
      senderUserId: input.tutorUserId,
      recipientId: purchaserUserId,
      message: `Your payment for "${productTitle}" has been marked as received by the tutor.`
    }).catch(() => undefined);
  }
}

export async function saveTutorFinanceExpense(input: {
  tutorUserId: number;
  expenseCategory: TutorFinanceExpenseCategory;
  title: string;
  description: string;
  amount: string;
  expenseDate: string;
  stockQuantity: number;
  receiptBucket: string;
  receiptKey: string;
  receiptFileName: string;
}): Promise<void> {
  const amount = normalizeMoneyString(input.amount);
  const stockQuantity = input.expenseCategory === "stock" ? input.stockQuantity : 0;

  await execute(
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
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      input.tutorUserId,
      toTutorFinanceExpenseCategoryCode(input.expenseCategory),
      input.title.trim(),
      input.description.trim() || null,
      amount,
      input.expenseDate,
      stockQuantity > 0 ? stockQuantity : null,
      stockQuantity > 0 ? stockQuantity : null,
      input.receiptBucket.trim() || null,
      input.receiptKey.trim() || null,
      input.receiptFileName.trim() || null
    ]
  );
}

export async function applyTutorLessonCreditToLesson(input: {
  tutorUserId: number;
  lessonBookingId: number;
}): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [lessonRows] = await connection.query<UnpaidLessonRow[]>(
      `
        SELECT
          lesson.lessonBookingId,
          lesson.tutorUserId,
          lesson.requesterUserId,
          lesson.studentUserId
        FROM user_lesson_booking lesson
        WHERE lesson.lessonBookingId = ?
          AND lesson.tutorUserId = ?
          AND lesson.cancelledAt IS NULL
          AND lesson.paidAt IS NULL
        LIMIT 1
      `,
      [input.lessonBookingId, input.tutorUserId]
    );

    const lesson = lessonRows[0];
    if (!lesson) {
      throw new Error("That lesson could not be found or is already paid.");
    }

    const purchaserIds = [toInteger(lesson.requesterUserId)];
    if (lesson.studentUserId !== null && toInteger(lesson.studentUserId) > 0) {
      purchaserIds.push(toInteger(lesson.studentUserId));
    }

    const inClause = buildInClause(purchaserIds);
    const [creditRows] = await connection.query<CompatibleCreditRow[]>(
      `
        SELECT
          payment.paymentOrderId,
          GREATEST(payment.lessonCreditCount - COUNT(assignment.paymentOrderLessonId), 0) AS remainingCredits
        FROM user_tutor_payment_order payment
        LEFT JOIN user_tutor_payment_order_lesson assignment ON assignment.paymentOrderId = payment.paymentOrderId
        WHERE payment.tutorUserId = ?
          AND payment.paymentStatus = 'A'
          AND payment.lessonCreditCount > 0
          AND payment.purchaserUserId IN (${inClause.sql})
        GROUP BY payment.paymentOrderId, payment.lessonCreditCount, payment.paidAt
        HAVING remainingCredits > 0
        ORDER BY payment.paidAt ASC, payment.paymentOrderId ASC
        LIMIT 1
      `,
      [input.tutorUserId, ...inClause.params]
    );

    const creditRow = creditRows[0];
    if (!creditRow) {
      throw new Error("There are no unused prepaid lessons available for this lesson.");
    }

    await connection.execute(
      `
        INSERT INTO user_tutor_payment_order_lesson (
          paymentOrderId,
          lessonBookingId,
          assignedByUserId
        )
        VALUES (?, ?, ?)
      `,
      [toInteger(creditRow.paymentOrderId), input.lessonBookingId, input.tutorUserId]
    );

    await connection.execute(
      `
        UPDATE user_lesson_booking
        SET paidAt = COALESCE(paidAt, NOW())
        WHERE lessonBookingId = ?
      `,
      [input.lessonBookingId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
