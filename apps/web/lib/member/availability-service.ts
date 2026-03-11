import "server-only";

import { getPool, query, type DbRow } from "@acme/db";

import type {
  BookLessonResult,
  TutorAvailabilityBlock,
  TutorAvailabilityEditorData,
  TutorAvailabilityOverride,
  TutorAvailabilityRule,
  TutorAvailabilitySetting,
  TutorAvailabilitySlot,
  TutorAvailabilitySummary,
  TutorBookingPageData
} from "@/lib/member/availability-models";
import {
  AVAILABILITY_PREVIEW_DAYS,
  AVAILABILITY_SYNC_DAYS,
  BOOKABLE_AVAILABILITY_DAYS,
  DEFAULT_AVAILABILITY_TIME_ZONE,
  DEFAULT_SLOT_DURATION_MINUTES
} from "@/lib/member/availability-models";
import {
  addDaysToDateOnly,
  addMinutes,
  compareDateOnly,
  formatUtcInTimeZone,
  getCurrentDateInTimeZone,
  getWeekdayForDateOnly,
  localDateTimeToUtc,
  normalizeSlotDurationMinutes,
  normalizeTimeZone,
  rangesOverlap,
  toIsoString
} from "@/lib/member/availability-time";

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
  weekday?: unknown;
  startTimeLocal?: unknown;
  endTimeLocal?: unknown;
  effectiveStartDate?: unknown;
  effectiveEndDate?: unknown;
  isActive?: unknown;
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
  slotDateLocal?: unknown;
  timeZone?: unknown;
  sourceKind?: unknown;
  sourceId?: unknown;
  slotStatus?: unknown;
};

