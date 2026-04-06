import "server-only";

import { getPool, query, type DbRow } from "@acme/db";
import type { PoolConnection, ResultSetHeader } from "mysql2/promise";

import {
  addDaysToDateOnly,
  compareDateOnly,
  formatUtcInTimeZone,
  getCurrentDateInTimeZone,
  localDateTimeToUtc,
  minutesBetweenTimes,
  parseDateOnly,
  parseTimeLocal,
  rangesOverlap
} from "@/lib/member/availability-time";
import { DEFAULT_AVAILABILITY_TIME_ZONE } from "@/lib/member/availability-models";
import {
  getWeekStartDate,
  getWeekdayLabel,
  weekdayMaskFromWeekdays
} from "@/lib/member/availability-rules";
import {
  buildBookingRequestOccurrencesForRange,
  fromBookingRequestLessonLocationCode,
  fromBookingRequestRepeatUnitCode,
  fromBookingRequestStatusCode,
  type BookingRequestProposal
} from "@/lib/member/booking-request-shared";
import { ensureMemberBookingMaterializedForUser } from "@/lib/member/bookings-service";
import {
  getAcceptedBookingGenerationEndDate,
  mapAcceptedBookingPersistenceRow,
  type AcceptedBookingPersistenceRow,
  type AcceptedBookingPersistenceSource
} from "@/lib/member/bookings-sync";
import { sendMailMessageForUser } from "@/lib/mail/service";
import {
  memberBookingRoute,
  memberScheduleRoute
} from "@/lib/member/profile-routes";

export type MemberDiaryView = "day" | "week" | "month";

type AcceptedRequestIdRow = DbRow & {
  blockBookingRequestId?: unknown;
};

type DiaryLessonRow = DbRow & {
  lessonBookingId?: unknown;
  availabilitySlotId?: unknown;
  blockBookingRequestId?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  studentUserId?: unknown;
  bookingStatus?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
  note?: unknown;
  cancelledAt?: unknown;
  cancelReason?: unknown;
  bookingName?: unknown;
  requestNoEndDate?: unknown;
  requestRepeatUnit?: unknown;
  requestPreferredEndDate?: unknown;
  requestPreferredStartDate?: unknown;
  requestPreferredStartTimeLocal?: unknown;
  requestPreferredEndTimeLocal?: unknown;
  requestWeekdayMask?: unknown;
  requestRepeatEveryWeeks?: unknown;
  requestLessonsGeneratedUntilDate?: unknown;
  requestLessonLocation?: unknown;
  tutorTimeZone?: unknown;
  tutorPreferredName?: unknown;
  tutorFirstname?: unknown;
  tutorLastname?: unknown;
  tutorName?: unknown;
  requesterPreferredName?: unknown;
  requesterFirstname?: unknown;
  requesterLastname?: unknown;
  requesterName?: unknown;
};

type LessonActionRow = DbRow & {
  lessonBookingId?: unknown;
  availabilitySlotId?: unknown;
  blockBookingRequestId?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  studentUserId?: unknown;
  bookingStatus?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
  cancelledAt?: unknown;
  bookingName?: unknown;
  requestBookingStatus?: unknown;
  requestNoEndDate?: unknown;
  requestRepeatUnit?: unknown;
  requestPreferredEndDate?: unknown;
  requestPreferredStartDate?: unknown;
  requestPreferredStartTimeLocal?: unknown;
  requestPreferredEndTimeLocal?: unknown;
  requestWeekdayMask?: unknown;
  requestRepeatEveryWeeks?: unknown;
  requestLessonsGeneratedUntilDate?: unknown;
  requestLessonLocation?: unknown;
  tutorTimeZone?: unknown;
};

type BookingActionRow = DbRow & {
  blockBookingRequestId?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  studentUserId?: unknown;
  bookingStatus?: unknown;
  preferredStartDate?: unknown;
  preferredEndDate?: unknown;
  noEndDate?: unknown;
  preferredStartTimeLocal?: unknown;
  preferredEndTimeLocal?: unknown;
  weekdayMask?: unknown;
  repeatEveryWeeks?: unknown;
  repeatUnit?: unknown;
  bookingName?: unknown;
  lessonsGeneratedUntilDate?: unknown;
  tutorTimeZone?: unknown;
};

type ExistingLessonRow = DbRow & {
  lessonBookingId?: unknown;
  availabilitySlotId?: unknown;
  seriesOccurrenceStartUtc?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
};

type LessonConflict = {
  lessonBookingId: number;
  startAtUtc: Date;
  endAtUtc: Date;
};

type LessonOccurrence = {
  startAtUtc: Date;
  endAtUtc: Date;
};

type LessonParticipantRow = {
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  studentUserId?: unknown;
};

export type MemberDiaryCalendarEntry = {
  entryId: string;
  lessonBookingId: number;
  bookingId: number | null;
  repeatUnit: "days" | "weeks" | null;
  localDate: string;
  dateLabel: string;
  weekdayLabel: string;
  startTimeLocal: string;
  endTimeLocal: string;
  startMinutes: number;
  endMinutes: number;
  title: string;
  counterpartName: string;
  sourceLabel: string;
  note: string | null;
  detailsHref: string | null;
  detailsLabel: string | null;
  connectHref: string | null;
  canMoveSeries: boolean;
  canSetLastLesson: boolean;
  canConnect: boolean;
};

