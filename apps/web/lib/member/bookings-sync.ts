import "server-only";

import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { DEFAULT_AVAILABILITY_TIME_ZONE } from "@/lib/member/availability-models";
import {
  BOOKING_REQUEST_OPEN_ENDED_HORIZON_DAYS,
  buildBookingRequestOccurrencesForRange,
  fromBookingRequestLessonLocationCode,
  fromBookingRequestRepeatUnitCode,
  type BookingRequestLessonLocation,
  type BookingRequestProposal
} from "@/lib/member/booking-request-shared";
import {
  addDaysToDateOnly,
  localDateTimeToUtc
} from "@/lib/member/availability-time";

type BookingLessonRow = RowDataPacket & {
  lessonBookingId?: unknown;
  bookedStartUtc?: unknown;
  seriesOccurrenceStartUtc?: unknown;
};

type UserNameRow = RowDataPacket & {
  preferredName?: unknown;
  firstname?: unknown;
  lastname?: unknown;
  name?: unknown;
};

type TimeZoneRow = RowDataPacket & {
  timeZone?: unknown;
};

export type AcceptedBookingPersistenceSource = {
  blockBookingRequestId: unknown;
  tutorUserId: unknown;
  requesterUserId: unknown;
  studentUserId?: unknown;
  preferredStartDate: unknown;
  preferredEndDate?: unknown;
  noEndDate?: unknown;
  preferredStartTimeLocal: unknown;
  preferredEndTimeLocal: unknown;
  weekdayMask?: unknown;
  repeatEveryWeeks?: unknown;
  repeatUnit?: unknown;
  lessonLocation?: unknown;
  bookingName?: unknown;
  lessonsGeneratedUntilDate?: unknown;
};

export type AcceptedBookingPersistenceRow = {
  blockBookingRequestId: number;
  tutorUserId: number;
  requesterUserId: number;
  studentUserId: number | null;
  preferredStartDate: string;
  preferredEndDate: string | null;
  noEndDate: boolean;
  preferredStartTimeLocal: string;
  preferredEndTimeLocal: string;
  weekdayMask: number;
  repeatEveryWeeks: number;
  repeatUnit: "days" | "weeks" | null;
  lessonLocation: BookingRequestLessonLocation | null;
  bookingName: string | null;
  lessonsGeneratedUntilDate: string | null;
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

function toNonNegativeInteger(value: unknown): number {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
  }

  return 0;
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
    return value.trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function toNullableText(value: unknown): string | null {
  const text = toText(value);
  return text.length > 0 ? text : null;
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

function toDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }

  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
}

function getLessonOccurrenceStartKey(row: {
  seriesOccurrenceStartUtc?: unknown;
  bookedStartUtc?: unknown;
}): string | null {
  const occurrenceStart = toDate(row.seriesOccurrenceStartUtc) ?? toDate(row.bookedStartUtc);
  return occurrenceStart ? occurrenceStart.toISOString() : null;
}

function getUserDisplayName(row: UserNameRow | null | undefined, fallbackLabel: string): string {
  const preferredName = toNullableText(row?.preferredName);
  if (preferredName) {
    return preferredName;
  }

  const fullName = [toNullableText(row?.firstname), toNullableText(row?.lastname)]
    .filter(Boolean)
    .join(" ")
    .trim();
  if (fullName.length > 0) {
    return fullName;
  }

  return toNullableText(row?.name) ?? fallbackLabel;
}

function mapProposal(row: AcceptedBookingPersistenceRow): BookingRequestProposal {
  return {
    preferredStartDate: row.preferredStartDate,
    preferredEndDate: row.preferredEndDate,
    noEndDate: row.noEndDate,
    preferredStartTimeLocal: row.preferredStartTimeLocal,
    preferredEndTimeLocal: row.preferredEndTimeLocal,
    weekdayMask: row.weekdayMask,
    repeatEveryWeeks: row.repeatEveryWeeks,
    repeatUnit: row.repeatUnit,
    lessonLocation: row.lessonLocation
  };
}

