import "server-only";

import { getPool, query, type DbRow } from "@acme/db";
import type { PoolConnection } from "mysql2/promise";

import { DEFAULT_AVAILABILITY_TIME_ZONE } from "@/lib/member/availability-models";
import {
  addDaysToDateOnly,
  compareDateOnly,
  formatUtcInTimeZone,
  getCurrentDateInTimeZone,
  minutesBetweenTimes
} from "@/lib/member/availability-time";
import { getWeekStartDate, weekdayMaskFromWeekdays } from "@/lib/member/availability-rules";
import {
  BOOKING_REQUEST_OPEN_ENDED_HORIZON_DAYS,
  buildBookingRequestOccurrencesForRange,
  formatBookingRequestDateRange,
  formatBookingRequestLessonLocationLabel,
  formatBookingRequestRepeatLabel,
  formatBookingRequestScheduleSummary,
  formatBookingRequestTimeRange,
  fromBookingRequestLessonLocationCode,
  fromBookingRequestRepeatUnitCode,
  fromBookingRequestStatusCode,
  toBookingRequestLessonLocationCode,
  toBookingRequestRepeatUnitCode,
  toBookingRequestStatusCode,
  type BookingRequestLessonLocation,
  type BookingRequestParticipantRole,
  type BookingRequestProposal,
  type BookingRequestRepeatUnit,
  type BookingRequestStatus
} from "@/lib/member/booking-request-shared";
import {
  type AcceptedBookingPersistenceSource,
  getAcceptedBookingDefaultName,
  getAcceptedBookingGenerationEndDate,
  mapAcceptedBookingPersistenceRow,
  syncAcceptedBookingLessons
} from "@/lib/member/bookings-sync";
import {
  memberBookingRoute,
  memberScheduleRoute,
  membersTutorProfileRoute
} from "@/lib/member/profile-routes";

type BookingRequestRow = DbRow & {
  blockBookingRequestId?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  studentUserId?: unknown;
  subjectId?: unknown;
  subLevelId?: unknown;
  lessonsRequested?: unknown;
  lessonDurationMinutes?: unknown;
  bookingStatus?: unknown;
  preferredStartDate?: unknown;
  preferredEndDate?: unknown;
  noEndDate?: unknown;
  preferredStartTimeLocal?: unknown;
  preferredEndTimeLocal?: unknown;
  weekdayMask?: unknown;
  repeatEveryWeeks?: unknown;
  repeatUnit?: unknown;
  lessonLocation?: unknown;
  note?: unknown;
  bookingName?: unknown;
  lessonsGeneratedUntilDate?: unknown;
  actionRequiredUserId?: unknown;
  requesterUnreadCount?: unknown;
  tutorUnreadCount?: unknown;
  lastMessagePreview?: unknown;
  lastMessageAt?: unknown;
  acceptedAt?: unknown;
  cancelledAt?: unknown;
  requesterDeletedAt?: unknown;
  tutorDeletedAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
  tutorPreferredName?: unknown;
  tutorFirstname?: unknown;
  tutorLastname?: unknown;
  tutorName?: unknown;
  requesterPreferredName?: unknown;
  requesterFirstname?: unknown;
  requesterLastname?: unknown;
  requesterName?: unknown;
  tutorTimeZone?: unknown;
};

type BookingRequestMessageRow = DbRow & {
  blockBookingRequestMessageId?: unknown;
  blockBookingRequestId?: unknown;
  senderUserId?: unknown;
  messageBody?: unknown;
  createdAt?: unknown;
  senderPreferredName?: unknown;
  senderFirstname?: unknown;
  senderLastname?: unknown;
  senderName?: unknown;
};

type BookingRequestNotificationCountRow = DbRow & {
  totalUnread?: unknown;
};

type TutorIdentityRow = DbRow & {
  userId?: unknown;
  accountType?: unknown;
};

