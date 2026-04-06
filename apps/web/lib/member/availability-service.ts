import "server-only";

import { getPool, query, type DbRow } from "@acme/db";

import type {
  BookLessonResult,
  TutorAvailabilityBlock,
  TutorAvailabilityBookingMode,
  TutorAvailabilityEditorData,
  TutorAvailabilityModeSummary,
  TutorAvailabilityOverride,
  TutorAvailabilityRule,
  TutorAvailabilitySetting,
  TutorAvailabilitySlot,
  TutorAvailabilitySummary,
  TutorBookingPageData,
  TutorWeeklyAvailabilityDay,
  TutorWeeklyAvailabilityView
} from "@/lib/member/availability-models";
import {
  AVAILABILITY_PREVIEW_DAYS,
  AVAILABILITY_SYNC_DAYS,
  BOOKABLE_AVAILABILITY_DAYS,
  DEFAULT_AVAILABILITY_TIME_ZONE,
  DEFAULT_SLOT_DURATION_MINUTES
} from "@/lib/member/availability-models";
import {
  createWeekDaySkeletons,
  doesRuleOccurOnDate,
  fromAvailabilityBookingModeCode,
  fromAvailabilityRecurrenceCode,
  getWeekDateRange,
  getWeekStartDate,
  weekdayMaskFromWeekdays,
  weekdaysFromMask
} from "@/lib/member/availability-rules";
import {
  addDaysToDateOnly,
  addMinutes,
  compareDateOnly,
  formatUtcInTimeZone,
  getCurrentDateInTimeZone,
  localDateTimeToUtc,
  normalizeSlotDurationMinutes,
  normalizeTimeZone,
  rangesOverlap,
  toIsoString
} from "@/lib/member/availability-time";
import { getAcceptedBookingRequestOccurrencesByTutorIds } from "@/lib/member/booking-request-service";

type TutorIdentityRow = DbRow & {
  userId?: unknown;
  accountType?: unknown;
};

type SettingRow = DbRow & {
  userId?: unknown;
  timeZone?: unknown;
  slotDurationMinutes?: unknown;
};

type RuleRow = DbRow & {
  availabilityRuleId?: unknown;
  userId?: unknown;
  recurrenceType?: unknown;
  weekdayMask?: unknown;
  weekday?: unknown;
  startTimeLocal?: unknown;
  endTimeLocal?: unknown;
  effectiveStartDate?: unknown;
  effectiveEndDate?: unknown;
  bookingMode?: unknown;
  isActive?: unknown;
};

type RuleBookingCountRow = DbRow & {
  userId?: unknown;
  availabilityRuleId?: unknown;
  bookedLessonCount?: unknown;
};

type BlockRow = DbRow & {
  availabilityBlockId?: unknown;
  userId?: unknown;
  startAtUtc?: unknown;
  endAtUtc?: unknown;
};

type OverrideRow = DbRow & {
  availabilityOverrideId?: unknown;
  userId?: unknown;
  startAtUtc?: unknown;
  endAtUtc?: unknown;
  note?: unknown;
};

type SlotRow = DbRow & {
  availabilitySlotId?: unknown;
  userId?: unknown;
  slotStartUtc?: unknown;
  slotEndUtc?: unknown;
};

type BookingRow = DbRow & {
  lessonBookingId?: unknown;
  tutorUserId?: unknown;
  availabilitySlotId?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
  cancelledAt?: unknown;
};

type InternalBlock = {
  availabilityBlockId: number;
  userId: number;
  startAtUtc: Date;
  endAtUtc: Date;
};

type InternalOverride = {
  availabilityOverrideId: number;
  userId: number;
  startAtUtc: Date;
  endAtUtc: Date;
  note: string | null;
};

type InternalBooking = {
  lessonBookingId: number;
  tutorUserId: number;
  availabilitySlotId: number | null;
  bookedStartUtc: Date;
  bookedEndUtc: Date;
};

type InternalAvailabilityWindow = {
  userId: number;
  sourceKind: "R" | "B";
  sourceId: number;
  bookingMode: TutorAvailabilityBookingMode;
  startAtUtc: Date;
  endAtUtc: Date;
};

type InternalDisplayAvailabilityWindow = InternalAvailabilityWindow & {
  displayState: "available" | "blocked";
};

type DesiredSlot = {
  userId: number;
  slotStartUtc: Date;
  slotEndUtc: Date;
  slotDateLocal: string;
  timeZone: string;
  sourceKind: "R" | "B";
  sourceId: number;
};

type WindowRange = {
  startAtUtc: Date;
  endAtUtc: Date;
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

function toWeekdayInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 6) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 6 ? parsed : null;
  }

  return null;
}

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true" || normalized === "y";
  }

  return false;
}

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value);
}

function toNullableText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

function toDateOnly(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "string" && value.trim().length >= 10) {
    return value.trim().slice(0, 10);
  }

  return null;
}

function createPlaceholderList(length: number): string {
  return Array.from({ length }, () => "?").join(", ");
}

function getDefaultAvailabilitySetting(userId: number): TutorAvailabilitySetting {
  return {
    userId,
    timeZone: DEFAULT_AVAILABILITY_TIME_ZONE,
    slotDurationMinutes: DEFAULT_SLOT_DURATION_MINUTES
  };
}

async function getTutorIdentity(
  userId: number
): Promise<{ userId: number; accountType: string | null } | null> {
  const rows = await query<TutorIdentityRow>(
    "SELECT userId, accountType FROM `user` WHERE userId = ? LIMIT 1",
    [userId]
  );

  const row = rows[0];
  const normalizedUserId = toPositiveInteger(row?.userId);
  if (!normalizedUserId) {
    return null;
  }

  return {
    userId: normalizedUserId,
    accountType: toNullableText(row?.accountType)
  };
}

export async function ensureTutorExists(userId: number): Promise<void> {
  const identity = await getTutorIdentity(userId);
  if (!identity || identity.accountType?.toUpperCase() !== "T") {
    throw new Error("Tutor record could not be found.");
  }
}