async function loadTutorTimeZone(
  connection: PoolConnection,
  tutorUserId: number
): Promise<string> {
  const [rows] = await connection.query<TimeZoneRow[]>(
    `
      SELECT timeZone
      FROM user_tutor_availability_setting
      WHERE userId = ?
      LIMIT 1
    `,
    [tutorUserId]
  );

  return toNullableText(rows[0]?.timeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;
}

async function loadUserDisplayName(
  connection: PoolConnection,
  userId: number,
  fallbackLabel: string
): Promise<string> {
  const [rows] = await connection.query<UserNameRow[]>(
    `
      SELECT details.preferredName, details.firstname, details.lastname, user.name
      FROM user
      LEFT JOIN user_details details ON details.userId = user.userId
      WHERE user.userId = ?
      LIMIT 1
    `,
    [userId]
  );

  return getUserDisplayName(rows[0], fallbackLabel);
}

async function appendLessonHistory(
  connection: PoolConnection,
  lessonBookingId: number,
  changedByUserId: number,
  note: string
): Promise<void> {
  await connection.execute(
    `
      INSERT INTO user_lesson_booking_history (
        lessonBookingId,
        bookingStatus,
        changedByUserId,
        note
      ) VALUES (?, 'A', ?, ?)
    `,
    [lessonBookingId, changedByUserId, note]
  );
}

export function mapAcceptedBookingPersistenceRow(
  row: AcceptedBookingPersistenceSource
): AcceptedBookingPersistenceRow | null {
  const blockBookingRequestId = toPositiveInteger(row.blockBookingRequestId);
  const tutorUserId = toPositiveInteger(row.tutorUserId);
  const requesterUserId = toPositiveInteger(row.requesterUserId);
  const preferredStartDate = toDateOnly(row.preferredStartDate);
  const preferredStartTimeLocal = toText(row.preferredStartTimeLocal).slice(0, 5);
  const preferredEndTimeLocal = toText(row.preferredEndTimeLocal).slice(0, 5);

  if (
    !blockBookingRequestId ||
    !tutorUserId ||
    !requesterUserId ||
    !preferredStartDate ||
    preferredStartTimeLocal.length !== 5 ||
    preferredEndTimeLocal.length !== 5
  ) {
    return null;
  }

  return {
    blockBookingRequestId,
    tutorUserId,
    requesterUserId,
    studentUserId: toPositiveInteger(row.studentUserId) ?? null,
    preferredStartDate,
    preferredEndDate: toDateOnly(row.preferredEndDate),
    noEndDate: toBoolean(row.noEndDate),
    preferredStartTimeLocal,
    preferredEndTimeLocal,
    weekdayMask: toNonNegativeInteger(row.weekdayMask),
    repeatEveryWeeks: Math.max(1, toPositiveInteger(row.repeatEveryWeeks) ?? 1),
    repeatUnit: fromBookingRequestRepeatUnitCode(row.repeatUnit),
    lessonLocation: fromBookingRequestLessonLocationCode(row.lessonLocation),
    bookingName: toNullableText(row.bookingName),
    lessonsGeneratedUntilDate: toDateOnly(row.lessonsGeneratedUntilDate)
  };
}

export function getAcceptedBookingGenerationEndDate(
  row: AcceptedBookingPersistenceRow
): string {
  if (!row.noEndDate) {
    return row.preferredEndDate ?? row.preferredStartDate;
  }

  return addDaysToDateOnly(row.preferredStartDate, BOOKING_REQUEST_OPEN_ENDED_HORIZON_DAYS);
}

export async function getAcceptedBookingDefaultName(
  connection: PoolConnection,
  row: AcceptedBookingPersistenceRow
): Promise<string> {
  if (row.bookingName) {
    return row.bookingName;
  }

  const nameUserId = row.studentUserId ?? row.requesterUserId;
  const displayName = await loadUserDisplayName(
    connection,
    nameUserId,
    `Student ${row.blockBookingRequestId}`
  );

  return displayName.length >= 2 ? displayName.slice(0, 50) : `Student ${row.blockBookingRequestId}`;
}

export async function syncAcceptedBookingLessons(
  connection: PoolConnection,
  params: {
    booking: AcceptedBookingPersistenceRow;
    actorUserId: number;
    generateUntilDate: string;
  }
): Promise<{ generatedCount: number; timeZone: string }> {
  const timeZone = await loadTutorTimeZone(connection, params.booking.tutorUserId);
  const proposal = mapProposal(params.booking);
  const occurrences = buildBookingRequestOccurrencesForRange({
    proposal,
    timeZone,
    rangeStartLocal: params.booking.preferredStartDate,
    rangeEndLocal: params.generateUntilDate
  });

  const [existingRows] = await connection.query<BookingLessonRow[]>(
    `
      SELECT lessonBookingId, bookedStartUtc, seriesOccurrenceStartUtc
      FROM user_lesson_booking
      WHERE blockBookingRequestId = ?
      ORDER BY bookedStartUtc ASC, lessonBookingId ASC
    `,
    [params.booking.blockBookingRequestId]
  );

  const existingStarts = new Set(
    existingRows
      .map((row) => getLessonOccurrenceStartKey(row))
      .filter((value): value is string => value !== null)
  );

  let generatedCount = 0;

  for (const occurrence of occurrences) {
    const startKey = occurrence.startAtUtc.toISOString();
    if (existingStarts.has(startKey)) {
      continue;
    }

    const [result] = await connection.execute<ResultSetHeader>(
      `
        INSERT INTO user_lesson_booking (
          availabilitySlotId,
          blockBookingRequestId,
          tutorUserId,
          requesterUserId,
          studentUserId,
          bookingStatus,
          seriesOccurrenceStartUtc,
          bookedStartUtc,
          bookedEndUtc,
          note
        ) VALUES (?, ?, ?, ?, ?, 'A', ?, ?, ?, NULL)
      `,
      [
        null,
        params.booking.blockBookingRequestId,
        params.booking.tutorUserId,
        params.booking.requesterUserId,
        params.booking.studentUserId,
        occurrence.startAtUtc,
        occurrence.startAtUtc,
        occurrence.endAtUtc
      ]
    );

    const lessonBookingId = toPositiveInteger(result.insertId);
    if (lessonBookingId) {
      await appendLessonHistory(
        connection,
        lessonBookingId,
        params.actorUserId,
        "Lesson created from accepted booking."
      );
    }

    existingStarts.add(startKey);
    generatedCount += 1;
  }

  return {
    generatedCount,
    timeZone
  };
}

export async function deleteAcceptedBookingLessonsAfterDate(
  connection: PoolConnection,
  params: {
    booking: AcceptedBookingPersistenceRow;
    timeZone: string;
    lastLessonDate: string;
  }
): Promise<number> {
  const deleteFromUtc = localDateTimeToUtc(
    addDaysToDateOnly(params.lastLessonDate, 1),
    "00:00",
    params.timeZone
  );

  const [rows] = await connection.query<BookingLessonRow[]>(
    `
      SELECT lessonBookingId
      FROM user_lesson_booking
      WHERE blockBookingRequestId = ?
        AND bookedStartUtc >= ?
    `,
    [params.booking.blockBookingRequestId, deleteFromUtc]
  );

  const lessonBookingIds = rows
    .map((row) => toPositiveInteger(row.lessonBookingId))
    .filter((value): value is number => value !== null);

  if (lessonBookingIds.length === 0) {
    return 0;
  }

  await connection.execute(
    `
      DELETE FROM user_lesson_booking
      WHERE lessonBookingId IN (${lessonBookingIds.map(() => "?").join(", ")})
    `,
    lessonBookingIds
  );

  return lessonBookingIds.length;
}