type BookingRow = DbRow & {
  lessonBookingId?: unknown;
  tutorUserId?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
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

type DesiredSlot = {
  userId: number;
  slotStartUtc: Date;
  slotEndUtc: Date;
  slotDateLocal: string;
  timeZone: string;
  sourceKind: "R" | "B";
  sourceId: number;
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

async function getTutorIdentity(userId: number): Promise<{ userId: number; accountType: string | null } | null> {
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

async function getAvailabilitySetting(userId: number): Promise<TutorAvailabilitySetting> {
  const rows = await query<SettingRow>(
    `
      SELECT userId, timeZone, slotDurationMinutes
      FROM user_tutor_availability_setting
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  const row = rows[0];

  return {
    userId,
    timeZone: normalizeTimeZone(toNullableText(row?.timeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE),
    slotDurationMinutes: normalizeSlotDurationMinutes(
      typeof row?.slotDurationMinutes === "number"
        ? row.slotDurationMinutes
        : toPositiveInteger(row?.slotDurationMinutes)
    )
  };
}

async function getAvailabilityRules(userId: number): Promise<TutorAvailabilityRule[]> {
  const rows = await query<RuleRow>(
    `
      SELECT
        availabilityRuleId,
        userId,
        weekday,
        startTimeLocal,
        endTimeLocal,
        effectiveStartDate,
        effectiveEndDate,
        isActive
      FROM user_tutor_availability_rule
      WHERE userId = ?
      ORDER BY isActive DESC, weekday ASC, startTimeLocal ASC, availabilityRuleId ASC
    `,
    [userId]
  );

  return rows
    .map((row) => {
      const availabilityRuleId = toPositiveInteger(row.availabilityRuleId);
      const normalizedUserId = toPositiveInteger(row.userId);
      const weekday = typeof row.weekday === "number" ? row.weekday : Number.parseInt(toText(row.weekday), 10);
      if (
        !availabilityRuleId ||
        !normalizedUserId ||
        !Number.isInteger(weekday) ||
        weekday < 0 ||
        weekday > 6
      ) {
        return null;
      }

      return {
        availabilityRuleId,
        userId: normalizedUserId,
        weekday,
        startTimeLocal: toText(row.startTimeLocal).slice(0, 5),
        endTimeLocal: toText(row.endTimeLocal).slice(0, 5),
        effectiveStartDate: toDateOnly(row.effectiveStartDate),
        effectiveEndDate: toDateOnly(row.effectiveEndDate),
        isActive: toBoolean(row.isActive)
      };
    })
    .filter((row): row is TutorAvailabilityRule => row !== null);
}

async function getAvailabilityBlocksRaw(userId: number): Promise<InternalBlock[]> {
  const rows = await query<BlockRow>(
    `
      SELECT availabilityBlockId, userId, startAtUtc, endAtUtc
      FROM user_tutor_availability_block
      WHERE userId = ?
      ORDER BY startAtUtc ASC, availabilityBlockId ASC
    `,
    [userId]
  );

  return rows
    .map((row) => {
      const availabilityBlockId = toPositiveInteger(row.availabilityBlockId);
      const normalizedUserId = toPositiveInteger(row.userId);
      const startAtUtc = toDate(row.startAtUtc);
      const endAtUtc = toDate(row.endAtUtc);

      if (!availabilityBlockId || !normalizedUserId || !startAtUtc || !endAtUtc) {
        return null;
      }

      return {
        availabilityBlockId,
        userId: normalizedUserId,
        startAtUtc,
        endAtUtc
      };
    })
    .filter((row): row is InternalBlock => row !== null);
}

async function getAvailabilityOverridesRaw(userId: number): Promise<InternalOverride[]> {
  const rows = await query<OverrideRow>(
    `
      SELECT availabilityOverrideId, userId, startAtUtc, endAtUtc, note
      FROM user_tutor_availability_override
      WHERE userId = ?
      ORDER BY startAtUtc ASC, availabilityOverrideId ASC
    `,
    [userId]
  );

  return rows
    .map((row) => {
      const availabilityOverrideId = toPositiveInteger(row.availabilityOverrideId);
      const normalizedUserId = toPositiveInteger(row.userId);
      const startAtUtc = toDate(row.startAtUtc);
      const endAtUtc = toDate(row.endAtUtc);

      if (!availabilityOverrideId || !normalizedUserId || !startAtUtc || !endAtUtc) {
        return null;
      }

      return {
        availabilityOverrideId,
        userId: normalizedUserId,
        startAtUtc,
        endAtUtc,
        note: toNullableText(row.note)
      };
    })
    .filter((row): row is InternalOverride => row !== null);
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

function buildDesiredSlots(
  userId: number,
  settings: TutorAvailabilitySetting,
  rules: TutorAvailabilityRule[],
  blocks: InternalBlock[],
  overrides: InternalOverride[],
  todayLocal: string,
  rangeEndLocal: string
): DesiredSlot[] {
  const now = new Date();
  const slots = new Map<string, DesiredSlot>();

  const overrideRanges = overrides.map((row) => ({
    startAtUtc: row.startAtUtc,
    endAtUtc: row.endAtUtc
  }));

  for (const rule of rules) {
    if (!rule.isActive) {
      continue;
    }

    const effectiveStart = rule.effectiveStartDate ?? todayLocal;
    const effectiveEnd = rule.effectiveEndDate ?? rangeEndLocal;
    const localStart = compareDateOnly(effectiveStart, todayLocal) > 0 ? effectiveStart : todayLocal;
    const localEnd = compareDateOnly(effectiveEnd, rangeEndLocal) < 0 ? effectiveEnd : rangeEndLocal;

    if (compareDateOnly(localStart, localEnd) > 0) {
      continue;
    }

    let currentDate = localStart;
    while (compareDateOnly(currentDate, localEnd) <= 0) {
      if (getWeekdayForDateOnly(currentDate) === rule.weekday) {
        const startAtUtc = localDateTimeToUtc(currentDate, rule.startTimeLocal, settings.timeZone);
        const endAtUtc = localDateTimeToUtc(currentDate, rule.endTimeLocal, settings.timeZone);

        for (
          let slotStart = startAtUtc;
          addMinutes(slotStart, settings.slotDurationMinutes) <= endAtUtc;
          slotStart = addMinutes(slotStart, settings.slotDurationMinutes)
        ) {
          const slotEnd = addMinutes(slotStart, settings.slotDurationMinutes);
          if (slotStart <= now) {
            continue;
          }

          const overlapsOverride = overrideRanges.some((range) =>
            rangesOverlap(slotStart, slotEnd, range.startAtUtc, range.endAtUtc)
          );
          if (overlapsOverride) {
            continue;
          }

          const key = slotStart.toISOString();
          if (!slots.has(key)) {
            slots.set(key, {
              userId,
              slotStartUtc: slotStart,
              slotEndUtc: slotEnd,
              slotDateLocal: currentDate,
              timeZone: settings.timeZone,
              sourceKind: "R",
              sourceId: rule.availabilityRuleId
            });
          }
        }
      }

      currentDate = addDaysToDateOnly(currentDate, 1);
    }
  }

  for (const block of blocks) {
    for (
      let slotStart = new Date(block.startAtUtc.getTime());
      addMinutes(slotStart, settings.slotDurationMinutes) <= block.endAtUtc;
      slotStart = addMinutes(slotStart, settings.slotDurationMinutes)
    ) {
      const slotEnd = addMinutes(slotStart, settings.slotDurationMinutes);
      if (slotStart <= now) {
        continue;
      }

      const overlapsOverride = overrideRanges.some((range) =>
        rangesOverlap(slotStart, slotEnd, range.startAtUtc, range.endAtUtc)
      );
      if (overlapsOverride) {
        continue;
      }

      const local = formatUtcInTimeZone(slotStart, settings.timeZone);
      if (compareDateOnly(local.date, todayLocal) < 0 || compareDateOnly(local.date, rangeEndLocal) > 0) {
        continue;
      }

      const key = slotStart.toISOString();
      if (!slots.has(key)) {
        slots.set(key, {
          userId,
          slotStartUtc: slotStart,
          slotEndUtc: slotEnd,
          slotDateLocal: local.date,
          timeZone: settings.timeZone,
          sourceKind: "B",
          sourceId: block.availabilityBlockId
        });
      }
    }
  }

  return [...slots.values()].sort(
    (left, right) => left.slotStartUtc.getTime() - right.slotStartUtc.getTime()
  );
}

export async function syncTutorAvailabilitySlots(userId: number): Promise<void> {
  const settings = await getAvailabilitySetting(userId);
  const rules = await getAvailabilityRules(userId);
  const blocks = await getAvailabilityBlocksRaw(userId);
  const overrides = await getAvailabilityOverridesRaw(userId);

  const todayLocal = getCurrentDateInTimeZone(settings.timeZone);
  const rangeEndLocal = addDaysToDateOnly(todayLocal, AVAILABILITY_SYNC_DAYS);
  const desiredSlots = buildDesiredSlots(
    userId,
    settings,
    rules,
    blocks,
    overrides,
    todayLocal,
    rangeEndLocal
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
      const placeholders = desiredSlotStarts.map(() => "?").join(", ");
      await connection.execute(
        `
          DELETE FROM user_tutor_availability_slot
          WHERE userId = ?
            AND slotStartUtc >= ?
            AND slotStartUtc < ?
            AND slotStatus = 'A'
            AND slotStartUtc NOT IN (${placeholders})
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
    ruleCount: rules.filter((row) => row.isActive).length,
    blockCount: blocks.length,
    overrideCount: overrides.length
  };
}

export async function getTutorBookingPageData(userId: number): Promise<TutorBookingPageData> {
  await ensureTutorExists(userId);
  await syncTutorAvailabilitySlots(userId);

  const settings = await getAvailabilitySetting(userId);
  const slots = await getAvailabilitySlots(userId, settings.timeZone, BOOKABLE_AVAILABILITY_DAYS);

  return {
    tutorUserId: userId,
    settings,
    slots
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