type DiaryLessonRow = DbRow & {
  lessonBookingId?: unknown;
  blockBookingRequestId?: unknown;
  bookingName?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
  note?: unknown;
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

type BookingRequestListItem = {
  blockBookingRequestId: number;
  counterpartName: string;
  counterpartProfileHref: string | null;
  currentUserRole: BookingRequestParticipantRole;
  status: BookingRequestStatus;
  statusLabel: string;
  unreadCount: number;
  actionRequiredByCurrentUser: boolean;
  latestMessagePreview: string | null;
  lastMessageAtLabel: string;
  scheduleSummary: string;
};

type BookingRequestMessageItem = {
  blockBookingRequestMessageId: number;
  senderUserId: number;
  senderName: string;
  messageBody: string;
  createdAtLabel: string;
  sentByCurrentUser: boolean;
};

export type BookingRequestDetail = {
  blockBookingRequestId: number;
  tutorUserId: number;
  requesterUserId: number;
  counterpartName: string;
  counterpartProfileHref: string | null;
  currentUserRole: BookingRequestParticipantRole;
  status: BookingRequestStatus;
  statusLabel: string;
  unreadCount: number;
  actionRequiredByCurrentUser: boolean;
  canSendMessage: boolean;
  canUpdateProposal: boolean;
  canAccept: boolean;
  canCancel: boolean;
  proposal: BookingRequestProposal;
  lessonsRequested: number;
  lessonDurationMinutes: number;
  note: string | null;
  latestMessagePreview: string | null;
  createdAtLabel: string;
  lastMessageAtLabel: string;
  dateRangeLabel: string;
  repeatLabel: string;
  timeRangeLabel: string;
  locationLabel: string;
  scheduleSummary: string;
  messages: BookingRequestMessageItem[];
};

export type BookingRequestsPageData = {
  currentUserId: number;
  requests: BookingRequestListItem[];
  selectedRequest: BookingRequestDetail | null;
};

export type BookingRequestNotificationItem = {
  blockBookingRequestId: number;
  label: string;
  preview: string | null;
  createdAtLabel: string;
  href: string;
};

export type BookingRequestNotificationsData = {
  unreadCount: number;
  items: BookingRequestNotificationItem[];
};

export type MemberDiaryEntry = {
  entryId: string;
  localDate: string;
  dateLabel: string;
  weekdayLabel: string;
  startTimeLocal: string;
  endTimeLocal: string;
  title: string;
  counterpartName: string;
  sourceLabel: string;
  note: string | null;
  detailsHref: string | null;
  detailsLabel: string | null;
};

export type MemberDiaryDay = {
  localDate: string;
  weekdayLabel: string;
  dateLabel: string;
  entries: MemberDiaryEntry[];
};

export type MemberDiaryPageData = {
  weekStartDate: string;
  weekEndDate: string;
  totalEntryCount: number;
  days: MemberDiaryDay[];
};

export type AcceptedBookingRequestOccurrence = {
  blockBookingRequestId: number;
  tutorUserId: number;
  requesterUserId: number;
  startAtUtc: Date;
  endAtUtc: Date;
};

export type CreateBookingRequestInput = {
  tutorUserId: number;
  requesterUserId: number;
  studentUserId?: number | null;
  subjectId?: number | null;
  subLevelId?: number | null;
  lessonsRequested: number;
  lessonDurationMinutes: number;
  preferredStartDate: string;
  preferredEndDate: string | null;
  noEndDate: boolean;
  weekdays: number[];
  preferredStartTimeLocal: string;
  preferredEndTimeLocal: string;
  repeatEveryWeeks?: number | null;
  repeatUnit?: BookingRequestRepeatUnit | null;
  lessonLocation: BookingRequestLessonLocation;
  message: string;
};

export type UpdateBookingRequestProposalInput = {
  blockBookingRequestId: number;
  actorUserId: number;
  preferredStartDate: string;
  preferredEndDate: string | null;
  noEndDate: boolean;
  weekdays: number[];
  preferredStartTimeLocal: string;
  preferredEndTimeLocal: string;
  repeatEveryWeeks?: number | null;
  repeatUnit?: BookingRequestRepeatUnit | null;
  lessonLocation: BookingRequestLessonLocation;
  message?: string | null;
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

function formatDateTimeLabel(value: unknown): string {
  const date = toDate(value);
  if (!date) {
    return "";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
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

function normalizeRepeatEveryWeeks(value: number | null | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 1;
}

function buildLastMessagePreview(message: string | null | undefined): string | null {
  const trimmed = typeof message === "string" ? message.trim() : "";
  if (trimmed.length === 0) {
    return null;
  }

  return trimmed.length > 255 ? `${trimmed.slice(0, 252)}...` : trimmed;
}

function getUserDisplayNameFromParts(
  preferredName: unknown,
  firstname: unknown,
  lastname: unknown,
  fallbackName: unknown,
  fallbackUserId: unknown
): string {
  const preferred = toNullableText(preferredName);
  if (preferred) {
    return preferred;
  }

  const fullName = [toNullableText(firstname), toNullableText(lastname)].filter(Boolean).join(" ").trim();
  if (fullName.length > 0) {
    return fullName;
  }

  const fallback = toNullableText(fallbackName);
  if (fallback) {
    return fallback;
  }

  const userId = toPositiveInteger(fallbackUserId);
  return userId ? `User #${userId}` : "Member";
}

function getTutorName(row: BookingRequestRow): string {
  return getUserDisplayNameFromParts(
    row.tutorPreferredName,
    row.tutorFirstname,
    row.tutorLastname,
    row.tutorName,
    row.tutorUserId
  );
}

function getRequesterName(row: BookingRequestRow): string {
  return getUserDisplayNameFromParts(
    row.requesterPreferredName,
    row.requesterFirstname,
    row.requesterLastname,
    row.requesterName,
    row.requesterUserId
  );
}

function getCurrentUserRole(
  row: Pick<BookingRequestRow, "tutorUserId" | "requesterUserId">,
  currentUserId: number
): BookingRequestParticipantRole {
  return toPositiveInteger(row.tutorUserId) === currentUserId ? "tutor" : "requester";
}

function getCounterpartName(row: BookingRequestRow, currentUserId: number): string {
  return getCurrentUserRole(row, currentUserId) === "tutor" ? getRequesterName(row) : getTutorName(row);
}

function getCounterpartProfileHref(row: BookingRequestRow, currentUserId: number): string | null {
  const currentRole = getCurrentUserRole(row, currentUserId);
  if (currentRole === "requester") {
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    return tutorUserId ? membersTutorProfileRoute(tutorUserId) : null;
  }

  return null;
}

function mapProposal(row: BookingRequestRow): BookingRequestProposal {
  const preferredStartDate = toDateOnly(row.preferredStartDate) ?? new Date().toISOString().slice(0, 10);
  const weekdayMask = toNonNegativeInteger(row.weekdayMask);
  const repeatUnit = fromBookingRequestRepeatUnitCode(row.repeatUnit) ?? (weekdayMask > 0 ? "weeks" : null);

  return {
    preferredStartDate,
    preferredEndDate: toDateOnly(row.preferredEndDate),
    noEndDate: toBoolean(row.noEndDate),
    preferredStartTimeLocal: toText(row.preferredStartTimeLocal).slice(0, 5),
    preferredEndTimeLocal: toText(row.preferredEndTimeLocal).slice(0, 5),
    weekdayMask,
    repeatEveryWeeks: normalizeRepeatEveryWeeks(toPositiveInteger(row.repeatEveryWeeks)),
    repeatUnit,
    lessonLocation: fromBookingRequestLessonLocationCode(row.lessonLocation)
  };
}

function getUnreadCountForCurrentUser(row: BookingRequestRow, currentUserId: number): number {
  return getCurrentUserRole(row, currentUserId) === "tutor"
    ? toNonNegativeInteger(row.tutorUnreadCount)
    : toNonNegativeInteger(row.requesterUnreadCount);
}

function isActionRequiredByCurrentUser(row: BookingRequestRow, currentUserId: number): boolean {
  return toPositiveInteger(row.actionRequiredUserId) === currentUserId;
}

function canCurrentUserAcceptRequest(row: BookingRequestRow, currentUserId: number): boolean {
  return fromBookingRequestStatusCode(row.bookingStatus) === "pending" && isActionRequiredByCurrentUser(row, currentUserId);
}

function getStatusLabel(row: BookingRequestRow, currentUserId: number): string {
  const status = fromBookingRequestStatusCode(row.bookingStatus);
  if (status === "accepted") {
    return "Accepted";
  }

  if (status === "cancelled") {
    return "Cancelled";
  }

  return isActionRequiredByCurrentUser(row, currentUserId) ? "Awaiting you" : "Awaiting reply";
}

function mapListItem(row: BookingRequestRow, currentUserId: number): BookingRequestListItem | null {
  const blockBookingRequestId = toPositiveInteger(row.blockBookingRequestId);
  const tutorUserId = toPositiveInteger(row.tutorUserId);
  const requesterUserId = toPositiveInteger(row.requesterUserId);

  if (!blockBookingRequestId || !tutorUserId || !requesterUserId) {
    return null;
  }

  return {
    blockBookingRequestId,
    counterpartName: getCounterpartName(row, currentUserId),
    counterpartProfileHref: getCounterpartProfileHref(row, currentUserId),
    currentUserRole: getCurrentUserRole(row, currentUserId),
    status: fromBookingRequestStatusCode(row.bookingStatus),
    statusLabel: getStatusLabel(row, currentUserId),
    unreadCount: getUnreadCountForCurrentUser(row, currentUserId),
    actionRequiredByCurrentUser: isActionRequiredByCurrentUser(row, currentUserId),
    latestMessagePreview: toNullableText(row.lastMessagePreview),
    lastMessageAtLabel: formatDateTimeLabel(row.lastMessageAt),
    scheduleSummary: formatBookingRequestScheduleSummary(mapProposal(row))
  };
}

function mapMessageItem(row: BookingRequestMessageRow, currentUserId: number): BookingRequestMessageItem | null {
  const blockBookingRequestMessageId = toPositiveInteger(row.blockBookingRequestMessageId);
  const senderUserId = toPositiveInteger(row.senderUserId);
  if (!blockBookingRequestMessageId || !senderUserId) {
    return null;
  }

  return {
    blockBookingRequestMessageId,
    senderUserId,
    senderName: getUserDisplayNameFromParts(
      row.senderPreferredName,
      row.senderFirstname,
      row.senderLastname,
      row.senderName,
      row.senderUserId
    ),
    messageBody: toText(row.messageBody),
    createdAtLabel: formatDateTimeLabel(row.createdAt),
    sentByCurrentUser: senderUserId === currentUserId
  };
}

function mapDetail(
  row: BookingRequestRow,
  messages: BookingRequestMessageItem[],
  currentUserId: number
): BookingRequestDetail | null {
  const blockBookingRequestId = toPositiveInteger(row.blockBookingRequestId);
  const tutorUserId = toPositiveInteger(row.tutorUserId);
  const requesterUserId = toPositiveInteger(row.requesterUserId);

  if (!blockBookingRequestId || !tutorUserId || !requesterUserId) {
    return null;
  }

  const status = fromBookingRequestStatusCode(row.bookingStatus);
  const isOpen = status === "pending";
  const proposal = mapProposal(row);

  return {
    blockBookingRequestId,
    tutorUserId,
    requesterUserId,
    counterpartName: getCounterpartName(row, currentUserId),
    counterpartProfileHref: getCounterpartProfileHref(row, currentUserId),
    currentUserRole: getCurrentUserRole(row, currentUserId),
    status,
    statusLabel: getStatusLabel(row, currentUserId),
    unreadCount: getUnreadCountForCurrentUser(row, currentUserId),
    actionRequiredByCurrentUser: isActionRequiredByCurrentUser(row, currentUserId),
    canSendMessage: isOpen,
    canUpdateProposal: isOpen,
    canAccept: canCurrentUserAcceptRequest(row, currentUserId),
    canCancel: isOpen,
    proposal,
    lessonsRequested: toPositiveInteger(row.lessonsRequested) ?? 1,
    lessonDurationMinutes: toPositiveInteger(row.lessonDurationMinutes) ?? 60,
    note: toNullableText(row.note),
    latestMessagePreview: toNullableText(row.lastMessagePreview),
    createdAtLabel: formatDateTimeLabel(row.createdAt),
    lastMessageAtLabel: formatDateTimeLabel(row.lastMessageAt),
    dateRangeLabel: formatBookingRequestDateRange(proposal),
    repeatLabel: formatBookingRequestRepeatLabel(proposal),
    timeRangeLabel: formatBookingRequestTimeRange(proposal),
    locationLabel: formatBookingRequestLessonLocationLabel(proposal.lessonLocation),
    scheduleSummary: formatBookingRequestScheduleSummary(proposal),
    messages
  };
}

async function assertTutorUserId(tutorUserId: number): Promise<void> {
  const rows = await query<TutorIdentityRow>(
    "SELECT userId, accountType FROM user WHERE userId = ? LIMIT 1",
    [tutorUserId]
  );

  const tutorRow = rows[0];
  if (toPositiveInteger(tutorRow?.userId) !== tutorUserId || toText(tutorRow?.accountType).toUpperCase() !== "T") {
    throw new Error("Tutor record could not be found.");
  }
}

async function loadBookingRequestRowsForUser(userId: number): Promise<BookingRequestRow[]> {
  return query<BookingRequestRow>(
    `
      SELECT
        request.blockBookingRequestId,
        request.tutorUserId,
        request.requesterUserId,
        request.studentUserId,
        request.subjectId,
        request.subLevelId,
        request.lessonsRequested,
        request.lessonDurationMinutes,
        request.bookingStatus,
        request.preferredStartDate,
        request.preferredEndDate,
        request.noEndDate,
        request.preferredStartTimeLocal,
        request.preferredEndTimeLocal,
        request.weekdayMask,
        request.repeatEveryWeeks,
        request.repeatUnit,
        request.lessonLocation,
        request.note,
        request.actionRequiredUserId,
        request.requesterUnreadCount,
        request.tutorUnreadCount,
        request.lastMessagePreview,
        request.lastMessageAt,
        request.acceptedAt,
        request.cancelledAt,
        request.requesterDeletedAt,
        request.tutorDeletedAt,
        request.createdAt,
        request.updatedAt,
        tutorDetails.preferredName AS tutorPreferredName,
        tutorDetails.firstname AS tutorFirstname,
        tutorDetails.lastname AS tutorLastname,
        tutor.name AS tutorName,
        requesterDetails.preferredName AS requesterPreferredName,
        requesterDetails.firstname AS requesterFirstname,
        requesterDetails.lastname AS requesterLastname,
        requester.name AS requesterName,
        settings.timeZone AS tutorTimeZone
      FROM user_block_booking_request request
      INNER JOIN user tutor ON tutor.userId = request.tutorUserId
      LEFT JOIN user_details tutorDetails ON tutorDetails.userId = tutor.userId
      INNER JOIN user requester ON requester.userId = request.requesterUserId
      LEFT JOIN user_details requesterDetails ON requesterDetails.userId = requester.userId
      LEFT JOIN user_tutor_availability_setting settings ON settings.userId = request.tutorUserId
      WHERE (request.tutorUserId = ? AND request.tutorDeletedAt IS NULL)
         OR (request.requesterUserId = ? AND request.requesterDeletedAt IS NULL)
      ORDER BY request.lastMessageAt DESC, request.blockBookingRequestId DESC
    `,
    [userId, userId]
  );
}

async function loadBookingRequestMessages(
  blockBookingRequestId: number,
  currentUserId: number
): Promise<BookingRequestMessageItem[]> {
  const rows = await query<BookingRequestMessageRow>(
    `
      SELECT
        message.blockBookingRequestMessageId,
        message.blockBookingRequestId,
        message.senderUserId,
        message.messageBody,
        message.createdAt,
        senderDetails.preferredName AS senderPreferredName,
        senderDetails.firstname AS senderFirstname,
        senderDetails.lastname AS senderLastname,
        sender.name AS senderName
      FROM user_block_booking_request_message message
      INNER JOIN user sender ON sender.userId = message.senderUserId
      LEFT JOIN user_details senderDetails ON senderDetails.userId = sender.userId
      WHERE message.blockBookingRequestId = ?
      ORDER BY message.createdAt ASC, message.blockBookingRequestMessageId ASC
    `,
    [blockBookingRequestId]
  );

  return rows
    .map((row) => mapMessageItem(row, currentUserId))
    .filter((row): row is BookingRequestMessageItem => row !== null);
}

function ensureRequestParticipant(
  row: BookingRequestRow | null | undefined,
  actorUserId: number
): BookingRequestRow {
  const tutorUserId = toPositiveInteger(row?.tutorUserId);
  const requesterUserId = toPositiveInteger(row?.requesterUserId);

  if (!row || (!tutorUserId && !requesterUserId)) {
    throw new Error("Booking request could not be found.");
  }

  if (tutorUserId !== actorUserId && requesterUserId !== actorUserId) {
    throw new Error("You do not have access to this booking request.");
  }

  return row;
}

function getReceiverUnreadColumn(
  currentRole: BookingRequestParticipantRole
): "tutorUnreadCount" | "requesterUnreadCount" {
  return currentRole === "tutor" ? "requesterUnreadCount" : "tutorUnreadCount";
}

function getCurrentUserDeletedAtColumn(
  currentRole: BookingRequestParticipantRole
): "tutorDeletedAt" | "requesterDeletedAt" {
  return currentRole === "tutor" ? "tutorDeletedAt" : "requesterDeletedAt";
}

function getCurrentUserUnreadColumn(
  currentRole: BookingRequestParticipantRole
): "tutorUnreadCount" | "requesterUnreadCount" {
  return currentRole === "tutor" ? "tutorUnreadCount" : "requesterUnreadCount";
}

function getOtherParticipantUserId(row: BookingRequestRow, actorUserId: number): number {
  const tutorUserId = toPositiveInteger(row.tutorUserId);
  const requesterUserId = toPositiveInteger(row.requesterUserId);

  if (tutorUserId === actorUserId && requesterUserId) {
    return requesterUserId;
  }

  if (requesterUserId === actorUserId && tutorUserId) {
    return tutorUserId;
  }

  throw new Error("Booking request could not be found.");
}

async function appendRequestMessage(
  connection: PoolConnection,
  blockBookingRequestId: number,
  senderUserId: number,
  messageBody: string
): Promise<void> {
  await connection.execute(
    `
      INSERT INTO user_block_booking_request_message (
        blockBookingRequestId,
        senderUserId,
        messageBody
      ) VALUES (?, ?, ?)
    `,
    [blockBookingRequestId, senderUserId, messageBody]
  );
}

async function appendRequestHistory(
  connection: PoolConnection,
  blockBookingRequestId: number,
  bookingStatus: BookingRequestStatus,
  changedByUserId: number,
  note: string
): Promise<void> {
  await connection.execute(
    `
      INSERT INTO user_block_booking_request_history (
        blockBookingRequestId,
        bookingStatus,
        changedByUserId,
        note
      ) VALUES (?, ?, ?, ?)
    `,
    [blockBookingRequestId, toBookingRequestStatusCode(bookingStatus), changedByUserId, note]
  );
}

function getProposalMessageFallback(role: BookingRequestParticipantRole): string {
  return role === "tutor" ? "Requested a different lesson schedule." : "Updated the booking request.";
}

export async function createBookingRequest(input: CreateBookingRequestInput): Promise<number> {
  await assertTutorUserId(input.tutorUserId);

  if (input.tutorUserId === input.requesterUserId) {
    throw new Error("You cannot create a booking request for your own tutor profile.");
  }

  const trimmedMessage = toText(input.message);
  const repeatEveryWeeks = normalizeRepeatEveryWeeks(input.repeatEveryWeeks ?? null);
  const repeatUnitCode = toBookingRequestRepeatUnitCode(input.repeatUnit ?? null);
  const lessonLocationCode = toBookingRequestLessonLocationCode(input.lessonLocation);
  const weekdayMask = weekdayMaskFromWeekdays(input.weekdays);
  const connection = await getPool().getConnection();

  if (!lessonLocationCode) {
    throw new Error("Choose where the lesson should be held.");
  }

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `
        INSERT INTO user_block_booking_request (
          tutorUserId,
          requesterUserId,
          studentUserId,
          subjectId,
          subLevelId,
          lessonsRequested,
          lessonDurationMinutes,
          weekdayMask,
          bookingStatus,
          preferredStartDate,
          preferredEndDate,
          noEndDate,
          preferredStartTimeLocal,
          preferredEndTimeLocal,
          repeatEveryWeeks,
          repeatUnit,
          lessonLocation,
          note,
          actionRequiredUserId,
          requesterUnreadCount,
          tutorUnreadCount,
          lastMessagePreview,
          lastMessageAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'P', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, CURRENT_TIMESTAMP)
      `,
      [
        input.tutorUserId,
        input.requesterUserId,
        input.studentUserId ?? null,
        input.subjectId ?? null,
        input.subLevelId ?? null,
        input.lessonsRequested,
        input.lessonDurationMinutes,
        weekdayMask,
        input.preferredStartDate,
        input.preferredEndDate,
        input.noEndDate ? 1 : 0,
        input.preferredStartTimeLocal,
        input.preferredEndTimeLocal,
        repeatEveryWeeks,
        repeatUnitCode,
        lessonLocationCode,
        trimmedMessage,
        input.tutorUserId,
        buildLastMessagePreview(trimmedMessage)
      ]
    );

    const insertId = toPositiveInteger((result as { insertId?: unknown }).insertId);
    if (!insertId) {
      throw new Error("Unable to create booking request.");
    }

    await appendRequestMessage(connection, insertId, input.requesterUserId, trimmedMessage);
    await appendRequestHistory(
      connection,
      insertId,
      "pending",
      input.requesterUserId,
      "Booking request created"
    );

    await connection.commit();
    return insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function sendBookingRequestMessage(input: {
  blockBookingRequestId: number;
  actorUserId: number;
  message: string;
}): Promise<void> {
  const trimmedMessage = toText(input.message);
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<BookingRequestRow[]>(
      "SELECT * FROM user_block_booking_request WHERE blockBookingRequestId = ? LIMIT 1 FOR UPDATE",
      [input.blockBookingRequestId]
    );

    const requestRow = ensureRequestParticipant(rows[0], input.actorUserId);
    if (fromBookingRequestStatusCode(requestRow.bookingStatus) !== "pending") {
      throw new Error("Only open booking requests can be updated.");
    }

    const currentRole = getCurrentUserRole(requestRow, input.actorUserId);
    const otherUserId = getOtherParticipantUserId(requestRow, input.actorUserId);
    const currentUserUnreadColumn = getCurrentUserUnreadColumn(currentRole);
    const receiverUnreadColumn = getReceiverUnreadColumn(currentRole);

    await appendRequestMessage(connection, input.blockBookingRequestId, input.actorUserId, trimmedMessage);

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET ${currentUserUnreadColumn} = 0,
            ${receiverUnreadColumn} = ${receiverUnreadColumn} + 1,
            actionRequiredUserId = ?,
            note = ?,
            lastMessagePreview = ?,
            lastMessageAt = CURRENT_TIMESTAMP
        WHERE blockBookingRequestId = ?
      `,
      [otherUserId, trimmedMessage, buildLastMessagePreview(trimmedMessage), input.blockBookingRequestId]
    );

    await appendRequestHistory(
      connection,
      input.blockBookingRequestId,
      "pending",
      input.actorUserId,
      "Booking request message sent"
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateBookingRequestProposal(input: UpdateBookingRequestProposalInput): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<BookingRequestRow[]>(
      "SELECT * FROM user_block_booking_request WHERE blockBookingRequestId = ? LIMIT 1 FOR UPDATE",
      [input.blockBookingRequestId]
    );

    const requestRow = ensureRequestParticipant(rows[0], input.actorUserId);
    if (fromBookingRequestStatusCode(requestRow.bookingStatus) !== "pending") {
      throw new Error("Only open booking requests can be updated.");
    }

    const weekdayMask = weekdayMaskFromWeekdays(input.weekdays);
    const repeatEveryWeeks = normalizeRepeatEveryWeeks(input.repeatEveryWeeks ?? null);
    const repeatUnitCode = toBookingRequestRepeatUnitCode(input.repeatUnit ?? null);
    const lessonLocationCode = toBookingRequestLessonLocationCode(input.lessonLocation);
    const trimmedMessage =
      toNullableText(input.message) ?? getProposalMessageFallback(getCurrentUserRole(requestRow, input.actorUserId));
    const durationMinutes = minutesBetweenTimes(
      input.preferredStartTimeLocal,
      input.preferredEndTimeLocal
    );
    const currentRole = getCurrentUserRole(requestRow, input.actorUserId);
    const otherUserId = getOtherParticipantUserId(requestRow, input.actorUserId);
    const currentUserUnreadColumn = getCurrentUserUnreadColumn(currentRole);
    const receiverUnreadColumn = getReceiverUnreadColumn(currentRole);

    if (!lessonLocationCode) {
      throw new Error("Choose where the lesson should be held.");
    }

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET preferredStartDate = ?,
            preferredEndDate = ?,
            noEndDate = ?,
            preferredStartTimeLocal = ?,
            preferredEndTimeLocal = ?,
            lessonDurationMinutes = ?,
            weekdayMask = ?,
            repeatEveryWeeks = ?,
            repeatUnit = ?,
            lessonLocation = ?,
            note = ?,
            ${currentUserUnreadColumn} = 0,
            ${receiverUnreadColumn} = ${receiverUnreadColumn} + 1,
            actionRequiredUserId = ?,
            lastMessagePreview = ?,
            lastMessageAt = CURRENT_TIMESTAMP
        WHERE blockBookingRequestId = ?
      `,
      [
        input.preferredStartDate,
        input.preferredEndDate,
        input.noEndDate ? 1 : 0,
        input.preferredStartTimeLocal,
        input.preferredEndTimeLocal,
        durationMinutes,
        weekdayMask,
        repeatEveryWeeks,
        repeatUnitCode,
        lessonLocationCode,
        trimmedMessage,
        otherUserId,
        buildLastMessagePreview(trimmedMessage),
        input.blockBookingRequestId
      ]
    );

    await appendRequestMessage(connection, input.blockBookingRequestId, input.actorUserId, trimmedMessage);
    await appendRequestHistory(
      connection,
      input.blockBookingRequestId,
      "pending",
      input.actorUserId,
      "Booking request proposal updated"
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function acceptBookingRequest(input: {
  blockBookingRequestId: number;
  actorUserId: number;
}): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<BookingRequestRow[]>(
      "SELECT * FROM user_block_booking_request WHERE blockBookingRequestId = ? LIMIT 1 FOR UPDATE",
      [input.blockBookingRequestId]
    );

    const requestRow = ensureRequestParticipant(rows[0], input.actorUserId);
    if (fromBookingRequestStatusCode(requestRow.bookingStatus) !== "pending") {
      throw new Error("Only open booking requests can be accepted.");
    }

    if (!canCurrentUserAcceptRequest(requestRow, input.actorUserId)) {
      throw new Error("Only the other person can confirm the latest booking request or proposal.");
    }

    const acceptedBooking = mapAcceptedBookingPersistenceRow(
      requestRow as AcceptedBookingPersistenceSource
    );
    if (!acceptedBooking) {
      throw new Error("Booking request details are incomplete.");
    }

    const currentRole = getCurrentUserRole(requestRow, input.actorUserId);
    const currentUserUnreadColumn = getCurrentUserUnreadColumn(currentRole);
    const receiverUnreadColumn = getReceiverUnreadColumn(currentRole);
    const acceptanceMessage = "Booking request accepted. Lessons have been scheduled.";
    const bookingName = await getAcceptedBookingDefaultName(connection, acceptedBooking);
    const generateUntilDate =
      acceptedBooking.lessonsGeneratedUntilDate ?? getAcceptedBookingGenerationEndDate(acceptedBooking);

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET bookingStatus = 'A',
            acceptedAt = CURRENT_TIMESTAMP,
            bookingName = ?,
            lessonsGeneratedUntilDate = ?,
            actionRequiredUserId = NULL,
            ${currentUserUnreadColumn} = 0,
            ${receiverUnreadColumn} = ${receiverUnreadColumn} + 1,
            lastMessagePreview = ?,
            lastMessageAt = CURRENT_TIMESTAMP
        WHERE blockBookingRequestId = ?
      `,
      [bookingName, generateUntilDate, acceptanceMessage, input.blockBookingRequestId]
    );

    await syncAcceptedBookingLessons(connection, {
      booking: {
        ...acceptedBooking,
        bookingName,
        lessonsGeneratedUntilDate: generateUntilDate
      },
      actorUserId: input.actorUserId,
      generateUntilDate
    });

    await appendRequestMessage(connection, input.blockBookingRequestId, input.actorUserId, acceptanceMessage);
    await appendRequestHistory(
      connection,
      input.blockBookingRequestId,
      "accepted",
      input.actorUserId,
      "Booking request accepted"
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function cancelBookingRequest(input: {
  blockBookingRequestId: number;
  actorUserId: number;
  message?: string | null;
}): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<BookingRequestRow[]>(
      "SELECT * FROM user_block_booking_request WHERE blockBookingRequestId = ? LIMIT 1 FOR UPDATE",
      [input.blockBookingRequestId]
    );

    const requestRow = ensureRequestParticipant(rows[0], input.actorUserId);
    if (fromBookingRequestStatusCode(requestRow.bookingStatus) !== "pending") {
      throw new Error("Only open booking requests can be cancelled.");
    }

    const currentRole = getCurrentUserRole(requestRow, input.actorUserId);
    const currentUserUnreadColumn = getCurrentUserUnreadColumn(currentRole);
    const receiverUnreadColumn = getReceiverUnreadColumn(currentRole);
    const cancelMessage = toNullableText(input.message) ?? "Booking request cancelled.";

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET bookingStatus = 'X',
            cancelledAt = CURRENT_TIMESTAMP,
            actionRequiredUserId = NULL,
            ${currentUserUnreadColumn} = 0,
            ${receiverUnreadColumn} = ${receiverUnreadColumn} + 1,
            lastMessagePreview = ?,
            lastMessageAt = CURRENT_TIMESTAMP
        WHERE blockBookingRequestId = ?
      `,
      [cancelMessage, input.blockBookingRequestId]
    );

    await appendRequestMessage(connection, input.blockBookingRequestId, input.actorUserId, cancelMessage);
    await appendRequestHistory(
      connection,
      input.blockBookingRequestId,
      "cancelled",
      input.actorUserId,
      "Booking request cancelled"
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deleteBookingRequestForUser(input: {
  blockBookingRequestId: number;
  actorUserId: number;
}): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<BookingRequestRow[]>(
      "SELECT * FROM user_block_booking_request WHERE blockBookingRequestId = ? LIMIT 1 FOR UPDATE",
      [input.blockBookingRequestId]
    );

    const requestRow = ensureRequestParticipant(rows[0], input.actorUserId);
    const currentRole = getCurrentUserRole(requestRow, input.actorUserId);
    const currentDeletedAtColumn = getCurrentUserDeletedAtColumn(currentRole);
    const currentDeletedAtValue =
      currentRole === "tutor" ? requestRow.tutorDeletedAt : requestRow.requesterDeletedAt;

    if (toDate(currentDeletedAtValue) !== null) {
      await connection.rollback();
      return;
    }

    const status = fromBookingRequestStatusCode(requestRow.bookingStatus);
    const currentUserUnreadColumn = getCurrentUserUnreadColumn(currentRole);
    const receiverUnreadColumn = getReceiverUnreadColumn(currentRole);
    const shouldNotifyOtherParticipant = status === "pending";
    const deleteMessage =
      currentRole === "tutor"
        ? "The tutor is currently not taking on new students at the moment."
        : "Booking request withdrawn by the student or parent.";

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET ${currentDeletedAtColumn} = CURRENT_TIMESTAMP,
            bookingStatus = CASE WHEN bookingStatus = 'P' THEN 'X' ELSE bookingStatus END,
            cancelledAt = CASE WHEN bookingStatus = 'P' AND cancelledAt IS NULL THEN CURRENT_TIMESTAMP ELSE cancelledAt END,
            actionRequiredUserId = CASE WHEN bookingStatus = 'P' THEN NULL ELSE actionRequiredUserId END,
            ${currentUserUnreadColumn} = 0,
            ${receiverUnreadColumn} = ${receiverUnreadColumn} + ?,
            lastMessagePreview = CASE WHEN ? = 1 THEN ? ELSE lastMessagePreview END,
            lastMessageAt = CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE lastMessageAt END
        WHERE blockBookingRequestId = ?
      `,
      [
        shouldNotifyOtherParticipant ? 1 : 0,
        shouldNotifyOtherParticipant ? 1 : 0,
        deleteMessage,
        shouldNotifyOtherParticipant ? 1 : 0,
        input.blockBookingRequestId
      ]
    );

    if (shouldNotifyOtherParticipant) {
      await appendRequestMessage(connection, input.blockBookingRequestId, input.actorUserId, deleteMessage);
      await appendRequestHistory(
        connection,
        input.blockBookingRequestId,
        "cancelled",
        input.actorUserId,
        currentRole === "tutor" ? "Booking request deleted by tutor" : "Booking request deleted by requester"
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function markBookingRequestsReadForUser(userId: number): Promise<void> {
  await query(
    `
      UPDATE user_block_booking_request
      SET tutorUnreadCount = CASE WHEN tutorUserId = ? THEN 0 ELSE tutorUnreadCount END,
          requesterUnreadCount = CASE WHEN requesterUserId = ? THEN 0 ELSE requesterUnreadCount END
      WHERE (tutorUserId = ? AND tutorDeletedAt IS NULL)
         OR (requesterUserId = ? AND requesterDeletedAt IS NULL)
    `,
    [userId, userId, userId, userId]
  );
}

export async function getBookingRequestsPageData(
  userId: number,
  selectedRequestId: number | null
): Promise<BookingRequestsPageData> {
  const rows = await loadBookingRequestRowsForUser(userId);

  const requests = rows
    .map((row) => mapListItem(row, userId))
    .filter((row): row is BookingRequestListItem => row !== null);

  const selectedRow =
    rows.find((row) => toPositiveInteger(row.blockBookingRequestId) === selectedRequestId) ??
    rows[0] ??
    null;

  let selectedRequest: BookingRequestDetail | null = null;
  if (selectedRow) {
    const requestId = toPositiveInteger(selectedRow.blockBookingRequestId);
    if (requestId) {
      const messages = await loadBookingRequestMessages(requestId, userId);
      selectedRequest = mapDetail(selectedRow, messages, userId);
    }
  }

  return {
    currentUserId: userId,
    requests,
    selectedRequest
  };
}

export async function getBookingRequestNotificationsData(
  userId: number
): Promise<BookingRequestNotificationsData> {
  const [countRows, rows] = await Promise.all([
    query<BookingRequestNotificationCountRow>(
      `
        SELECT SUM(
          CASE
            WHEN tutorUserId = ? AND tutorDeletedAt IS NULL THEN tutorUnreadCount
            WHEN requesterUserId = ? AND requesterDeletedAt IS NULL THEN requesterUnreadCount
            ELSE 0
          END
        ) AS totalUnread
        FROM user_block_booking_request
        WHERE (tutorUserId = ? AND tutorDeletedAt IS NULL)
           OR (requesterUserId = ? AND requesterDeletedAt IS NULL)
      `,
      [userId, userId, userId, userId]
    ),
    loadBookingRequestRowsForUser(userId)
  ]);

  const unreadCount = toNonNegativeInteger(countRows[0]?.totalUnread);
  const items = rows
    .filter((row) => getUnreadCountForCurrentUser(row, userId) > 0)
    .slice(0, 5)
    .map((row) => {
      const blockBookingRequestId = toPositiveInteger(row.blockBookingRequestId);
      if (!blockBookingRequestId) {
        return null;
      }

      return {
        blockBookingRequestId,
        label: `Booking request from ${getCounterpartName(row, userId)}`,
        preview: toNullableText(row.lastMessagePreview),
        createdAtLabel: formatDateTimeLabel(row.lastMessageAt),
        href: `/member/requests?request=${blockBookingRequestId}`
      } satisfies BookingRequestNotificationItem;
    })
    .filter((row): row is BookingRequestNotificationItem => row !== null);

  return {
    unreadCount,
    items
  };
}

async function loadAcceptedBookingRequestRowsForTutors(
  tutorUserIds: number[],
  rangeStartLocal: string,
  rangeEndLocal: string
): Promise<BookingRequestRow[]> {
  if (tutorUserIds.length === 0) {
    return [];
  }

  return query<BookingRequestRow>(
    `
      SELECT
        request.blockBookingRequestId,
        request.tutorUserId,
        request.requesterUserId,
        request.bookingStatus,
        request.preferredStartDate,
        request.preferredEndDate,
        request.noEndDate,
        request.preferredStartTimeLocal,
        request.preferredEndTimeLocal,
        request.weekdayMask,
        request.repeatEveryWeeks,
        request.repeatUnit,
        request.lessonLocation,
        settings.timeZone AS tutorTimeZone,
        tutorDetails.preferredName AS tutorPreferredName,
        tutorDetails.firstname AS tutorFirstname,
        tutorDetails.lastname AS tutorLastname,
        tutor.name AS tutorName,
        requesterDetails.preferredName AS requesterPreferredName,
        requesterDetails.firstname AS requesterFirstname,
        requesterDetails.lastname AS requesterLastname,
        requester.name AS requesterName
      FROM user_block_booking_request request
      INNER JOIN user tutor ON tutor.userId = request.tutorUserId
      LEFT JOIN user_details tutorDetails ON tutorDetails.userId = tutor.userId
      INNER JOIN user requester ON requester.userId = request.requesterUserId
      LEFT JOIN user_details requesterDetails ON requesterDetails.userId = requester.userId
      LEFT JOIN user_tutor_availability_setting settings ON settings.userId = request.tutorUserId
      WHERE request.bookingStatus = 'A'
        AND request.tutorUserId IN (${tutorUserIds.map(() => "?").join(", ")})
        AND NOT EXISTS (
          SELECT 1
          FROM user_lesson_booking lesson
          WHERE lesson.blockBookingRequestId = request.blockBookingRequestId
        )
        AND request.preferredStartDate <= ?
        AND (
          request.noEndDate = 1
          OR request.preferredEndDate IS NULL
          OR request.preferredEndDate >= ?
        )
      ORDER BY request.preferredStartDate ASC, request.blockBookingRequestId ASC
    `,
    [...tutorUserIds, rangeEndLocal, rangeStartLocal]
  );
}

export async function getAcceptedBookingRequestOccurrencesByTutorIds(input: {
  tutorUserIds: number[];
  rangeStartLocal: string;
  rangeEndLocal: string;
  timeZoneByTutorUserId: Map<number, string>;
}): Promise<Map<number, AcceptedBookingRequestOccurrence[]>> {
  const rows = await loadAcceptedBookingRequestRowsForTutors(
    input.tutorUserIds,
    input.rangeStartLocal,
    input.rangeEndLocal
  );

  const occurrencesByTutorId = new Map<number, AcceptedBookingRequestOccurrence[]>();

  for (const row of rows) {
    const blockBookingRequestId = toPositiveInteger(row.blockBookingRequestId);
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    const requesterUserId = toPositiveInteger(row.requesterUserId);
    if (!blockBookingRequestId || !tutorUserId || !requesterUserId) {
      continue;
    }

    const timeZone =
      input.timeZoneByTutorUserId.get(tutorUserId) ??
      toNullableText(row.tutorTimeZone) ??
      DEFAULT_AVAILABILITY_TIME_ZONE;
    const proposal = mapProposal(row);
    const openEndedCap = addDaysToDateOnly(
      proposal.preferredStartDate,
      BOOKING_REQUEST_OPEN_ENDED_HORIZON_DAYS
    );
    const boundedRangeEnd = proposal.noEndDate && compareDateOnly(openEndedCap, input.rangeEndLocal) < 0
      ? openEndedCap
      : input.rangeEndLocal;

    const occurrences = buildBookingRequestOccurrencesForRange({
      proposal,
      timeZone,
      rangeStartLocal: input.rangeStartLocal,
      rangeEndLocal: boundedRangeEnd
    });

    if (occurrences.length === 0) {
      continue;
    }

    const existing = occurrencesByTutorId.get(tutorUserId) ?? [];
    existing.push(
      ...occurrences.map((occurrence) => ({
        blockBookingRequestId,
        tutorUserId,
        requesterUserId,
        startAtUtc: occurrence.startAtUtc,
        endAtUtc: occurrence.endAtUtc
      }))
    );
    occurrencesByTutorId.set(tutorUserId, existing);
  }

  return occurrencesByTutorId;
}

export async function getMemberDiaryPageData(
  userId: number,
  selectedDate: string
): Promise<MemberDiaryPageData> {
  const weekStartDate = getWeekStartDate(selectedDate);
  const weekEndDate = addDaysToDateOnly(weekStartDate, 6);
  const rangeStartUtc = new Date(`${weekStartDate}T00:00:00Z`);
  const rangeEndUtc = new Date(`${addDaysToDateOnly(weekEndDate, 1)}T00:00:00Z`);

  const directBookingRows = await query<DiaryLessonRow>(
    `
      SELECT
        booking.lessonBookingId,
        booking.blockBookingRequestId,
        request.bookingName,
        booking.tutorUserId,
        booking.requesterUserId,
        booking.bookedStartUtc,
        booking.bookedEndUtc,
        booking.note,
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
        AND (booking.tutorUserId = ? OR booking.requesterUserId = ?)
        AND booking.bookedEndUtc > ?
        AND booking.bookedStartUtc < ?
      ORDER BY booking.bookedStartUtc ASC, booking.lessonBookingId ASC
    `,
    [userId, userId, rangeStartUtc, rangeEndUtc]
  );

  const acceptedRequestRows = await query<BookingRequestRow>(
    `
      SELECT
        request.blockBookingRequestId,
        request.tutorUserId,
        request.requesterUserId,
        request.bookingStatus,
        request.preferredStartDate,
        request.preferredEndDate,
        request.noEndDate,
        request.preferredStartTimeLocal,
        request.preferredEndTimeLocal,
        request.weekdayMask,
        request.repeatEveryWeeks,
        request.repeatUnit,
        request.lessonLocation,
        request.note,
        request.bookingName,
        settings.timeZone AS tutorTimeZone,
        tutorDetails.preferredName AS tutorPreferredName,
        tutorDetails.firstname AS tutorFirstname,
        tutorDetails.lastname AS tutorLastname,
        tutor.name AS tutorName,
        requesterDetails.preferredName AS requesterPreferredName,
        requesterDetails.firstname AS requesterFirstname,
        requesterDetails.lastname AS requesterLastname,
        requester.name AS requesterName
      FROM user_block_booking_request request
      INNER JOIN user tutor ON tutor.userId = request.tutorUserId
      LEFT JOIN user_details tutorDetails ON tutorDetails.userId = tutor.userId
      INNER JOIN user requester ON requester.userId = request.requesterUserId
      LEFT JOIN user_details requesterDetails ON requesterDetails.userId = requester.userId
      LEFT JOIN user_tutor_availability_setting settings ON settings.userId = request.tutorUserId
      WHERE request.bookingStatus = 'A'
        AND (request.tutorUserId = ? OR request.requesterUserId = ?)
        AND NOT EXISTS (
          SELECT 1
          FROM user_lesson_booking lesson
          WHERE lesson.blockBookingRequestId = request.blockBookingRequestId
        )
        AND request.preferredStartDate <= ?
        AND (
          request.noEndDate = 1
          OR request.preferredEndDate IS NULL
          OR request.preferredEndDate >= ?
        )
      ORDER BY request.preferredStartDate ASC, request.blockBookingRequestId ASC
    `,
    [userId, userId, weekEndDate, weekStartDate]
  );

  const entries: MemberDiaryEntry[] = [];

  for (const row of directBookingRows) {
    const lessonBookingId = toPositiveInteger(row.lessonBookingId);
    const blockBookingRequestId = toPositiveInteger(row.blockBookingRequestId);
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    const requesterUserId = toPositiveInteger(row.requesterUserId);
    const bookedStartUtc = toDate(row.bookedStartUtc);
    const bookedEndUtc = toDate(row.bookedEndUtc);
    if (!lessonBookingId || !tutorUserId || !requesterUserId || !bookedStartUtc || !bookedEndUtc) {
      continue;
    }

    const timeZone = toNullableText(row.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;
    const localStart = formatUtcInTimeZone(bookedStartUtc, timeZone);
    const localEnd = formatUtcInTimeZone(bookedEndUtc, timeZone);
    const counterpartName =
      tutorUserId === userId
        ? getUserDisplayNameFromParts(
            row.requesterPreferredName,
            row.requesterFirstname,
            row.requesterLastname,
            row.requesterName,
            row.requesterUserId
          )
        : getUserDisplayNameFromParts(
            row.tutorPreferredName,
            row.tutorFirstname,
            row.tutorLastname,
            row.tutorName,
            row.tutorUserId
          );

    entries.push({
      entryId: `lesson-${lessonBookingId}`,
      localDate: localStart.date,
      dateLabel: formatDateOnlyLabel(localStart.date),
      weekdayLabel: formatWeekdayLabel(localStart.date),
      startTimeLocal: localStart.time,
      endTimeLocal: localEnd.time,
      title: toNullableText(row.bookingName) ?? "Lesson booking",
      counterpartName,
      sourceLabel: blockBookingRequestId ? "Accepted booking" : "Direct booking",
      note: toNullableText(row.note),
      detailsHref: blockBookingRequestId
        ? memberBookingRoute(blockBookingRequestId, { returnTo: memberScheduleRoute() })
        : null,
      detailsLabel: blockBookingRequestId ? "Open booking" : null
    });
  }

  for (const row of acceptedRequestRows) {
    const blockBookingRequestId = toPositiveInteger(row.blockBookingRequestId);
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    const requesterUserId = toPositiveInteger(row.requesterUserId);
    if (!blockBookingRequestId || !tutorUserId || !requesterUserId) {
      continue;
    }

    const timeZone = toNullableText(row.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;
    const proposal = mapProposal(row);
    const openEndedCap = addDaysToDateOnly(
      proposal.preferredStartDate,
      BOOKING_REQUEST_OPEN_ENDED_HORIZON_DAYS
    );
    const boundedRangeEnd = proposal.noEndDate && compareDateOnly(openEndedCap, weekEndDate) < 0
      ? openEndedCap
      : weekEndDate;
    const occurrences = buildBookingRequestOccurrencesForRange({
      proposal,
      timeZone,
      rangeStartLocal: weekStartDate,
      rangeEndLocal: boundedRangeEnd
    });
    const counterpartName = tutorUserId === userId ? getRequesterName(row) : getTutorName(row);

    for (const occurrence of occurrences) {
      const localStart = formatUtcInTimeZone(occurrence.startAtUtc, timeZone);
      const localEnd = formatUtcInTimeZone(occurrence.endAtUtc, timeZone);

      entries.push({
        entryId: `request-${blockBookingRequestId}-${occurrence.localDate}-${localStart.time}`,
        localDate: localStart.date,
        dateLabel: formatDateOnlyLabel(localStart.date),
        weekdayLabel: formatWeekdayLabel(localStart.date),
        startTimeLocal: localStart.time,
        endTimeLocal: localEnd.time,
        title: toNullableText(row.bookingName) ?? "Accepted booking",
        counterpartName,
        sourceLabel: "Accepted booking",
        note: toNullableText(row.note),
        detailsHref: memberBookingRoute(blockBookingRequestId, { returnTo: memberScheduleRoute() }),
        detailsLabel: "Open booking"
      });
    }
  }

  const dayMap = new Map<string, MemberDiaryDay>();
  for (let index = 0; index < 7; index += 1) {
    const localDate = addDaysToDateOnly(weekStartDate, index);
    dayMap.set(localDate, {
      localDate,
      weekdayLabel: formatWeekdayLabel(localDate),
      dateLabel: formatDateOnlyLabel(localDate),
      entries: []
    });
  }

  for (const entry of entries.sort((left, right) => {
    if (left.localDate !== right.localDate) {
      return left.localDate.localeCompare(right.localDate);
    }

    return left.startTimeLocal.localeCompare(right.startTimeLocal);
  })) {
    dayMap.get(entry.localDate)?.entries.push(entry);
  }

  return {
    weekStartDate,
    weekEndDate,
    totalEntryCount: entries.length,
    days: Array.from(dayMap.values())
  };
}

export function buildBookingRequestFromPublicWizard(input: {
  tutorUserId: number;
  requesterUserId: number;
  selectedDate: string;
  preferredStartTimeLocal: string;
  preferredEndTimeLocal: string;
  repeatMode: "one-off" | "repeat";
  repeatEvery: number;
  repeatUnit: BookingRequestRepeatUnit | null;
  repeatEndMode: "open-ended" | "last-day";
  repeatEndDate: string | null;
  lessonLocation: BookingRequestLessonLocation;
  message: string;
}): CreateBookingRequestInput {
  const repeatUnit = input.repeatMode === "repeat" ? input.repeatUnit : null;
  const selectedWeekday = new Date(`${input.selectedDate}T00:00:00Z`).getUTCDay();
  const preferredEndDate =
    repeatUnit !== null && input.repeatEndMode === "last-day" ? input.repeatEndDate : null;
  const noEndDate = repeatUnit !== null ? input.repeatEndMode === "open-ended" : false;

  return {
    tutorUserId: input.tutorUserId,
    requesterUserId: input.requesterUserId,
    lessonsRequested: 1,
    lessonDurationMinutes: minutesBetweenTimes(input.preferredStartTimeLocal, input.preferredEndTimeLocal),
    preferredStartDate: input.selectedDate,
    preferredEndDate,
    noEndDate,
    weekdays: repeatUnit === "weeks" ? [selectedWeekday] : [],
    preferredStartTimeLocal: input.preferredStartTimeLocal,
    preferredEndTimeLocal: input.preferredEndTimeLocal,
    repeatEveryWeeks: repeatUnit !== null ? input.repeatEvery : 1,
    repeatUnit,
    lessonLocation: input.lessonLocation,
    message: input.message
  };
}

export function getCurrentWeekDateForTutorTimeZone(timeZone: string): string {
  return getCurrentDateInTimeZone(timeZone);
}