async function getAvailabilitySettingsByUserIds(
  userIds: number[]
): Promise<Map<number, TutorAvailabilitySetting>> {
  const settingsByUserId = new Map<number, TutorAvailabilitySetting>();

  if (userIds.length === 0) {
    return settingsByUserId;
  }

  const rows = await query<SettingRow>(
    `
      SELECT userId, timeZone, slotDurationMinutes
      FROM user_tutor_availability_setting
      WHERE userId IN (${createPlaceholderList(userIds.length)})
    `,
    userIds
  );

  for (const row of rows) {
    const userId = toPositiveInteger(row.userId);
    if (!userId) {
      continue;
    }

    settingsByUserId.set(userId, {
      userId,
      timeZone: normalizeTimeZone(toNullableText(row.timeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE),
      slotDurationMinutes: normalizeSlotDurationMinutes(
        typeof row.slotDurationMinutes === "number"
          ? row.slotDurationMinutes
          : toPositiveInteger(row.slotDurationMinutes)
      )
    });
  }

  for (const userId of userIds) {
    if (!settingsByUserId.has(userId)) {
      settingsByUserId.set(userId, getDefaultAvailabilitySetting(userId));
    }
  }

  return settingsByUserId;
}

async function getAvailabilitySetting(userId: number): Promise<TutorAvailabilitySetting> {
  const settingsByUserId = await getAvailabilitySettingsByUserIds([userId]);
  return settingsByUserId.get(userId) ?? getDefaultAvailabilitySetting(userId);
}

async function getRuleBookingCountsByUserIds(
  userIds: number[]
): Promise<Map<number, Map<number, number>>> {
  const countsByUserId = new Map<number, Map<number, number>>();

  if (userIds.length === 0) {
    return countsByUserId;
  }

  const rows = await query<RuleBookingCountRow>(
    `
      SELECT
        slot.userId,
        slot.sourceId AS availabilityRuleId,
        COUNT(*) AS bookedLessonCount
      FROM user_tutor_availability_slot slot
      INNER JOIN user_lesson_booking booking
        ON booking.availabilitySlotId = slot.availabilitySlotId
      WHERE slot.userId IN (${createPlaceholderList(userIds.length)})
        AND slot.sourceKind = 'R'
        AND booking.cancelledAt IS NULL
        AND booking.bookedEndUtc >= UTC_TIMESTAMP()
      GROUP BY slot.userId, slot.sourceId
    `,
    userIds
  );

  for (const row of rows) {
    const userId = toPositiveInteger(row.userId);
    const availabilityRuleId = toPositiveInteger(row.availabilityRuleId);
    const bookedLessonCount = toPositiveInteger(row.bookedLessonCount) ?? 0;

    if (!userId || !availabilityRuleId) {
      continue;
    }

    const countsForUser = countsByUserId.get(userId) ?? new Map<number, number>();
    countsForUser.set(availabilityRuleId, bookedLessonCount);
    countsByUserId.set(userId, countsForUser);
  }

  return countsByUserId;
}

async function getAvailabilityRulesByUserIds(
  userIds: number[]
): Promise<Map<number, TutorAvailabilityRule[]>> {
  const rulesByUserId = new Map<number, TutorAvailabilityRule[]>();

  if (userIds.length === 0) {
    return rulesByUserId;
  }

  const [rows, bookedCountsByUserId] = await Promise.all([
    query<RuleRow>(
      `
        SELECT
          availabilityRuleId,
          userId,
          recurrenceType,
          weekdayMask,
          weekday,
          startTimeLocal,
          endTimeLocal,
          effectiveStartDate,
          effectiveEndDate,
          bookingMode,
          isActive
        FROM user_tutor_availability_rule
        WHERE userId IN (${createPlaceholderList(userIds.length)})
        ORDER BY isActive DESC, effectiveStartDate ASC, startTimeLocal ASC, availabilityRuleId ASC
      `,
      userIds
    ),
    getRuleBookingCountsByUserIds(userIds)
  ]);

  for (const row of rows) {
    const availabilityRuleId = toPositiveInteger(row.availabilityRuleId);
    const userId = toPositiveInteger(row.userId);
    const effectiveStartDate = toDateOnly(row.effectiveStartDate);

    if (!availabilityRuleId || !userId || !effectiveStartDate) {
      continue;
    }

    const fallbackWeekday = toWeekdayInteger(row.weekday);
    const weekdayMask =
      toPositiveInteger(row.weekdayMask) ??
      (fallbackWeekday !== null ? weekdayMaskFromWeekdays([fallbackWeekday % 7]) : 0);

    const rule: TutorAvailabilityRule = {
      availabilityRuleId,
      userId,
      recurrenceType: fromAvailabilityRecurrenceCode(row.recurrenceType),
      weekdayMask,
      weekdays: weekdaysFromMask(weekdayMask),
      startTimeLocal: toText(row.startTimeLocal).slice(0, 5),
      endTimeLocal: toText(row.endTimeLocal).slice(0, 5),
      effectiveStartDate,
      effectiveEndDate: toDateOnly(row.effectiveEndDate),
      bookingMode: fromAvailabilityBookingModeCode(row.bookingMode),
      isActive: toBoolean(row.isActive),
      bookedLessonCount:
        bookedCountsByUserId.get(userId)?.get(availabilityRuleId) ?? 0
    };

    const existing = rulesByUserId.get(userId) ?? [];
    existing.push(rule);
    rulesByUserId.set(userId, existing);
  }

  for (const userId of userIds) {
    if (!rulesByUserId.has(userId)) {
      rulesByUserId.set(userId, []);
    }
  }

  return rulesByUserId;
}

async function getAvailabilityRules(userId: number): Promise<TutorAvailabilityRule[]> {
  const rulesByUserId = await getAvailabilityRulesByUserIds([userId]);
  return rulesByUserId.get(userId) ?? [];
}

async function getAvailabilityBlocksRawByUserIds(
  userIds: number[]
): Promise<Map<number, InternalBlock[]>> {
  const blocksByUserId = new Map<number, InternalBlock[]>();

  if (userIds.length === 0) {
    return blocksByUserId;
  }

  const rows = await query<BlockRow>(
    `
      SELECT availabilityBlockId, userId, startAtUtc, endAtUtc
      FROM user_tutor_availability_block
      WHERE userId IN (${createPlaceholderList(userIds.length)})
      ORDER BY startAtUtc ASC, availabilityBlockId ASC
    `,
    userIds
  );

  for (const row of rows) {
    const availabilityBlockId = toPositiveInteger(row.availabilityBlockId);
    const userId = toPositiveInteger(row.userId);
    const startAtUtc = toDate(row.startAtUtc);
    const endAtUtc = toDate(row.endAtUtc);

    if (!availabilityBlockId || !userId || !startAtUtc || !endAtUtc) {
      continue;
    }

    const existing = blocksByUserId.get(userId) ?? [];
    existing.push({
      availabilityBlockId,
      userId,
      startAtUtc,
      endAtUtc
    });
    blocksByUserId.set(userId, existing);
  }

  for (const userId of userIds) {
    if (!blocksByUserId.has(userId)) {
      blocksByUserId.set(userId, []);
    }
  }

  return blocksByUserId;
}

async function getAvailabilityBlocksRaw(userId: number): Promise<InternalBlock[]> {
  const blocksByUserId = await getAvailabilityBlocksRawByUserIds([userId]);
  return blocksByUserId.get(userId) ?? [];
}

async function getAvailabilityOverridesRawByUserIds(
  userIds: number[]
): Promise<Map<number, InternalOverride[]>> {
  const overridesByUserId = new Map<number, InternalOverride[]>();

  if (userIds.length === 0) {
    return overridesByUserId;
  }

  const rows = await query<OverrideRow>(
    `
      SELECT availabilityOverrideId, userId, startAtUtc, endAtUtc, note
      FROM user_tutor_availability_override
      WHERE userId IN (${createPlaceholderList(userIds.length)})
      ORDER BY startAtUtc ASC, availabilityOverrideId ASC
    `,
    userIds
  );

  for (const row of rows) {
    const availabilityOverrideId = toPositiveInteger(row.availabilityOverrideId);
    const userId = toPositiveInteger(row.userId);
    const startAtUtc = toDate(row.startAtUtc);
    const endAtUtc = toDate(row.endAtUtc);

    if (!availabilityOverrideId || !userId || !startAtUtc || !endAtUtc) {
      continue;
    }

    const existing = overridesByUserId.get(userId) ?? [];
    existing.push({
      availabilityOverrideId,
      userId,
      startAtUtc,
      endAtUtc,
      note: toNullableText(row.note)
    });
    overridesByUserId.set(userId, existing);
  }

  for (const userId of userIds) {
    if (!overridesByUserId.has(userId)) {
      overridesByUserId.set(userId, []);
    }
  }

  return overridesByUserId;
}

async function getAvailabilityOverridesRaw(userId: number): Promise<InternalOverride[]> {
  const overridesByUserId = await getAvailabilityOverridesRawByUserIds([userId]);
  return overridesByUserId.get(userId) ?? [];
}

function filterActiveOverrides(
  overrides: InternalOverride[],
  referenceTime: Date
): InternalOverride[] {
  return overrides.filter((override) => override.endAtUtc > referenceTime);
}

async function getLessonBookingsByUserIdsInUtcRange(
  userIds: number[],
  rangeStartUtc: Date,
  rangeEndUtc: Date
): Promise<Map<number, InternalBooking[]>> {
  const bookingsByUserId = new Map<number, InternalBooking[]>();

  if (userIds.length === 0) {
    return bookingsByUserId;
  }

  const rows = await query<BookingRow>(
    `
      SELECT lessonBookingId, tutorUserId, availabilitySlotId, bookedStartUtc, bookedEndUtc, cancelledAt
      FROM user_lesson_booking
      WHERE tutorUserId IN (${createPlaceholderList(userIds.length)})
        AND cancelledAt IS NULL
        AND bookedEndUtc > ?
        AND bookedStartUtc < ?
      ORDER BY bookedStartUtc ASC, lessonBookingId ASC
    `,
    [...userIds, rangeStartUtc, rangeEndUtc]
  );

  for (const row of rows) {
    const lessonBookingId = toPositiveInteger(row.lessonBookingId);
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    const bookedStartUtc = toDate(row.bookedStartUtc);
    const bookedEndUtc = toDate(row.bookedEndUtc);

    if (!lessonBookingId || !tutorUserId || !bookedStartUtc || !bookedEndUtc) {
      continue;
    }

    const existing = bookingsByUserId.get(tutorUserId) ?? [];
    existing.push({
      lessonBookingId,
      tutorUserId,
      availabilitySlotId: toPositiveInteger(row.availabilitySlotId),
      bookedStartUtc,
      bookedEndUtc
    });
    bookingsByUserId.set(tutorUserId, existing);
  }

  for (const userId of userIds) {
    if (!bookingsByUserId.has(userId)) {
      bookingsByUserId.set(userId, []);
    }
  }

  return bookingsByUserId;
}

async function getAvailabilitySlots(
  userId: number,
  timeZone: string,
  days: number
): Promise<TutorAvailabilitySlot[]> {
  const now = new Date();
  const rangeEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const rows = await query<SlotRow>(
    `
      SELECT availabilitySlotId, userId, slotStartUtc, slotEndUtc
      FROM user_tutor_availability_slot
      WHERE userId = ?
        AND slotStatus = 'A'
        AND slotStartUtc >= ?
        AND slotStartUtc < ?
      ORDER BY slotStartUtc ASC
      LIMIT 250
    `,
    [userId, now, rangeEnd]
  );

  return rows
    .map((row) => mapSlotRow(row, timeZone))
    .filter((row): row is TutorAvailabilitySlot => row !== null);
}

function mapBlockRow(row: InternalBlock, timeZone: string): TutorAvailabilityBlock {
  const startLocal = formatUtcInTimeZone(row.startAtUtc, timeZone);
  const endLocal = formatUtcInTimeZone(row.endAtUtc, timeZone);

  return {
    availabilityBlockId: row.availabilityBlockId,
    userId: row.userId,
    startAtUtc: toIsoString(row.startAtUtc),
    endAtUtc: toIsoString(row.endAtUtc),
    localDate: startLocal.date,
    localStartTime: startLocal.time,
    localEndTime: endLocal.time
  };
}

function mapOverrideRow(row: InternalOverride, timeZone: string): TutorAvailabilityOverride {
  const startLocal = formatUtcInTimeZone(row.startAtUtc, timeZone);
  const endLocal = formatUtcInTimeZone(row.endAtUtc, timeZone);

  return {
    availabilityOverrideId: row.availabilityOverrideId,
    userId: row.userId,
    startAtUtc: toIsoString(row.startAtUtc),
    endAtUtc: toIsoString(row.endAtUtc),
    note: row.note,
    localDate: startLocal.date,
    localStartTime: startLocal.time,
    localEndTime: endLocal.time
  };
}

function mapSlotRow(row: SlotRow, timeZone: string): TutorAvailabilitySlot | null {
  const availabilitySlotId = toPositiveInteger(row.availabilitySlotId);
  const userId = toPositiveInteger(row.userId);
  const slotStartUtc = toDate(row.slotStartUtc);
  const slotEndUtc = toDate(row.slotEndUtc);

  if (!availabilitySlotId || !userId || !slotStartUtc || !slotEndUtc) {
    return null;
  }

  const startLocal = formatUtcInTimeZone(slotStartUtc, timeZone);
  const endLocal = formatUtcInTimeZone(slotEndUtc, timeZone);

  return {
    availabilitySlotId,
    userId,
    slotStartUtc: toIsoString(slotStartUtc),
    slotEndUtc: toIsoString(slotEndUtc),
    localDate: startLocal.date,
    localStartTime: startLocal.time,
    localEndTime: endLocal.time
  };
}

function subtractRangesFromWindow(
  window: InternalAvailabilityWindow,
  ranges: WindowRange[]
): InternalAvailabilityWindow[] {
  let segments: InternalAvailabilityWindow[] = [window];

  for (const range of ranges) {
    const nextSegments: InternalAvailabilityWindow[] = [];

    for (const segment of segments) {
      if (!rangesOverlap(segment.startAtUtc, segment.endAtUtc, range.startAtUtc, range.endAtUtc)) {
        nextSegments.push(segment);
        continue;
      }

      if (segment.startAtUtc < range.startAtUtc) {
        nextSegments.push({
          ...segment,
          startAtUtc: segment.startAtUtc,
          endAtUtc: range.startAtUtc
        });
      }

      if (range.endAtUtc < segment.endAtUtc) {
        nextSegments.push({
          ...segment,
          startAtUtc: range.endAtUtc,
          endAtUtc: segment.endAtUtc
        });
      }
    }

    segments = nextSegments.filter((segment) => segment.startAtUtc < segment.endAtUtc);
    if (segments.length === 0) {
      break;
    }
  }

  return segments;
}

function buildRuleWindows(
  userId: number,
  settings: TutorAvailabilitySetting,
  rules: TutorAvailabilityRule[],
  rangeStartLocal: string,
  rangeEndLocal: string
): InternalAvailabilityWindow[] {
  const windows: InternalAvailabilityWindow[] = [];

  for (const rule of rules) {
    if (!rule.isActive) {
      continue;
    }

    const localStart =
      compareDateOnly(rule.effectiveStartDate, rangeStartLocal) > 0
        ? rule.effectiveStartDate
        : rangeStartLocal;
    const localEnd =
      rule.effectiveEndDate && compareDateOnly(rule.effectiveEndDate, rangeEndLocal) < 0
        ? rule.effectiveEndDate
        : rangeEndLocal;

    if (compareDateOnly(localStart, localEnd) > 0) {
      continue;
    }

    let currentDate = localStart;
    while (compareDateOnly(currentDate, localEnd) <= 0) {
      if (doesRuleOccurOnDate(rule, currentDate)) {
        const startAtUtc = localDateTimeToUtc(currentDate, rule.startTimeLocal, settings.timeZone);
        const endAtUtc = localDateTimeToUtc(currentDate, rule.endTimeLocal, settings.timeZone);

        if (startAtUtc < endAtUtc) {
          windows.push({
            userId,
            sourceKind: "R",
            sourceId: rule.availabilityRuleId,
            bookingMode: rule.bookingMode,
            startAtUtc,
            endAtUtc
          });
        }
      }

      currentDate = addDaysToDateOnly(currentDate, 1);
    }
  }

  return windows.sort((left, right) => left.startAtUtc.getTime() - right.startAtUtc.getTime());
}

function buildBlockWindows(
  userId: number,
  settings: TutorAvailabilitySetting,
  blocks: InternalBlock[],
  rangeStartLocal: string,
  rangeEndLocal: string
): InternalAvailabilityWindow[] {
  return blocks
    .reduce<InternalAvailabilityWindow[]>((windows, block) => {
      const localStart = formatUtcInTimeZone(block.startAtUtc, settings.timeZone).date;
      if (
        compareDateOnly(localStart, rangeStartLocal) < 0 ||
        compareDateOnly(localStart, rangeEndLocal) > 0
      ) {
        return windows;
      }

      windows.push({
        userId,
        sourceKind: "B" as const,
        sourceId: block.availabilityBlockId,
        bookingMode: "direct" as const,
        startAtUtc: block.startAtUtc,
        endAtUtc: block.endAtUtc
      });

      return windows;
    }, [])
    .sort((left, right) => left.startAtUtc.getTime() - right.startAtUtc.getTime());
}

function applyBlockedRanges(
  windows: InternalAvailabilityWindow[],
  ranges: WindowRange[]
): InternalAvailabilityWindow[] {
  const filteredRanges = ranges
    .filter((range) => range.startAtUtc < range.endAtUtc)
    .sort((left, right) => left.startAtUtc.getTime() - right.startAtUtc.getTime());

  return windows.flatMap((window) => subtractRangesFromWindow(window, filteredRanges));
}

function buildAvailabilityWindowsForRange(input: {
  userId: number;
  settings: TutorAvailabilitySetting;
  rules: TutorAvailabilityRule[];
  blocks: InternalBlock[];
  overrides: InternalOverride[];
  bookings: InternalBooking[];
  rangeStartLocal: string;
  rangeEndLocal: string;
}): InternalAvailabilityWindow[] {
  const rawWindows = [
    ...buildRuleWindows(input.userId, input.settings, input.rules, input.rangeStartLocal, input.rangeEndLocal),
    ...buildBlockWindows(input.userId, input.settings, input.blocks, input.rangeStartLocal, input.rangeEndLocal)
  ].sort((left, right) => left.startAtUtc.getTime() - right.startAtUtc.getTime());

  const overrideRanges = input.overrides.map((override) => ({
    startAtUtc: override.startAtUtc,
    endAtUtc: override.endAtUtc
  }));
  const bookingRanges = input.bookings.map((booking) => ({
    startAtUtc: booking.bookedStartUtc,
    endAtUtc: booking.bookedEndUtc
  }));

  return applyBlockedRanges(applyBlockedRanges(rawWindows, overrideRanges), bookingRanges).filter(
    (window) => window.startAtUtc < window.endAtUtc
  );
}

function buildDisplayAvailabilitySegmentsForWindow(
  window: InternalAvailabilityWindow,
  ranges: WindowRange[]
): InternalDisplayAvailabilityWindow[] {
  const boundaries = new Set<number>([window.startAtUtc.getTime(), window.endAtUtc.getTime()]);

  for (const range of ranges) {
    if (!rangesOverlap(window.startAtUtc, window.endAtUtc, range.startAtUtc, range.endAtUtc)) {
      continue;
    }

    const overlapStart =
      range.startAtUtc > window.startAtUtc ? range.startAtUtc : window.startAtUtc;
    const overlapEnd = range.endAtUtc < window.endAtUtc ? range.endAtUtc : window.endAtUtc;

    if (overlapStart < overlapEnd) {
      boundaries.add(overlapStart.getTime());
      boundaries.add(overlapEnd.getTime());
    }
  }

  const sortedBoundaries = [...boundaries].sort((left, right) => left - right);
  const segments: InternalDisplayAvailabilityWindow[] = [];

  for (let index = 0; index < sortedBoundaries.length - 1; index += 1) {
    const startAtUtc = new Date(sortedBoundaries[index]!);
    const endAtUtc = new Date(sortedBoundaries[index + 1]!);

    if (startAtUtc >= endAtUtc) {
      continue;
    }

    const isBlocked = ranges.some((range) =>
      rangesOverlap(startAtUtc, endAtUtc, range.startAtUtc, range.endAtUtc)
    );

    segments.push({
      ...window,
      startAtUtc,
      endAtUtc,
      displayState: isBlocked ? "blocked" : "available"
    });
  }

  return segments;
}

function buildDisplayAvailabilityWindowsForRange(input: {
  userId: number;
  settings: TutorAvailabilitySetting;
  rules: TutorAvailabilityRule[];
  blocks: InternalBlock[];
  overrides: InternalOverride[];
  bookings: InternalBooking[];
  rangeStartLocal: string;
  rangeEndLocal: string;
}): InternalDisplayAvailabilityWindow[] {
  const rawWindows = [
    ...buildRuleWindows(input.userId, input.settings, input.rules, input.rangeStartLocal, input.rangeEndLocal),
    ...buildBlockWindows(input.userId, input.settings, input.blocks, input.rangeStartLocal, input.rangeEndLocal)
  ].sort((left, right) => left.startAtUtc.getTime() - right.startAtUtc.getTime());

  const bookingRanges = input.bookings.map((booking) => ({
    startAtUtc: booking.bookedStartUtc,
    endAtUtc: booking.bookedEndUtc
  }));
  const overrideRanges = input.overrides.map((override) => ({
    startAtUtc: override.startAtUtc,
    endAtUtc: override.endAtUtc
  }));

  return applyBlockedRanges(rawWindows, bookingRanges)
    .flatMap((window) => buildDisplayAvailabilitySegmentsForWindow(window, overrideRanges))
    .filter((window) => window.startAtUtc < window.endAtUtc);
}

function buildDesiredSlotsFromWindows(
  settings: TutorAvailabilitySetting,
  windows: InternalAvailabilityWindow[]
): DesiredSlot[] {
  const now = new Date();
  const slots = new Map<string, DesiredSlot>();

  for (const window of windows) {
    if (window.bookingMode !== "direct") {
      continue;
    }

    for (
      let slotStart = new Date(window.startAtUtc.getTime());
      addMinutes(slotStart, settings.slotDurationMinutes) <= window.endAtUtc;
      slotStart = addMinutes(slotStart, settings.slotDurationMinutes)
    ) {
      const slotEnd = addMinutes(slotStart, settings.slotDurationMinutes);
      if (slotStart <= now) {
        continue;
      }

      const key = slotStart.toISOString();
      if (slots.has(key)) {
        continue;
      }

      slots.set(key, {
        userId: window.userId,
        slotStartUtc: slotStart,
        slotEndUtc: slotEnd,
        slotDateLocal: formatUtcInTimeZone(slotStart, settings.timeZone).date,
        timeZone: settings.timeZone,
        sourceKind: window.sourceKind,
        sourceId: window.sourceId
      });
    }
  }

  return [...slots.values()].sort((left, right) => left.slotStartUtc.getTime() - right.slotStartUtc.getTime());
}

export async function syncTutorAvailabilitySlots(userId: number): Promise<void> {
  const [settings, rules, blocks, overrides] = await Promise.all([
    getAvailabilitySetting(userId),
    getAvailabilityRules(userId),
    getAvailabilityBlocksRaw(userId),
    getAvailabilityOverridesRaw(userId)
  ]);

  const todayLocal = getCurrentDateInTimeZone(settings.timeZone);
  const rangeEndLocal = addDaysToDateOnly(todayLocal, AVAILABILITY_SYNC_DAYS);
  const acceptedRequestOccurrencesByUserId = await getAcceptedBookingRequestOccurrencesByTutorIds({
    tutorUserIds: [userId],
    rangeStartLocal: todayLocal,
    rangeEndLocal,
    timeZoneByTutorUserId: new Map([[userId, settings.timeZone]])
  });
  const requestBookings = (acceptedRequestOccurrencesByUserId.get(userId) ?? []).map((occurrence, index) => ({
    lessonBookingId: occurrence.blockBookingRequestId * -1 - index,
    tutorUserId: occurrence.tutorUserId,
    availabilitySlotId: null,
    bookedStartUtc: occurrence.startAtUtc,
    bookedEndUtc: occurrence.endAtUtc
  }));
  const desiredSlots = buildDesiredSlotsFromWindows(
    settings,
    buildAvailabilityWindowsForRange({
      userId,
      settings,
      rules,
      blocks,
      overrides,
      bookings: requestBookings,
      rangeStartLocal: todayLocal,
      rangeEndLocal
    })
  );

  const rangeStartUtc = localDateTimeToUtc(todayLocal, "00:00", settings.timeZone);
  const rangeEndExclusiveUtc = localDateTimeToUtc(
    addDaysToDateOnly(rangeEndLocal, 1),
    "00:00",
    settings.timeZone
  );

  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    for (const slot of desiredSlots) {
      await connection.execute(
        `
          INSERT INTO user_tutor_availability_slot (
            userId,
            slotStartUtc,
            slotEndUtc,
            slotDateLocal,
            timeZone,
            sourceKind,
            sourceId,
            slotStatus
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'A')
          ON DUPLICATE KEY UPDATE
            slotEndUtc = IF(slotStatus = 'B', slotEndUtc, VALUES(slotEndUtc)),
            slotDateLocal = IF(slotStatus = 'B', slotDateLocal, VALUES(slotDateLocal)),
            timeZone = IF(slotStatus = 'B', timeZone, VALUES(timeZone)),
            sourceKind = IF(slotStatus = 'B', sourceKind, VALUES(sourceKind)),
            sourceId = IF(slotStatus = 'B', sourceId, VALUES(sourceId)),
            updatedAt = CURRENT_TIMESTAMP
        `,
        [
          slot.userId,
          slot.slotStartUtc,
          slot.slotEndUtc,
          slot.slotDateLocal,
          slot.timeZone,
          slot.sourceKind,
          slot.sourceId
        ]
      );
    }

    const desiredSlotStarts = desiredSlots.map((slot) => slot.slotStartUtc);
    if (desiredSlotStarts.length > 0) {
      await connection.execute(
        `
          DELETE FROM user_tutor_availability_slot
          WHERE userId = ?
            AND slotStartUtc >= ?
            AND slotStartUtc < ?
            AND slotStatus = 'A'
            AND slotStartUtc NOT IN (${createPlaceholderList(desiredSlotStarts.length)})
        `,
        [userId, rangeStartUtc, rangeEndExclusiveUtc, ...desiredSlotStarts]
      );
    } else {
      await connection.execute(
        `
          DELETE FROM user_tutor_availability_slot
          WHERE userId = ?
            AND slotStartUtc >= ?
            AND slotStartUtc < ?
            AND slotStatus = 'A'
        `,
        [userId, rangeStartUtc, rangeEndExclusiveUtc]
      );
    }

    await connection.execute(
      `
        DELETE FROM user_tutor_availability_slot
        WHERE userId = ?
          AND slotStatus = 'A'
          AND slotEndUtc < ?
      `,
      [userId, new Date()]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function mergeLocalDayWindows(day: TutorWeeklyAvailabilityDay): TutorWeeklyAvailabilityDay {
  const sortedWindows = [...day.windows].sort((left, right) =>
    left.startTimeLocal.localeCompare(right.startTimeLocal)
  );
  const mergedWindows = sortedWindows.reduce<typeof sortedWindows>((merged, window) => {
    const previous = merged[merged.length - 1];
    if (
      previous &&
      previous.bookingMode === window.bookingMode &&
      previous.displayState === window.displayState &&
      previous.endTimeLocal >= window.startTimeLocal
    ) {
      previous.endTimeLocal =
        previous.endTimeLocal >= window.endTimeLocal ? previous.endTimeLocal : window.endTimeLocal;
      return merged;
    }

    merged.push({ ...window });
    return merged;
  }, []);

  const directWindowCount = mergedWindows.filter(
    (window) => window.displayState === "available" && window.bookingMode === "direct"
  ).length;
  const messageWindowCount = mergedWindows.filter(
    (window) => window.displayState === "available" && window.bookingMode === "message"
  ).length;
  const blockedWindowCount = mergedWindows.filter((window) => window.displayState === "blocked").length;

  return {
    ...day,
    windows: mergedWindows,
    directWindowCount,
    messageWindowCount,
    blockedWindowCount
  };
}

function buildWeeklyAvailabilityViewForUser(input: {
  userId: number;
  settings: TutorAvailabilitySetting;
  rules: TutorAvailabilityRule[];
  blocks: InternalBlock[];
  overrides: InternalOverride[];
  bookings: InternalBooking[];
  selectedDate: string;
}): TutorWeeklyAvailabilityView {
  const weekStartDate = getWeekStartDate(input.selectedDate);
  const weekDates = getWeekDateRange(input.selectedDate);
  const weekEndDate = weekDates[weekDates.length - 1] ?? input.selectedDate;
  const dayMap = new Map<string, TutorWeeklyAvailabilityDay>(
    createWeekDaySkeletons(input.selectedDate).map((day) => [day.localDate, day])
  );

  const windows = buildDisplayAvailabilityWindowsForRange({
    userId: input.userId,
    settings: input.settings,
    rules: input.rules,
    blocks: input.blocks,
    overrides: input.overrides,
    bookings: input.bookings,
    rangeStartLocal: weekStartDate,
    rangeEndLocal: weekEndDate
  });

  for (const window of windows) {
    const localStart = formatUtcInTimeZone(window.startAtUtc, input.settings.timeZone);
    const localEnd = formatUtcInTimeZone(window.endAtUtc, input.settings.timeZone);
    if (localStart.date !== localEnd.date) {
      continue;
    }

    const day = dayMap.get(localStart.date);
    if (!day) {
      continue;
    }

    day.windows.push({
      startTimeLocal: localStart.time,
      endTimeLocal: localEnd.time,
      bookingMode: window.bookingMode,
      displayState: window.displayState
    });
  }

  const days = weekDates.map((dateOnly) => mergeLocalDayWindows(dayMap.get(dateOnly)!));
  const directWindowCount = days.reduce((sum, day) => sum + day.directWindowCount, 0);
  const messageWindowCount = days.reduce((sum, day) => sum + day.messageWindowCount, 0);
  const blockedWindowCount = days.reduce((sum, day) => sum + day.blockedWindowCount, 0);
  const totalWindowCount = days.reduce((sum, day) => sum + day.windows.length, 0);

  let bookingState: TutorWeeklyAvailabilityView["bookingState"] = "unavailable";
  if (directWindowCount > 0 && messageWindowCount > 0) {
    bookingState = "mixed";
  } else if (directWindowCount > 0) {
    bookingState = "direct";
  } else if (messageWindowCount > 0) {
    bookingState = "message-only";
  }

  return {
    timeZone: input.settings.timeZone,
    weekStartDate,
    weekEndDate,
    selectedDate: input.selectedDate,
    totalWindowCount,
    directWindowCount,
    messageWindowCount,
    blockedWindowCount,
    bookingState,
    days
  };
}

async function getAvailabilityModeSummariesByUserIds(
  userIds: number[]
): Promise<Map<number, TutorAvailabilityModeSummary>> {
  const [rulesByUserId, blocksByUserId] = await Promise.all([
    getAvailabilityRulesByUserIds(userIds),
    getAvailabilityBlocksRawByUserIds(userIds)
  ]);

  const summariesByUserId = new Map<number, TutorAvailabilityModeSummary>();

  for (const userId of userIds) {
    const rules = rulesByUserId.get(userId) ?? [];
    const blocks = blocksByUserId.get(userId) ?? [];
    const activeRules = rules.filter((rule) => rule.isActive);

    summariesByUserId.set(userId, {
      hasDirectAvailability:
        activeRules.some((rule) => rule.bookingMode === "direct") || blocks.length > 0,
      hasMessageAvailability: activeRules.some((rule) => rule.bookingMode === "message"),
      activeRuleCount: activeRules.length
    });
  }

  return summariesByUserId;
}

export async function getTutorAvailabilityEditorData(
  userId: number
): Promise<TutorAvailabilityEditorData> {
  await ensureTutorExists(userId);
  await syncTutorAvailabilitySlots(userId);

  const settings = await getAvailabilitySetting(userId);
  const [rules, blocks, overrides, previewSlots] = await Promise.all([
    getAvailabilityRules(userId),
    getAvailabilityBlocksRaw(userId),
    getAvailabilityOverridesRaw(userId),
    getAvailabilitySlots(userId, settings.timeZone, AVAILABILITY_PREVIEW_DAYS)
  ]);

  return {
    settings,
    rules,
    blocks: blocks.map((row) => mapBlockRow(row, settings.timeZone)),
    overrides: overrides.map((row) => mapOverrideRow(row, settings.timeZone)),
    previewSlots
  };
}

export async function getMemberAvailabilityOverridesEditorData(
  userId: number
): Promise<TutorAvailabilityEditorData> {
  const settings = await getAvailabilitySetting(userId);
  const overrides = filterActiveOverrides(await getAvailabilityOverridesRaw(userId), new Date());

  return {
    settings,
    rules: [],
    blocks: [],
    overrides: overrides.map((row) => mapOverrideRow(row, settings.timeZone)),
    previewSlots: []
  };
}

export async function getTutorAvailabilitySummary(
  userId: number
): Promise<TutorAvailabilitySummary> {
  await ensureTutorExists(userId);

  const settings = await getAvailabilitySetting(userId);
  const [rules, blocks, overrides] = await Promise.all([
    getAvailabilityRules(userId),
    getAvailabilityBlocksRaw(userId),
    getAvailabilityOverridesRaw(userId)
  ]);

  return {
    settings,
    ruleCount: rules.filter((rule) => rule.isActive).length,
    blockCount: blocks.length,
    overrideCount: overrides.length
  };
}

export async function getTutorAvailabilityModeSummary(
  userId: number
): Promise<TutorAvailabilityModeSummary> {
  await ensureTutorExists(userId);
  const summariesByUserId = await getAvailabilityModeSummariesByUserIds([userId]);
  return (
    summariesByUserId.get(userId) ?? {
      hasDirectAvailability: false,
      hasMessageAvailability: false,
      activeRuleCount: 0
    }
  );
}

export async function getTutorAvailabilityModeSummaries(
  userIds: number[]
): Promise<Map<number, TutorAvailabilityModeSummary>> {
  const normalizedUserIds = [...new Set(userIds.filter((userId) => Number.isInteger(userId) && userId > 0))];
  if (normalizedUserIds.length === 0) {
    return new Map<number, TutorAvailabilityModeSummary>();
  }

  return getAvailabilityModeSummariesByUserIds(normalizedUserIds);
}

export async function getTutorBookingPageData(userId: number): Promise<TutorBookingPageData> {
  await ensureTutorExists(userId);
  await syncTutorAvailabilitySlots(userId);

  const [settings, modeSummary] = await Promise.all([
    getAvailabilitySetting(userId),
    getTutorAvailabilityModeSummary(userId)
  ]);
  const slots = await getAvailabilitySlots(userId, settings.timeZone, BOOKABLE_AVAILABILITY_DAYS);

  return {
    tutorUserId: userId,
    settings,
    slots,
    bookingAccess: modeSummary.hasDirectAvailability
      ? "direct"
      : modeSummary.hasMessageAvailability
        ? "message-only"
        : "unavailable"
  };
}

export async function getTutorAvailabilityRules(userId: number): Promise<TutorAvailabilityRule[]> {
  await ensureTutorExists(userId);
  return getAvailabilityRules(userId);
}

export async function getTutorAvailabilityBlocks(userId: number): Promise<TutorAvailabilityBlock[]> {
  await ensureTutorExists(userId);
  const settings = await getAvailabilitySetting(userId);
  const blocks = await getAvailabilityBlocksRaw(userId);
  return blocks.map((row) => mapBlockRow(row, settings.timeZone));
}

export async function getTutorAvailabilityOverrides(
  userId: number
): Promise<TutorAvailabilityOverride[]> {
  await ensureTutorExists(userId);
  const settings = await getAvailabilitySetting(userId);
  const overrides = await getAvailabilityOverridesRaw(userId);
  return overrides.map((row) => mapOverrideRow(row, settings.timeZone));
}

export async function getAvailabilityConflictState(userId: number): Promise<{
  settings: TutorAvailabilitySetting;
  rules: TutorAvailabilityRule[];
  blocks: TutorAvailabilityBlock[];
  overrides: TutorAvailabilityOverride[];
}> {
  await ensureTutorExists(userId);
  const settings = await getAvailabilitySetting(userId);
  const [rules, blocks, overrides] = await Promise.all([
    getAvailabilityRules(userId),
    getTutorAvailabilityBlocks(userId),
    getTutorAvailabilityOverrides(userId)
  ]);

  return { settings, rules, blocks, overrides };
}

export async function getTutorWeekAvailabilityViews(
  userIds: number[],
  selectedDate: string
): Promise<Map<number, TutorWeeklyAvailabilityView>> {
  const normalizedUserIds = [...new Set(userIds.filter((userId) => Number.isInteger(userId) && userId > 0))];
  const viewsByUserId = new Map<number, TutorWeeklyAvailabilityView>();

  if (normalizedUserIds.length === 0) {
    return viewsByUserId;
  }

  const [settingsByUserId, rulesByUserId, blocksByUserId, overridesByUserId] =
    await Promise.all([
      getAvailabilitySettingsByUserIds(normalizedUserIds),
      getAvailabilityRulesByUserIds(normalizedUserIds),
      getAvailabilityBlocksRawByUserIds(normalizedUserIds),
      getAvailabilityOverridesRawByUserIds(normalizedUserIds)
    ]);

  let minRangeStartUtc: Date | null = null;
  let maxRangeEndUtc: Date | null = null;

  for (const userId of normalizedUserIds) {
    const settings = settingsByUserId.get(userId) ?? getDefaultAvailabilitySetting(userId);
    const weekStartDate = getWeekStartDate(selectedDate);
    const weekEndExclusiveDate = addDaysToDateOnly(weekStartDate, 7);
    const rangeStartUtc = localDateTimeToUtc(weekStartDate, "00:00", settings.timeZone);
    const rangeEndUtc = localDateTimeToUtc(weekEndExclusiveDate, "00:00", settings.timeZone);

    if (!minRangeStartUtc || rangeStartUtc < minRangeStartUtc) {
      minRangeStartUtc = rangeStartUtc;
    }

    if (!maxRangeEndUtc || rangeEndUtc > maxRangeEndUtc) {
      maxRangeEndUtc = rangeEndUtc;
    }
  }

  const bookingsByUserId = await getLessonBookingsByUserIdsInUtcRange(
    normalizedUserIds,
    minRangeStartUtc ?? new Date(),
    maxRangeEndUtc ?? new Date()
  );
  const acceptedRequestOccurrencesByUserId = await getAcceptedBookingRequestOccurrencesByTutorIds({
    tutorUserIds: normalizedUserIds,
    rangeStartLocal: getWeekStartDate(selectedDate),
    rangeEndLocal: addDaysToDateOnly(getWeekStartDate(selectedDate), 6),
    timeZoneByTutorUserId: new Map(
      normalizedUserIds.map((userId) => [
        userId,
        (settingsByUserId.get(userId) ?? getDefaultAvailabilitySetting(userId)).timeZone
      ])
    )
  });

  for (const userId of normalizedUserIds) {
    const settings = settingsByUserId.get(userId) ?? getDefaultAvailabilitySetting(userId);
    const rules = rulesByUserId.get(userId) ?? [];
    const blocks = blocksByUserId.get(userId) ?? [];
    const overrides = overridesByUserId.get(userId) ?? [];
    const bookings = [
      ...(bookingsByUserId.get(userId) ?? []),
      ...((acceptedRequestOccurrencesByUserId.get(userId) ?? []).map((occurrence, index) => ({
        lessonBookingId: occurrence.blockBookingRequestId * -1 - index,
        tutorUserId: occurrence.tutorUserId,
        availabilitySlotId: null,
        bookedStartUtc: occurrence.startAtUtc,
        bookedEndUtc: occurrence.endAtUtc
      })) satisfies InternalBooking[])
    ];

    viewsByUserId.set(
      userId,
      buildWeeklyAvailabilityViewForUser({
        userId,
        settings,
        rules,
        blocks,
        overrides,
        bookings,
        selectedDate
      })
    );
  }

  return viewsByUserId;
}

export async function getTutorWeekAvailabilityView(
  userId: number,
  selectedDate: string
): Promise<TutorWeeklyAvailabilityView> {
  await ensureTutorExists(userId);
  const viewsByUserId = await getTutorWeekAvailabilityViews([userId], selectedDate);
  return (
    viewsByUserId.get(userId) ?? {
      timeZone: DEFAULT_AVAILABILITY_TIME_ZONE,
      weekStartDate: getWeekStartDate(selectedDate),
      weekEndDate: getWeekDateRange(selectedDate)[6] ?? selectedDate,
      selectedDate,
      totalWindowCount: 0,
      directWindowCount: 0,
      messageWindowCount: 0,
      blockedWindowCount: 0,
      bookingState: "unavailable",
      days: createWeekDaySkeletons(selectedDate)
    }
  );
}

export async function getLessonBookingBySlotId(
  availabilitySlotId: number
): Promise<BookLessonResult | null> {
  const rows = await query<BookingRow>(
    `
      SELECT lessonBookingId, tutorUserId, bookedStartUtc, bookedEndUtc
      FROM user_lesson_booking
      WHERE availabilitySlotId = ?
      LIMIT 1
    `,
    [availabilitySlotId]
  );

  const row = rows[0];
  const lessonBookingId = toPositiveInteger(row?.lessonBookingId);
  const tutorUserId = toPositiveInteger(row?.tutorUserId);
  const bookedStartUtc = toDate(row?.bookedStartUtc);
  const bookedEndUtc = toDate(row?.bookedEndUtc);

  if (!lessonBookingId || !tutorUserId || !bookedStartUtc || !bookedEndUtc) {
    return null;
  }

  return {
    lessonBookingId,
    tutorUserId,
    bookedStartUtc: toIsoString(bookedStartUtc),
    bookedEndUtc: toIsoString(bookedEndUtc)
  };
}