export type MemberDiaryCalendarDay = {
  localDate: string;
  dateLabel: string;
  weekdayLabel: string;
  dayOfMonthLabel: string;
  isCurrentDay: boolean;
  isInSelectedMonth: boolean;
  entries: MemberDiaryCalendarEntry[];
};

export type MemberDiaryCalendarData = {
  view: MemberDiaryView;
  selectedDate: string;
  currentDate: string;
  rangeStartDate: string;
  rangeEndDate: string;
  headerLabel: string;
  totalEntryCount: number;
  days: MemberDiaryCalendarDay[];
  timeSlotStartHour: number;
  timeSlotEndHour: number;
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

function getLessonOccurrenceStartKey(row: {
  seriesOccurrenceStartUtc?: unknown;
  bookedStartUtc?: unknown;
}): string | null {
  const occurrenceStart = toDate(row.seriesOccurrenceStartUtc) ?? toDate(row.bookedStartUtc);
  return occurrenceStart ? occurrenceStart.toISOString() : null;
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

function formatDateOnlyLabel(localDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${localDate}T00:00:00Z`));
}

function formatWeekdayLabel(localDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    timeZone: "UTC"
  }).format(new Date(`${localDate}T00:00:00Z`));
}

function formatMonthLabel(localDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${localDate}T00:00:00Z`));
}

function formatWeekRangeLabel(rangeStartDate: string, rangeEndDate: string): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });

  return `${formatter.format(new Date(`${rangeStartDate}T00:00:00Z`))} - ${formatter.format(new Date(`${rangeEndDate}T00:00:00Z`))}`;
}

function formatDayLabel(localDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${localDate}T00:00:00Z`));
}

function formatDateTimeForMessage(localDate: string, startTimeLocal: string, endTimeLocal: string): string {
  return `${formatDateOnlyLabel(localDate)} ${startTimeLocal} - ${endTimeLocal}`;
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

  return toNullableText(fallbackName) ?? fallbackLabel;
}

function getMonthStartDate(value: string): string {
  const parsed = parseDateOnly(value);
  if (!parsed) {
    throw new Error("Invalid date value.");
  }

  return `${parsed.year}-${String(parsed.month).padStart(2, "0")}-01`;
}

function getMonthEndDate(value: string): string {
  const parsed = parseDateOnly(value);
  if (!parsed) {
    throw new Error("Invalid date value.");
  }

  const lastDay = new Date(Date.UTC(parsed.year, parsed.month, 0));
  return lastDay.toISOString().slice(0, 10);
}

function getMonthGridStartDate(value: string): string {
  return getWeekStartDate(getMonthStartDate(value));
}

function getMonthGridEndDate(value: string): string {
  return addDaysToDateOnly(getWeekStartDate(getMonthEndDate(value)), 6);
}

function listDateRange(rangeStartDate: string, rangeEndDate: string): string[] {
  const dates: string[] = [];
  let cursor = rangeStartDate;

  while (compareDateOnly(cursor, rangeEndDate) <= 0) {
    dates.push(cursor);
    cursor = addDaysToDateOnly(cursor, 1);
  }

  return dates;
}

function timeToMinutes(value: string): number {
  const parsed = parseTimeLocal(value);
  if (!parsed) {
    return 0;
  }

  return parsed.hour * 60 + parsed.minute;
}

function buildBookingProposal(booking: AcceptedBookingPersistenceRow): BookingRequestProposal {
  return {
    preferredStartDate: booking.preferredStartDate,
    preferredEndDate: booking.preferredEndDate,
    noEndDate: booking.noEndDate,
    preferredStartTimeLocal: booking.preferredStartTimeLocal,
    preferredEndTimeLocal: booking.preferredEndTimeLocal,
    weekdayMask: booking.weekdayMask,
    repeatEveryWeeks: booking.repeatEveryWeeks,
    repeatUnit: booking.repeatUnit,
    lessonLocation: booking.lessonLocation
  };
}

function getLessonTitle(row: { bookingName?: unknown }, fallbackId: number | null): string {
  return toNullableText(row.bookingName) ?? (fallbackId ? `Student ${fallbackId}` : "Lesson booking");
}

function isActorParticipant(row: LessonParticipantRow | null | undefined, actorUserId: number): boolean {
  const tutorUserId = toPositiveInteger(row?.tutorUserId);
  const requesterUserId = toPositiveInteger(row?.requesterUserId);
  const studentUserId = toPositiveInteger(row?.studentUserId);

  return tutorUserId === actorUserId || requesterUserId === actorUserId || studentUserId === actorUserId;
}

function getCounterpartUserId(row: LessonParticipantRow, actorUserId: number): number {
  const tutorUserId = toPositiveInteger(row.tutorUserId);
  const requesterUserId = toPositiveInteger(row.requesterUserId);

  if (!tutorUserId || !requesterUserId) {
    throw new Error("Lesson participants could not be found.");
  }

  return tutorUserId === actorUserId ? requesterUserId : tutorUserId;
}

async function appendLessonHistory(
  connection: PoolConnection,
  lessonBookingId: number,
  changedByUserId: number,
  bookingStatus: string,
  note: string
): Promise<void> {
  await connection.execute(
    `
      INSERT INTO user_lesson_booking_history (
        lessonBookingId,
        bookingStatus,
        changedByUserId,
        note
      ) VALUES (?, ?, ?, ?)
    `,
    [lessonBookingId, bookingStatus, changedByUserId, note]
  );
}

async function reopenAvailabilitySlot(
  connection: PoolConnection,
  availabilitySlotId: number | null
): Promise<void> {
  if (!availabilitySlotId) {
    return;
  }

  await connection.execute(
    `
      UPDATE user_tutor_availability_slot
      SET slotStatus = 'A',
          updatedAt = CURRENT_TIMESTAMP
      WHERE availabilitySlotId = ?
    `,
    [availabilitySlotId]
  );
}

async function loadAcceptedBookingIdsForRange(
  userId: number,
  rangeStartDate: string,
  rangeEndDate: string
): Promise<number[]> {
  const rows = await query<AcceptedRequestIdRow>(
    `
      SELECT blockBookingRequestId
      FROM user_block_booking_request
      WHERE bookingStatus = 'A'
        AND (tutorUserId = ? OR requesterUserId = ? OR studentUserId = ?)
        AND preferredStartDate <= ?
        AND (
          noEndDate = 1
          OR preferredEndDate IS NULL
          OR preferredEndDate >= ?
        )
      ORDER BY blockBookingRequestId ASC
    `,
    [userId, userId, userId, rangeEndDate, rangeStartDate]
  );

  return rows
    .map((row) => toPositiveInteger(row.blockBookingRequestId))
    .filter((value): value is number => value !== null);
}

async function materializeAcceptedBookingsForRange(
  userId: number,
  rangeStartDate: string,
  rangeEndDate: string
): Promise<void> {
  const bookingIds = await loadAcceptedBookingIdsForRange(userId, rangeStartDate, rangeEndDate);

  for (const bookingId of bookingIds) {
    await ensureMemberBookingMaterializedForUser(userId, bookingId);
  }
}

async function loadDiaryLessonRows(
  userId: number,
  rangeStartDate: string,
  rangeEndDate: string
): Promise<DiaryLessonRow[]> {
  const rangeStartUtc = new Date(`${addDaysToDateOnly(rangeStartDate, -1)}T00:00:00Z`);
  const rangeEndUtc = new Date(`${addDaysToDateOnly(rangeEndDate, 2)}T00:00:00Z`);

  return query<DiaryLessonRow>(
    `
      SELECT
        booking.lessonBookingId,
        booking.availabilitySlotId,
        booking.blockBookingRequestId,
        booking.tutorUserId,
        booking.requesterUserId,
        booking.studentUserId,
        booking.bookingStatus,
        booking.bookedStartUtc,
        booking.bookedEndUtc,
        booking.note,
        booking.cancelledAt,
        booking.cancelReason,
        request.bookingName,
        request.noEndDate AS requestNoEndDate,
        request.repeatUnit AS requestRepeatUnit,
        request.preferredEndDate AS requestPreferredEndDate,
        request.preferredStartDate AS requestPreferredStartDate,
        request.preferredStartTimeLocal AS requestPreferredStartTimeLocal,
        request.preferredEndTimeLocal AS requestPreferredEndTimeLocal,
        request.weekdayMask AS requestWeekdayMask,
        request.repeatEveryWeeks AS requestRepeatEveryWeeks,
        request.lessonsGeneratedUntilDate AS requestLessonsGeneratedUntilDate,
        request.lessonLocation AS requestLessonLocation,
        settings.timeZone AS tutorTimeZone,
        tutorDetails.preferredName AS tutorPreferredName,
        tutorDetails.firstname AS tutorFirstname,
        tutorDetails.lastname AS tutorLastname,
        tutor.name AS tutorName,
        requesterDetails.preferredName AS requesterPreferredName,
        requesterDetails.firstname AS requesterFirstname,
        requesterDetails.lastname AS requesterLastname,
        requester.name AS requesterName
      FROM user_lesson_booking booking
      INNER JOIN user tutor ON tutor.userId = booking.tutorUserId
      LEFT JOIN user_details tutorDetails ON tutorDetails.userId = tutor.userId
      INNER JOIN user requester ON requester.userId = booking.requesterUserId
      LEFT JOIN user_details requesterDetails ON requesterDetails.userId = requester.userId
      LEFT JOIN user_tutor_availability_setting settings ON settings.userId = booking.tutorUserId
      LEFT JOIN user_block_booking_request request ON request.blockBookingRequestId = booking.blockBookingRequestId
      WHERE booking.cancelledAt IS NULL
        AND (booking.tutorUserId = ? OR booking.requesterUserId = ? OR booking.studentUserId = ?)
        AND booking.bookedEndUtc > ?
        AND booking.bookedStartUtc < ?
      ORDER BY booking.bookedStartUtc ASC, booking.lessonBookingId ASC
    `,
    [userId, userId, userId, rangeStartUtc, rangeEndUtc]
  );
}

async function loadLessonActionRow(
  connection: PoolConnection,
  lessonBookingId: number
): Promise<LessonActionRow | null> {
  const [rows] = await connection.query<LessonActionRow[]>(
    `
      SELECT
        lesson.lessonBookingId,
        lesson.availabilitySlotId,
        lesson.blockBookingRequestId,
        lesson.tutorUserId,
        lesson.requesterUserId,
        lesson.studentUserId,
        lesson.bookingStatus,
        lesson.bookedStartUtc,
        lesson.bookedEndUtc,
        lesson.cancelledAt,
        request.bookingStatus AS requestBookingStatus,
        request.bookingName,
        request.noEndDate AS requestNoEndDate,
        request.repeatUnit AS requestRepeatUnit,
        request.preferredEndDate AS requestPreferredEndDate,
        request.preferredStartDate AS requestPreferredStartDate,
        request.preferredStartTimeLocal AS requestPreferredStartTimeLocal,
        request.preferredEndTimeLocal AS requestPreferredEndTimeLocal,
        request.weekdayMask AS requestWeekdayMask,
        request.repeatEveryWeeks AS requestRepeatEveryWeeks,
        request.lessonsGeneratedUntilDate AS requestLessonsGeneratedUntilDate,
        settings.timeZone AS tutorTimeZone
      FROM user_lesson_booking lesson
      LEFT JOIN user_block_booking_request request
        ON request.blockBookingRequestId = lesson.blockBookingRequestId
      LEFT JOIN user_tutor_availability_setting settings
        ON settings.userId = lesson.tutorUserId
      WHERE lesson.lessonBookingId = ?
      LIMIT 1
      FOR UPDATE
    `,
    [lessonBookingId]
  );

  return rows[0] ?? null;
}

async function loadBookingActionRow(
  connection: PoolConnection,
  bookingId: number
): Promise<BookingActionRow | null> {
  const [rows] = await connection.query<BookingActionRow[]>(
    `
      SELECT
        request.blockBookingRequestId,
        request.tutorUserId,
        request.requesterUserId,
        request.studentUserId,
        request.bookingStatus,
        request.preferredStartDate,
        request.preferredEndDate,
        request.noEndDate,
        request.preferredStartTimeLocal,
        request.preferredEndTimeLocal,
        request.weekdayMask,
        request.repeatEveryWeeks,
        request.repeatUnit,
        request.bookingName,
        request.lessonsGeneratedUntilDate,
        settings.timeZone AS tutorTimeZone
      FROM user_block_booking_request request
      LEFT JOIN user_tutor_availability_setting settings ON settings.userId = request.tutorUserId
      WHERE request.blockBookingRequestId = ?
      LIMIT 1
      FOR UPDATE
    `,
    [bookingId]
  );

  return rows[0] ?? null;
}

function ensureLessonParticipant(
  row: LessonActionRow | null | undefined,
  actorUserId: number
): LessonActionRow {
  const lessonBookingId = toPositiveInteger(row?.lessonBookingId);

  if (!row || !lessonBookingId) {
    throw new Error("Lesson could not be found.");
  }

  if (!isActorParticipant(row, actorUserId)) {
    throw new Error("You do not have access to this lesson.");
  }

  if (toDate(row.cancelledAt) !== null) {
    throw new Error("This lesson has already been cancelled.");
  }

  return row;
}

function ensureBookingParticipant(
  row: BookingActionRow | null | undefined,
  actorUserId: number
): BookingActionRow {
  const bookingId = toPositiveInteger(row?.blockBookingRequestId);

  if (!row || !bookingId) {
    throw new Error("Booking could not be found.");
  }

  if (!isActorParticipant(row, actorUserId)) {
    throw new Error("You do not have access to this booking.");
  }

  if (fromBookingRequestStatusCode(row.bookingStatus) !== "accepted") {
    throw new Error("Only confirmed bookings can be changed here.");
  }

  return row;
}

async function loadConflictingLessons(
  connection: PoolConnection,
  params: {
    tutorUserId: number;
    requesterUserId: number;
    studentUserId: number | null;
    rangeStartUtc: Date;
    rangeEndUtc: Date;
    excludeLessonIds?: number[];
  }
): Promise<LessonConflict[]> {
  const excludeLessonIds = params.excludeLessonIds ?? [];
  const excludeClause =
    excludeLessonIds.length > 0
      ? ` AND lessonBookingId NOT IN (${excludeLessonIds.map(() => "?").join(", ")})`
      : "";

  const [rows] = await connection.query<ExistingLessonRow[]>(
    `
      SELECT lessonBookingId, bookedStartUtc, bookedEndUtc
      FROM user_lesson_booking
      WHERE cancelledAt IS NULL
        AND bookedEndUtc > ?
        AND bookedStartUtc < ?
        AND (
          tutorUserId = ?
          OR requesterUserId = ?
          OR studentUserId = ?
        )
        ${excludeClause}
      ORDER BY bookedStartUtc ASC, lessonBookingId ASC
    `,
    [
      params.rangeStartUtc,
      params.rangeEndUtc,
      params.tutorUserId,
      params.requesterUserId,
      params.studentUserId ?? 0,
      ...excludeLessonIds
    ]
  );

  return rows
    .map((row) => {
      const lessonBookingId = toPositiveInteger(row.lessonBookingId);
      const startAtUtc = toDate(row.bookedStartUtc);
      const endAtUtc = toDate(row.bookedEndUtc);

      if (!lessonBookingId || !startAtUtc || !endAtUtc) {
        return null;
      }

      return {
        lessonBookingId,
        startAtUtc,
        endAtUtc
      };
    })
    .filter((value): value is LessonConflict => value !== null);
}

function ensureOccurrencesDoNotConflict(
  occurrences: LessonOccurrence[],
  existingLessons: LessonConflict[]
): void {
  const hasConflict = occurrences.some((occurrence) =>
    existingLessons.some((lesson) =>
      rangesOverlap(occurrence.startAtUtc, occurrence.endAtUtc, lesson.startAtUtc, lesson.endAtUtc)
    )
  );

  if (hasConflict) {
    throw new Error("The selected lesson time overlaps another scheduled lesson.");
  }
}

async function deleteAcceptedBookingLessonsOnOrAfterDate(
  connection: PoolConnection,
  params: {
    bookingId: number;
    timeZone: string;
    fromLocalDate: string;
  }
): Promise<number[]> {
  const deleteFromUtc = localDateTimeToUtc(params.fromLocalDate, "00:00", params.timeZone);

  const [rows] = await connection.query<ExistingLessonRow[]>(
    `
      SELECT lessonBookingId
      FROM user_lesson_booking
      WHERE blockBookingRequestId = ?
        AND bookedStartUtc >= ?
    `,
    [params.bookingId, deleteFromUtc]
  );

  const lessonBookingIds = rows
    .map((row) => toPositiveInteger(row.lessonBookingId))
    .filter((value): value is number => value !== null);

  if (lessonBookingIds.length === 0) {
    return [];
  }

  await connection.execute(
    `
      DELETE FROM user_lesson_booking
      WHERE lessonBookingId IN (${lessonBookingIds.map(() => "?").join(", ")})
    `,
    lessonBookingIds
  );

  return lessonBookingIds;
}

async function insertAcceptedBookingLessonsInRange(
  connection: PoolConnection,
  params: {
    booking: AcceptedBookingPersistenceRow;
    actorUserId: number;
    timeZone: string;
    rangeStartLocal: string;
    rangeEndLocal: string;
    historyNote: string;
  }
): Promise<number> {
  const proposal = buildBookingProposal(params.booking);
  const occurrences = buildBookingRequestOccurrencesForRange({
    proposal,
    timeZone: params.timeZone,
    rangeStartLocal: params.rangeStartLocal,
    rangeEndLocal: params.rangeEndLocal
  });

  if (occurrences.length === 0) {
    return 0;
  }

  const rangeStartUtc = localDateTimeToUtc(params.rangeStartLocal, "00:00", params.timeZone);
  const rangeEndUtc = localDateTimeToUtc(
    addDaysToDateOnly(params.rangeEndLocal, 1),
    "00:00",
    params.timeZone
  );

  const [existingRows] = await connection.query<ExistingLessonRow[]>(
    `
      SELECT lessonBookingId, bookedStartUtc, seriesOccurrenceStartUtc
      FROM user_lesson_booking
      WHERE blockBookingRequestId = ?
        AND COALESCE(seriesOccurrenceStartUtc, bookedStartUtc) >= ?
        AND COALESCE(seriesOccurrenceStartUtc, bookedStartUtc) < ?
      ORDER BY bookedStartUtc ASC, lessonBookingId ASC
    `,
    [params.booking.blockBookingRequestId, rangeStartUtc, rangeEndUtc]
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
        "A",
        params.historyNote
      );
    }

    existingStarts.add(startKey);
    generatedCount += 1;
  }

  return generatedCount;
}

function getDiaryRangeForView(view: MemberDiaryView, selectedDate: string): {
  rangeStartDate: string;
  rangeEndDate: string;
  selectedMonthDate: string;
} {
  if (view === "day") {
    return {
      rangeStartDate: selectedDate,
      rangeEndDate: selectedDate,
      selectedMonthDate: getMonthStartDate(selectedDate)
    };
  }

  if (view === "month") {
    return {
      rangeStartDate: getMonthGridStartDate(selectedDate),
      rangeEndDate: getMonthGridEndDate(selectedDate),
      selectedMonthDate: getMonthStartDate(selectedDate)
    };
  }

  return {
    rangeStartDate: getWeekStartDate(selectedDate),
    rangeEndDate: addDaysToDateOnly(getWeekStartDate(selectedDate), 6),
    selectedMonthDate: getMonthStartDate(selectedDate)
  };
}

function buildHeaderLabel(
  view: MemberDiaryView,
  selectedDate: string,
  rangeStartDate: string,
  rangeEndDate: string
): string {
  if (view === "day") {
    return formatDayLabel(selectedDate);
  }

  if (view === "month") {
    return formatMonthLabel(selectedDate);
  }

  return formatWeekRangeLabel(rangeStartDate, rangeEndDate);
}

export async function getMemberDiaryCalendarData(
  userId: number,
  view: MemberDiaryView,
  selectedDate: string
): Promise<MemberDiaryCalendarData> {
  const currentDate = getCurrentDateInTimeZone("Europe/London");
  const { rangeStartDate, rangeEndDate, selectedMonthDate } = getDiaryRangeForView(view, selectedDate);

  await materializeAcceptedBookingsForRange(userId, rangeStartDate, rangeEndDate);
  const rows = await loadDiaryLessonRows(userId, rangeStartDate, rangeEndDate);
  const returnTo = memberScheduleRoute({ view, date: selectedDate });
  const days = listDateRange(rangeStartDate, rangeEndDate).map((localDate) => ({
    localDate,
    dateLabel: formatDateOnlyLabel(localDate),
    weekdayLabel: formatWeekdayLabel(localDate),
    dayOfMonthLabel: String(new Date(`${localDate}T00:00:00Z`).getUTCDate()),
    isCurrentDay: localDate === currentDate,
    isInSelectedMonth: localDate.slice(0, 7) === selectedMonthDate.slice(0, 7),
    entries: [] as MemberDiaryCalendarEntry[]
  }));
  const dayMap = new Map(days.map((day) => [day.localDate, day]));
  let earliestHour = 8;
  let latestHour = 20;

  for (const row of rows) {
    const lessonBookingId = toPositiveInteger(row.lessonBookingId);
    const bookingId = toPositiveInteger(row.blockBookingRequestId);
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    const bookedStartUtc = toDate(row.bookedStartUtc);
    const bookedEndUtc = toDate(row.bookedEndUtc);

    if (!lessonBookingId || !tutorUserId || !bookedStartUtc || !bookedEndUtc) {
      continue;
    }

    const timeZone = toNullableText(row.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;
    const localStart = formatUtcInTimeZone(bookedStartUtc, timeZone);
    const localEnd = formatUtcInTimeZone(bookedEndUtc, timeZone);
    if (compareDateOnly(localStart.date, rangeStartDate) < 0 || compareDateOnly(localStart.date, rangeEndDate) > 0) {
      continue;
    }

    const day = dayMap.get(localStart.date);
    if (!day) {
      continue;
    }

    const counterpartName =
      tutorUserId === userId
        ? getDisplayNameFromParts(
            row.requesterPreferredName,
            row.requesterFirstname,
            row.requesterLastname,
            row.requesterName,
            "Student"
          )
        : getDisplayNameFromParts(
            row.tutorPreferredName,
            row.tutorFirstname,
            row.tutorLastname,
            row.tutorName,
            "Tutor"
          );
    const requestPreferredEndDate = toDateOnly(row.requestPreferredEndDate);
    const canMoveSeries =
      bookingId !== null &&
      toNullableText(row.requestRepeatUnit) !== null &&
      (toBoolean(row.requestNoEndDate) ||
        (requestPreferredEndDate !== null && compareDateOnly(localStart.date, requestPreferredEndDate) < 0));
    const lessonLocation = fromBookingRequestLessonLocationCode(row.requestLessonLocation);
    const connectHref =
      bookingId !== null && lessonLocation === "online"
        ? memberBookingRoute(bookingId, { returnTo })
        : null;
    const entry: MemberDiaryCalendarEntry = {
      entryId: `lesson-${lessonBookingId}`,
      lessonBookingId,
      bookingId,
      repeatUnit: fromBookingRequestRepeatUnitCode(row.requestRepeatUnit),
      localDate: localStart.date,
      dateLabel: formatDateOnlyLabel(localStart.date),
      weekdayLabel: formatWeekdayLabel(localStart.date),
      startTimeLocal: localStart.time,
      endTimeLocal: localEnd.time,
      startMinutes: timeToMinutes(localStart.time),
      endMinutes: timeToMinutes(localEnd.time),
      title: getLessonTitle(row, bookingId),
      counterpartName,
      sourceLabel: bookingId ? "Confirmed booking" : "Direct booking",
      note: toNullableText(row.note),
      detailsHref: bookingId ? memberBookingRoute(bookingId, { returnTo }) : null,
      detailsLabel: bookingId ? "Details" : null,
      connectHref,
      canMoveSeries,
      canSetLastLesson: bookingId !== null && canMoveSeries && toBoolean(row.requestNoEndDate),
      canConnect: connectHref !== null
    };

    earliestHour = Math.min(earliestHour, Math.max(0, Math.floor(entry.startMinutes / 60) - 1));
    latestHour = Math.max(latestHour, Math.min(24, Math.ceil(entry.endMinutes / 60) + 1));
    day.entries.push(entry);
  }

  for (const day of days) {
    day.entries.sort((left, right) => left.startMinutes - right.startMinutes);
  }

  return {
    view,
    selectedDate,
    currentDate,
    rangeStartDate,
    rangeEndDate,
    headerLabel: buildHeaderLabel(view, selectedDate, rangeStartDate, rangeEndDate),
    totalEntryCount: days.reduce((sum, day) => sum + day.entries.length, 0),
    days,
    timeSlotStartHour: earliestHour,
    timeSlotEndHour: latestHour
  };
}

export async function cancelMemberDiaryLesson(input: {
  lessonBookingId: number;
  actorUserId: number;
  reason: string;
}): Promise<{ bookingId: number | null; notificationSent: boolean }> {
  const connection = await getPool().getConnection();
  let recipientUserId: number | null = null;
  let bookingId: number | null = null;
  let message = "";

  try {
    await connection.beginTransaction();

    const lessonRow = ensureLessonParticipant(
      await loadLessonActionRow(connection, input.lessonBookingId),
      input.actorUserId
    );
    const lessonBookingId = toPositiveInteger(lessonRow.lessonBookingId);
    const availabilitySlotId = toPositiveInteger(lessonRow.availabilitySlotId);
    const bookingStatus = toNullableText(lessonRow.bookingStatus) ?? "A";
    const bookedStartUtc = toDate(lessonRow.bookedStartUtc);
    const bookedEndUtc = toDate(lessonRow.bookedEndUtc);
    const timeZone = toNullableText(lessonRow.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;

    if (!lessonBookingId || !bookedStartUtc || !bookedEndUtc) {
      throw new Error("Lesson details could not be found.");
    }

    bookingId = toPositiveInteger(lessonRow.blockBookingRequestId);
    recipientUserId = getCounterpartUserId(lessonRow, input.actorUserId);

    await reopenAvailabilitySlot(connection, availabilitySlotId);

    await connection.execute(
      `
        UPDATE user_lesson_booking
        SET cancelledAt = CURRENT_TIMESTAMP,
            cancelReason = ?
        WHERE lessonBookingId = ?
      `,
      [input.reason.trim(), lessonBookingId]
    );

    await appendLessonHistory(
      connection,
      lessonBookingId,
      input.actorUserId,
      bookingStatus,
      `Lesson cancelled. ${input.reason.trim()}`
    );

    const localStart = formatUtcInTimeZone(bookedStartUtc, timeZone);
    const localEnd = formatUtcInTimeZone(bookedEndUtc, timeZone);

    message = `Lesson cancelled: ${getLessonTitle(lessonRow, bookingId)}\n\n${formatDateTimeForMessage(localStart.date, localStart.time, localEnd.time)}\n\nReason:\n${input.reason.trim()}`;

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (!recipientUserId) {
    return { bookingId, notificationSent: false };
  }

  try {
    await sendMailMessageForUser({
      senderUserId: input.actorUserId,
      recipientId: recipientUserId,
      recipientKind: "user",
      message
    });
    return { bookingId, notificationSent: true };
  } catch {
    return { bookingId, notificationSent: false };
  }
}

export async function moveMemberDiaryLesson(input: {
  lessonBookingId: number;
  actorUserId: number;
  localDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
}): Promise<{ bookingId: number | null; notificationSent: boolean }> {
  const connection = await getPool().getConnection();
  let recipientUserId: number | null = null;
  let bookingId: number | null = null;
  let message = "";

  try {
    await connection.beginTransaction();

    const lessonRow = ensureLessonParticipant(
      await loadLessonActionRow(connection, input.lessonBookingId),
      input.actorUserId
    );
    const lessonBookingId = toPositiveInteger(lessonRow.lessonBookingId);
    const availabilitySlotId = toPositiveInteger(lessonRow.availabilitySlotId);
    const tutorUserId = toPositiveInteger(lessonRow.tutorUserId);
    const requesterUserId = toPositiveInteger(lessonRow.requesterUserId);
    const studentUserId = toPositiveInteger(lessonRow.studentUserId);
    const bookingStatus = toNullableText(lessonRow.bookingStatus) ?? "A";
    const bookedStartUtc = toDate(lessonRow.bookedStartUtc);
    const bookedEndUtc = toDate(lessonRow.bookedEndUtc);
    const timeZone = toNullableText(lessonRow.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;

    if (!lessonBookingId || !tutorUserId || !requesterUserId || !bookedStartUtc || !bookedEndUtc) {
      throw new Error("Lesson details could not be found.");
    }

    if (minutesBetweenTimes(input.startTimeLocal, input.endTimeLocal) <= 0) {
      throw new Error("End time must be after the start time.");
    }

    const nextStartUtc = localDateTimeToUtc(input.localDate, input.startTimeLocal, timeZone);
    const nextEndUtc = localDateTimeToUtc(input.localDate, input.endTimeLocal, timeZone);

    if (nextStartUtc >= nextEndUtc) {
      throw new Error("End time must be after the start time.");
    }

    if (
      bookedStartUtc.toISOString() === nextStartUtc.toISOString() &&
      bookedEndUtc.toISOString() === nextEndUtc.toISOString()
    ) {
      throw new Error("Choose a different lesson date or time.");
    }

    bookingId = toPositiveInteger(lessonRow.blockBookingRequestId);
    recipientUserId = getCounterpartUserId(lessonRow, input.actorUserId);

    const conflicts = await loadConflictingLessons(connection, {
      tutorUserId,
      requesterUserId,
      studentUserId,
      rangeStartUtc: nextStartUtc,
      rangeEndUtc: nextEndUtc,
      excludeLessonIds: [lessonBookingId]
    });
    ensureOccurrencesDoNotConflict(
      [
        {
          startAtUtc: nextStartUtc,
          endAtUtc: nextEndUtc
        }
      ],
      conflicts
    );

    await reopenAvailabilitySlot(connection, availabilitySlotId);

    await connection.execute(
      `
        UPDATE user_lesson_booking
        SET availabilitySlotId = NULL,
            seriesOccurrenceStartUtc = CASE
              WHEN blockBookingRequestId IS NULL THEN NULL
              ELSE COALESCE(seriesOccurrenceStartUtc, ?)
            END,
            bookedStartUtc = ?,
            bookedEndUtc = ?
        WHERE lessonBookingId = ?
      `,
      [bookedStartUtc, nextStartUtc, nextEndUtc, lessonBookingId]
    );

    const previousLocalStart = formatUtcInTimeZone(bookedStartUtc, timeZone);
    const previousLocalEnd = formatUtcInTimeZone(bookedEndUtc, timeZone);
    const nextLocalStart = formatUtcInTimeZone(nextStartUtc, timeZone);
    const nextLocalEnd = formatUtcInTimeZone(nextEndUtc, timeZone);

    await appendLessonHistory(
      connection,
      lessonBookingId,
      input.actorUserId,
      bookingStatus,
      `Lesson moved from ${formatDateTimeForMessage(previousLocalStart.date, previousLocalStart.time, previousLocalEnd.time)} to ${formatDateTimeForMessage(nextLocalStart.date, nextLocalStart.time, nextLocalEnd.time)}.`
    );

    message = `Lesson moved: ${getLessonTitle(lessonRow, bookingId)}\n\nFrom ${formatDateTimeForMessage(previousLocalStart.date, previousLocalStart.time, previousLocalEnd.time)}\nTo ${formatDateTimeForMessage(nextLocalStart.date, nextLocalStart.time, nextLocalEnd.time)}`;

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (!recipientUserId) {
    return { bookingId, notificationSent: false };
  }

  try {
    await sendMailMessageForUser({
      senderUserId: input.actorUserId,
      recipientId: recipientUserId,
      recipientKind: "user",
      message
    });
    return { bookingId, notificationSent: true };
  } catch {
    return { bookingId, notificationSent: false };
  }
}

export async function moveMemberDiaryBookingSeries(input: {
  lessonBookingId: number;
  actorUserId: number;
  startTimeLocal: string;
  endTimeLocal: string;
  weekday: number | null;
  startDate: string | null;
}): Promise<{ bookingId: number; notificationSent: boolean }> {
  const connection = await getPool().getConnection();
  let bookingId = 0;
  let recipientUserId: number | null = null;
  let message = "";

  try {
    await connection.beginTransaction();

    const lessonRow = ensureLessonParticipant(
      await loadLessonActionRow(connection, input.lessonBookingId),
      input.actorUserId
    );
    const tutorUserId = toPositiveInteger(lessonRow.tutorUserId);
    const requesterUserId = toPositiveInteger(lessonRow.requesterUserId);
    const studentUserId = toPositiveInteger(lessonRow.studentUserId);
    const bookedStartUtc = toDate(lessonRow.bookedStartUtc);

    bookingId = toPositiveInteger(lessonRow.blockBookingRequestId) ?? 0;

    if (!tutorUserId || !requesterUserId || !bookedStartUtc || !bookingId) {
      throw new Error("This lesson does not belong to a confirmed booking.");
    }

    if (minutesBetweenTimes(input.startTimeLocal, input.endTimeLocal) <= 0) {
      throw new Error("End time must be after the start time.");
    }

    const bookingRow = ensureBookingParticipant(
      await loadBookingActionRow(connection, bookingId),
      input.actorUserId
    );
    const booking = mapAcceptedBookingPersistenceRow(
      bookingRow as AcceptedBookingPersistenceSource
    );

    if (!booking || booking.repeatUnit === null) {
      throw new Error("Only repeating confirmed bookings can move a lesson series.");
    }

    const timeZone = toNullableText(bookingRow.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;
    const currentGeneratedUntilDate =
      booking.lessonsGeneratedUntilDate ?? getAcceptedBookingGenerationEndDate(booking);
    const selectedLocalStart = formatUtcInTimeZone(bookedStartUtc, timeZone);
    const updatedBooking: AcceptedBookingPersistenceRow = {
      ...booking,
      preferredStartTimeLocal: input.startTimeLocal,
      preferredEndTimeLocal: input.endTimeLocal
    };

    let generateFromDate = selectedLocalStart.date;
    let scheduleSummary = `${input.startTimeLocal} - ${input.endTimeLocal}`;

    if (booking.repeatUnit === "weeks") {
      if (input.weekday === null || input.weekday < 0 || input.weekday > 6) {
        throw new Error("Choose the new lesson day for the series.");
      }

      updatedBooking.weekdayMask = weekdayMaskFromWeekdays([input.weekday]);
      scheduleSummary = `${getWeekdayLabel(input.weekday)} ${input.startTimeLocal} - ${input.endTimeLocal}`;
    } else {
      if (!input.startDate) {
        throw new Error("Choose the new start date for the series.");
      }

      updatedBooking.preferredStartDate = input.startDate;
      generateFromDate = input.startDate;
      scheduleSummary = `${formatDateOnlyLabel(input.startDate)} ${input.startTimeLocal} - ${input.endTimeLocal}`;
    }

    recipientUserId = getCounterpartUserId(bookingRow, input.actorUserId);

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET preferredStartDate = ?,
            preferredStartTimeLocal = ?,
            preferredEndTimeLocal = ?,
            weekdayMask = ?
        WHERE blockBookingRequestId = ?
      `,
      [
        updatedBooking.preferredStartDate,
        updatedBooking.preferredStartTimeLocal,
        updatedBooking.preferredEndTimeLocal,
        updatedBooking.weekdayMask,
        bookingId
      ]
    );

    await deleteAcceptedBookingLessonsOnOrAfterDate(connection, {
      bookingId,
      timeZone,
      fromLocalDate: selectedLocalStart.date
    });

    const nextOccurrences = buildBookingRequestOccurrencesForRange({
      proposal: buildBookingProposal(updatedBooking),
      timeZone,
      rangeStartLocal: generateFromDate,
      rangeEndLocal: currentGeneratedUntilDate
    }).map((occurrence) => ({
      startAtUtc: occurrence.startAtUtc,
      endAtUtc: occurrence.endAtUtc
    }));

    if (nextOccurrences.length > 0) {
      const rangeStartUtc = nextOccurrences[0].startAtUtc;
      const rangeEndUtc = nextOccurrences[nextOccurrences.length - 1].endAtUtc;
      const conflicts = await loadConflictingLessons(connection, {
        tutorUserId,
        requesterUserId,
        studentUserId,
        rangeStartUtc,
        rangeEndUtc
      });

      ensureOccurrencesDoNotConflict(nextOccurrences, conflicts);
    }

    await insertAcceptedBookingLessonsInRange(connection, {
      booking: updatedBooking,
      actorUserId: input.actorUserId,
      timeZone,
      rangeStartLocal: generateFromDate,
      rangeEndLocal: currentGeneratedUntilDate,
      historyNote: "Lesson created from moved booking series."
    });

    message = `Booking series moved: ${getLessonTitle(bookingRow, bookingId)}\n\nStarting from ${formatDateOnlyLabel(selectedLocalStart.date)}\nNew schedule: ${scheduleSummary}`;

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (!recipientUserId) {
    return { bookingId, notificationSent: false };
  }

  try {
    await sendMailMessageForUser({
      senderUserId: input.actorUserId,
      recipientId: recipientUserId,
      recipientKind: "user",
      message
    });
    return { bookingId, notificationSent: true };
  } catch {
    return { bookingId, notificationSent: false };
  }
}
