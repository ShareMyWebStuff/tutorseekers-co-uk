import "server-only";

import { getPool, query, type DbRow } from "@acme/db";
import type { PoolConnection } from "mysql2/promise";

import { DEFAULT_AVAILABILITY_TIME_ZONE } from "@/lib/member/availability-models";
import {
  compareDateOnly,
  formatUtcInTimeZone,
  getCurrentDateInTimeZone
} from "@/lib/member/availability-time";
import {
  type AcceptedBookingPersistenceSource,
  deleteAcceptedBookingLessonsAfterDate,
  getAcceptedBookingDefaultName,
  getAcceptedBookingGenerationEndDate,
  mapAcceptedBookingPersistenceRow,
  syncAcceptedBookingLessons,
  type AcceptedBookingPersistenceRow
} from "@/lib/member/bookings-sync";
import {
  collectKnowledgeContentImageIds,
  createEmptyKnowledgeContent,
  extractKnowledgeContentText,
  hydrateKnowledgeContentImageSources,
  parseKnowledgeContentJson,
  stringifyKnowledgeContent
} from "@/lib/knowledge-centre/content";
import type { KnowledgeCentreRichContent } from "@/lib/knowledge-centre/types";
import { sendMailMessageForUser } from "@/lib/mail/service";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import {
  formatBookingRequestLessonLocationLabel,
  formatBookingRequestDateRange,
  formatBookingRequestRepeatLabel,
  formatBookingRequestScheduleSummary,
  formatBookingRequestTimeRange,
  fromBookingRequestStatusCode,
  type BookingRequestParticipantRole,
  type BookingRequestProposal
} from "@/lib/member/booking-request-shared";

type AcceptedBookingRow = DbRow & {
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
  lessonLocation?: unknown;
  bookingName?: unknown;
  bookingOverviewContentJson?: unknown;
  courseRequirementsContentJson?: unknown;
  lessonsGeneratedUntilDate?: unknown;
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

type BookingLessonRow = DbRow & {
  lessonBookingId?: unknown;
  blockBookingRequestId?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  bookedStartUtc?: unknown;
  bookedEndUtc?: unknown;
  note?: unknown;
  lessonNotesContentJson?: unknown;
  homeworkContentJson?: unknown;
  homeworkReviewContentJson?: unknown;
  nextLessonContentJson?: unknown;
  paidAt?: unknown;
  cancelledAt?: unknown;
};

type LessonHomeworkMessageRow = DbRow & {
  homeworkMessageId?: unknown;
  lessonBookingId?: unknown;
  authorUserId?: unknown;
  message?: unknown;
  createdAt?: unknown;
  authorPreferredName?: unknown;
  authorFirstname?: unknown;
  authorLastname?: unknown;
  authorName?: unknown;
};

type LessonMutationRow = DbRow & {
  lessonBookingId?: unknown;
  blockBookingRequestId?: unknown;
  tutorUserId?: unknown;
  requesterUserId?: unknown;
  studentUserId?: unknown;
  bookingStatus?: unknown;
  bookingName?: unknown;
  bookedStartUtc?: unknown;
};

type ContentMediaRow = DbRow & {
  mediaId?: unknown;
  userId?: unknown;
  fileSuffix?: unknown;
};

export type MemberBookingLessonField = "lessonNotes" | "homework" | "homeworkReview" | "nextLesson";

export type MemberBookingHomeworkMessageItem = {
  homeworkMessageId: number;
  authorUserId: number;
  authorLabel: string;
  createdAtLabel: string;
  message: string;
  sentByCurrentUser: boolean;
};

export type MemberBookingLessonItem = {
  lessonBookingId: number;
  localDate: string;
  dateLabel: string;
  weekdayLabel: string;
  startTimeLocal: string;
  endTimeLocal: string;
  isPaid: boolean;
  lessonNotesContent: KnowledgeCentreRichContent;
  homeworkContent: KnowledgeCentreRichContent;
  homeworkReviewContent: KnowledgeCentreRichContent;
  nextLessonContent: KnowledgeCentreRichContent;
  homeworkMessages: MemberBookingHomeworkMessageItem[];
};

export type MemberBookingDetailPageData = {
  bookingId: number;
  bookingName: string;
  currentUserRole: BookingRequestParticipantRole;
  counterpartName: string;
  tutorName: string;
  requesterName: string;
  dateRangeLabel: string;
  repeatLabel: string;
  timeRangeLabel: string;
  locationLabel: string;
  scheduleSummary: string;
  preferredStartDate: string;
  lessonsGeneratedUntilDate: string | null;
  generatedUntilLabel: string | null;
  isOpenEnded: boolean;
  canConnect: boolean;
  canEditBookingName: boolean;
  canViewOverview: boolean;
  canEditOverview: boolean;
  canEditCourseRequirements: boolean;
  canEditLessonFields: boolean;
  canViewNextLesson: boolean;
  canAddHomeworkMessages: boolean;
  canSetPaid: boolean;
  canSetLastLesson: boolean;
  bookingOverviewContent: KnowledgeCentreRichContent;
  courseRequirementsContent: KnowledgeCentreRichContent;
  lessons: MemberBookingLessonItem[];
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

  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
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

function getCurrentUserRole(row: AcceptedBookingRow, actorUserId: number): BookingRequestParticipantRole {
  const tutorUserId = toPositiveInteger(row.tutorUserId);
  if (tutorUserId === actorUserId) {
    return "tutor";
  }

  return "requester";
}

function getCounterpartUserId(row: AcceptedBookingRow, actorUserId: number): number {
  const tutorUserId = toPositiveInteger(row.tutorUserId);
  const requesterUserId = toPositiveInteger(row.requesterUserId);

  if (!tutorUserId || !requesterUserId) {
    throw new Error("Booking participants could not be found.");
  }

  return tutorUserId === actorUserId ? requesterUserId : tutorUserId;
}

function getTutorName(row: AcceptedBookingRow): string {
  return getDisplayNameFromParts(
    row.tutorPreferredName,
    row.tutorFirstname,
    row.tutorLastname,
    row.tutorName,
    "Tutor"
  );
}

function getRequesterName(row: AcceptedBookingRow): string {
  return getDisplayNameFromParts(
    row.requesterPreferredName,
    row.requesterFirstname,
    row.requesterLastname,
    row.requesterName,
    "Student"
  );
}

function ensureAcceptedBookingParticipant(
  row: AcceptedBookingRow | null | undefined,
  actorUserId: number
): AcceptedBookingRow {
  const bookingId = toPositiveInteger(row?.blockBookingRequestId);
  const tutorUserId = toPositiveInteger(row?.tutorUserId);
  const requesterUserId = toPositiveInteger(row?.requesterUserId);
  const studentUserId = toPositiveInteger(row?.studentUserId);

  if (!row || !bookingId || !tutorUserId || !requesterUserId) {
    throw new Error("Booking could not be found.");
  }

  if (tutorUserId !== actorUserId && requesterUserId !== actorUserId && studentUserId !== actorUserId) {
    throw new Error("You do not have access to this booking.");
  }

  if (fromBookingRequestStatusCode(row.bookingStatus) !== "accepted") {
    throw new Error("Only confirmed bookings can be opened here.");
  }

  return row;
}

function ensureAcceptedLessonParticipant(
  row: LessonMutationRow | null | undefined,
  actorUserId: number
): LessonMutationRow {
  const lessonBookingId = toPositiveInteger(row?.lessonBookingId);
  const tutorUserId = toPositiveInteger(row?.tutorUserId);
  const requesterUserId = toPositiveInteger(row?.requesterUserId);
  const studentUserId = toPositiveInteger(row?.studentUserId);

  if (!row || !lessonBookingId || !tutorUserId || !requesterUserId) {
    throw new Error("Lesson could not be found.");
  }

  if (tutorUserId !== actorUserId && requesterUserId !== actorUserId && studentUserId !== actorUserId) {
    throw new Error("You do not have access to this lesson.");
  }

  if (fromBookingRequestStatusCode(row.bookingStatus) !== "accepted") {
    throw new Error("This lesson does not belong to a confirmed booking.");
  }

  return row;
}

function formatLongDate(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${value}T00:00:00Z`));
}

function formatWeekdayLabel(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    timeZone: "UTC"
  }).format(new Date(`${value}T00:00:00Z`));
}

function formatDateTimeLabel(value: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(value);
}

function formatProposal(row: AcceptedBookingPersistenceRow): BookingRequestProposal {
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

async function loadAcceptedBookingRow(
  bookingId: number
): Promise<AcceptedBookingRow | null> {
  const rows = await query<AcceptedBookingRow>(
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
        request.lessonLocation,
        request.bookingName,
        request.bookingOverviewContentJson,
        request.courseRequirementsContentJson,
        request.lessonsGeneratedUntilDate,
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
      WHERE request.blockBookingRequestId = ?
      LIMIT 1
    `,
    [bookingId]
  );

  return rows[0] ?? null;
}

async function loadAcceptedBookingLessons(
  bookingId: number
): Promise<BookingLessonRow[]> {
  return query<BookingLessonRow>(
    `
      SELECT
        lessonBookingId,
        blockBookingRequestId,
        tutorUserId,
        requesterUserId,
        bookedStartUtc,
        bookedEndUtc,
        note,
        lessonNotesContentJson,
        homeworkContentJson,
        homeworkReviewContentJson,
        nextLessonContentJson,
        paidAt,
        cancelledAt
      FROM user_lesson_booking
      WHERE blockBookingRequestId = ?
        AND cancelledAt IS NULL
      ORDER BY bookedStartUtc ASC, lessonBookingId ASC
    `,
    [bookingId]
  );
}

async function loadLessonHomeworkMessages(
  lessonBookingIds: number[],
  actorUserId: number
): Promise<Map<number, MemberBookingHomeworkMessageItem[]>> {
  if (lessonBookingIds.length === 0) {
    return new Map();
  }

  const placeholders = lessonBookingIds.map(() => "?").join(", ");
  const rows = await query<LessonHomeworkMessageRow>(
    `
      SELECT
        message.homeworkMessageId,
        message.lessonBookingId,
        message.authorUserId,
        message.message,
        message.createdAt,
        authorDetails.preferredName AS authorPreferredName,
        authorDetails.firstname AS authorFirstname,
        authorDetails.lastname AS authorLastname,
        author.name AS authorName
      FROM user_lesson_homework_message message
      INNER JOIN user author ON author.userId = message.authorUserId
      LEFT JOIN user_details authorDetails ON authorDetails.userId = author.userId
      WHERE message.lessonBookingId IN (${placeholders})
      ORDER BY message.createdAt ASC, message.homeworkMessageId ASC
    `,
    [...lessonBookingIds]
  );

  const mapped = new Map<number, MemberBookingHomeworkMessageItem[]>();

  for (const row of rows) {
    const lessonBookingId = toPositiveInteger(row.lessonBookingId);
    const homeworkMessageId = toPositiveInteger(row.homeworkMessageId);
    const authorUserId = toPositiveInteger(row.authorUserId);
    const createdAt = toDate(row.createdAt);

    if (!lessonBookingId || !homeworkMessageId || !authorUserId || !createdAt) {
      continue;
    }

    const current = mapped.get(lessonBookingId) ?? [];
    current.push({
      homeworkMessageId,
      authorUserId,
      authorLabel: getDisplayNameFromParts(
        row.authorPreferredName,
        row.authorFirstname,
        row.authorLastname,
        row.authorName,
        `User ${authorUserId}`
      ),
      createdAtLabel: formatDateTimeLabel(createdAt),
      message: toText(row.message),
      sentByCurrentUser: authorUserId === actorUserId
    });
    mapped.set(lessonBookingId, current);
  }

  return mapped;
}

async function buildKnowledgeContentPreviewMap(
  ownerUserId: number,
  contents: KnowledgeCentreRichContent[]
): Promise<Map<number, string | null>> {
  const imageIds = Array.from(
    new Set(contents.flatMap((content) => collectKnowledgeContentImageIds(content)))
  );

  if (imageIds.length === 0) {
    return new Map();
  }

  const placeholders = imageIds.map(() => "?").join(", ");
  const rows = await query<ContentMediaRow>(
    `
      SELECT mediaId, userId, fileSuffix
      FROM user_media_profile
      WHERE userId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
        AND mediaId IN (${placeholders})
    `,
    [ownerUserId, mediaCategory.BLOG_IMAGES, mediaType.BLOG_IMAGE, ...imageIds]
  );

  const previewUrlByMediaId = new Map<number, string | null>();

  await Promise.all(
    rows.map(async (row) => {
      const mediaId = toPositiveInteger(row.mediaId);
      const mediaUserId = toPositiveInteger(row.userId);
      const fileSuffix = toNullableText(row.fileSuffix);

      if (!mediaId || !mediaUserId || !fileSuffix) {
        return;
      }

      try {
        previewUrlByMediaId.set(
          mediaId,
          await createMediaDownloadSignedUrl({
            mediaCatId: mediaCategory.BLOG_IMAGES,
            userId: mediaUserId,
            mediaTypeId: mediaType.BLOG_IMAGE,
            mediaId,
            fileSuffix
          })
        );
      } catch {
        previewUrlByMediaId.set(mediaId, null);
      }
    })
  );

  return previewUrlByMediaId;
}

async function ensureAcceptedBookingMaterialized(
  bookingId: number,
  actorUserId: number
): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<AcceptedBookingRow[]>(
      `
        SELECT *
        FROM user_block_booking_request
        WHERE blockBookingRequestId = ?
        LIMIT 1
        FOR UPDATE
      `,
      [bookingId]
    );

    const requestRow = ensureAcceptedBookingParticipant(rows[0], actorUserId);
    const booking = mapAcceptedBookingPersistenceRow(
      requestRow as AcceptedBookingPersistenceSource
    );
    if (!booking) {
      throw new Error("Booking details are incomplete.");
    }

    const bookingName = await getAcceptedBookingDefaultName(connection, booking);
    const generateUntilDate =
      booking.lessonsGeneratedUntilDate ?? getAcceptedBookingGenerationEndDate(booking);

    if (booking.bookingName !== bookingName || booking.lessonsGeneratedUntilDate !== generateUntilDate) {
      await connection.execute(
        `
          UPDATE user_block_booking_request
          SET bookingName = ?,
              lessonsGeneratedUntilDate = ?
          WHERE blockBookingRequestId = ?
        `,
        [bookingName, generateUntilDate, bookingId]
      );
    }

    await syncAcceptedBookingLessons(connection, {
      booking: {
        ...booking,
        bookingName,
        lessonsGeneratedUntilDate: generateUntilDate
      },
      actorUserId,
      generateUntilDate
    });

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function buildNotificationPreview(message: string, limit: number): string {
  const trimmed = message.trim();
  if (trimmed.length <= limit) {
    return trimmed;
  }

  return `${trimmed.slice(0, Math.max(0, limit - 3)).trimEnd()}...`;
}

async function sendBookingNotification(params: {
  senderUserId: number;
  recipientUserId: number;
  message: string;
}): Promise<boolean> {
  try {
    await sendMailMessageForUser({
      senderUserId: params.senderUserId,
      recipientId: params.recipientUserId,
      recipientKind: "user",
      message: params.message
    });
    return true;
  } catch {
    return false;
  }
}

function getBookingParticipantUserIds(
  row: {
    tutorUserId?: unknown;
    requesterUserId?: unknown;
    studentUserId?: unknown;
  },
  options?: { excludeUserId?: number }
): number[] {
  const uniqueUserIds = new Set<number>();

  for (const value of [row.tutorUserId, row.requesterUserId, row.studentUserId]) {
    const userId = toPositiveInteger(value);
    if (!userId || userId === options?.excludeUserId) {
      continue;
    }

    uniqueUserIds.add(userId);
  }

  return Array.from(uniqueUserIds);
}

async function sendBookingNotifications(params: {
  senderUserId: number;
  recipientUserIds: number[];
  message: string;
}): Promise<boolean> {
  const recipientUserIds = Array.from(
    new Set(params.recipientUserIds.filter((userId) => userId > 0 && userId !== params.senderUserId))
  );

  if (recipientUserIds.length === 0) {
    return false;
  }

  const results = await Promise.all(
    recipientUserIds.map((recipientUserId) =>
      sendBookingNotification({
        senderUserId: params.senderUserId,
        recipientUserId,
        message: params.message
      })
    )
  );

  return results.some(Boolean);
}

function getLessonContentColumn(field: MemberBookingLessonField): string {
  switch (field) {
    case "lessonNotes":
      return "lessonNotesContentJson";
    case "homework":
      return "homeworkContentJson";
    case "homeworkReview":
      return "homeworkReviewContentJson";
    case "nextLesson":
      return "nextLessonContentJson";
    default:
      return "lessonNotesContentJson";
  }
}

async function loadAcceptedBookingForUpdate(
  connection: PoolConnection,
  bookingId: number,
  actorUserId: number
): Promise<{ row: AcceptedBookingRow; role: BookingRequestParticipantRole; booking: AcceptedBookingPersistenceRow }> {
  const [rows] = await connection.query<AcceptedBookingRow[]>(
    `
      SELECT request.*, settings.timeZone AS tutorTimeZone
      FROM user_block_booking_request
      AS request
      LEFT JOIN user_tutor_availability_setting settings ON settings.userId = request.tutorUserId
      WHERE blockBookingRequestId = ?
      LIMIT 1
      FOR UPDATE
    `,
    [bookingId]
  );

  const row = ensureAcceptedBookingParticipant(rows[0], actorUserId);
  const booking = mapAcceptedBookingPersistenceRow(row as AcceptedBookingPersistenceSource);
  if (!booking) {
    throw new Error("Booking details are incomplete.");
  }

  return {
    row,
    role: getCurrentUserRole(row, actorUserId),
    booking
  };
}

export async function getMemberBookingPageData(
  actorUserId: number,
  bookingId: number
): Promise<MemberBookingDetailPageData> {
  await ensureAcceptedBookingMaterialized(bookingId, actorUserId);

  const [row, lessons] = await Promise.all([
    loadAcceptedBookingRow(bookingId),
    loadAcceptedBookingLessons(bookingId)
  ]);

  const bookingRow = ensureAcceptedBookingParticipant(row, actorUserId);
  const booking = mapAcceptedBookingPersistenceRow(
    bookingRow as AcceptedBookingPersistenceSource
  );
  if (!booking) {
    throw new Error("Booking details are incomplete.");
  }

  const currentUserRole = getCurrentUserRole(bookingRow, actorUserId);
  const canEditBookingName = currentUserRole === "tutor";
  const canViewOverview = currentUserRole === "tutor";
  const canEditOverview = currentUserRole === "tutor";
  const canEditCourseRequirements = currentUserRole === "tutor";
  const canEditLessonFields = currentUserRole === "tutor";
  const canViewNextLesson = currentUserRole === "tutor";
  const canAddHomeworkMessages = true;
  const canSetPaid = currentUserRole === "tutor";
  const canSetLastLesson = booking.noEndDate && booking.repeatUnit !== null;
  const bookingName =
    toNullableText(bookingRow.bookingName) ?? `Student ${booking.blockBookingRequestId}`;
  const tutorName = getTutorName(bookingRow);
  const requesterName = getRequesterName(bookingRow);
  const counterpartName = currentUserRole === "tutor" ? requesterName : tutorName;
  const timeZone = toNullableText(bookingRow.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;
  const proposal = formatProposal(booking);

  const rawBookingOverviewContent = parseKnowledgeContentJson(
    toNullableText(bookingRow.bookingOverviewContentJson)
  );
  const rawCourseRequirementsContent = parseKnowledgeContentJson(
    toNullableText(bookingRow.courseRequirementsContentJson)
  );
  const rawLessonItems = lessons
    .map((lesson) => {
      const lessonBookingId = toPositiveInteger(lesson.lessonBookingId);
      const bookedStartUtc = toDate(lesson.bookedStartUtc);
      const bookedEndUtc = toDate(lesson.bookedEndUtc);
      if (!lessonBookingId || !bookedStartUtc || !bookedEndUtc) {
        return null;
      }

      return {
        lessonBookingId,
        bookedStartUtc,
        bookedEndUtc,
        isPaid: toDate(lesson.paidAt) !== null,
        lessonNotesContent: parseKnowledgeContentJson(toNullableText(lesson.lessonNotesContentJson)),
        homeworkContent: parseKnowledgeContentJson(toNullableText(lesson.homeworkContentJson)),
        homeworkReviewContent: parseKnowledgeContentJson(toNullableText(lesson.homeworkReviewContentJson)),
        nextLessonContent: parseKnowledgeContentJson(toNullableText(lesson.nextLessonContentJson))
      };
    })
    .filter(
      (
        lesson
      ): lesson is {
        lessonBookingId: number;
        bookedStartUtc: Date;
        bookedEndUtc: Date;
        isPaid: boolean;
        lessonNotesContent: KnowledgeCentreRichContent;
        homeworkContent: KnowledgeCentreRichContent;
        homeworkReviewContent: KnowledgeCentreRichContent;
        nextLessonContent: KnowledgeCentreRichContent;
      } => lesson !== null
    );
  const homeworkMessagesByLessonId = await loadLessonHomeworkMessages(
    rawLessonItems.map((lesson) => lesson.lessonBookingId),
    actorUserId
  );

  const visibleContents: KnowledgeCentreRichContent[] = [rawCourseRequirementsContent];
  if (canViewOverview) {
    visibleContents.push(rawBookingOverviewContent);
  }
  for (const lesson of rawLessonItems) {
    visibleContents.push(lesson.lessonNotesContent, lesson.homeworkContent, lesson.homeworkReviewContent);
    if (canViewNextLesson) {
      visibleContents.push(lesson.nextLessonContent);
    }
  }

  const previewUrlByMediaId = await buildKnowledgeContentPreviewMap(booking.tutorUserId, visibleContents);

  return {
    bookingId: booking.blockBookingRequestId,
    bookingName,
    currentUserRole,
    counterpartName,
    tutorName,
    requesterName,
    dateRangeLabel: formatBookingRequestDateRange(proposal),
    repeatLabel: formatBookingRequestRepeatLabel(proposal),
    timeRangeLabel: formatBookingRequestTimeRange(proposal),
    locationLabel: formatBookingRequestLessonLocationLabel(booking.lessonLocation),
    scheduleSummary: formatBookingRequestScheduleSummary(proposal),
    preferredStartDate: booking.preferredStartDate,
    lessonsGeneratedUntilDate: booking.lessonsGeneratedUntilDate,
    generatedUntilLabel: booking.lessonsGeneratedUntilDate
      ? formatLongDate(booking.lessonsGeneratedUntilDate)
      : null,
    isOpenEnded: booking.noEndDate,
    canConnect: booking.lessonLocation === "online",
    canEditBookingName,
    canViewOverview,
    canEditOverview,
    canEditCourseRequirements,
    canEditLessonFields,
    canViewNextLesson,
    canAddHomeworkMessages,
    canSetPaid,
    canSetLastLesson,
    bookingOverviewContent: canViewOverview
      ? hydrateKnowledgeContentImageSources(rawBookingOverviewContent, previewUrlByMediaId)
      : createEmptyKnowledgeContent(),
    courseRequirementsContent: hydrateKnowledgeContentImageSources(
      rawCourseRequirementsContent,
      previewUrlByMediaId
    ),
    lessons: rawLessonItems.map((lesson) => {
      const localStart = formatUtcInTimeZone(lesson.bookedStartUtc, timeZone);
      const localEnd = formatUtcInTimeZone(lesson.bookedEndUtc, timeZone);

      return {
        lessonBookingId: lesson.lessonBookingId,
        localDate: localStart.date,
        dateLabel: formatLongDate(localStart.date),
        weekdayLabel: formatWeekdayLabel(localStart.date),
        startTimeLocal: localStart.time,
        endTimeLocal: localEnd.time,
        isPaid: lesson.isPaid,
        lessonNotesContent: hydrateKnowledgeContentImageSources(
          lesson.lessonNotesContent,
          previewUrlByMediaId
        ),
        homeworkContent: hydrateKnowledgeContentImageSources(
          lesson.homeworkContent,
          previewUrlByMediaId
        ),
        homeworkReviewContent: hydrateKnowledgeContentImageSources(
          lesson.homeworkReviewContent,
          previewUrlByMediaId
        ),
        nextLessonContent: canViewNextLesson
          ? hydrateKnowledgeContentImageSources(lesson.nextLessonContent, previewUrlByMediaId)
          : createEmptyKnowledgeContent(),
        homeworkMessages: homeworkMessagesByLessonId.get(lesson.lessonBookingId) ?? []
      };
    })
  };
}

export async function updateMemberBookingName(input: {
  bookingId: number;
  actorUserId: number;
  bookingName: string;
}): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const { role } = await loadAcceptedBookingForUpdate(connection, input.bookingId, input.actorUserId);
    if (role !== "tutor") {
      throw new Error("Only the tutor can rename this booking.");
    }

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET bookingName = ?
        WHERE blockBookingRequestId = ?
      `,
      [input.bookingName.trim(), input.bookingId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateMemberBookingOverview(input: {
  bookingId: number;
  actorUserId: number;
  content: KnowledgeCentreRichContent;
}): Promise<void> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const { role } = await loadAcceptedBookingForUpdate(connection, input.bookingId, input.actorUserId);
    if (role !== "tutor") {
      throw new Error("Only the tutor can update the overview.");
    }

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET bookingOverviewContentJson = ?
        WHERE blockBookingRequestId = ?
      `,
      [stringifyKnowledgeContent(input.content), input.bookingId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateMemberBookingCourseRequirements(input: {
  bookingId: number;
  actorUserId: number;
  content: KnowledgeCentreRichContent;
}): Promise<{ notificationSent: boolean }> {
  const connection = await getPool().getConnection();
  let recipientUserId: number | null = null;
  let bookingName = `Student ${input.bookingId}`;

  try {
    await connection.beginTransaction();

    const { row, role } = await loadAcceptedBookingForUpdate(connection, input.bookingId, input.actorUserId);
    if (role !== "tutor") {
      throw new Error("Only the tutor can update the course requirements.");
    }

    recipientUserId = getCounterpartUserId(row, input.actorUserId);
    bookingName = toNullableText(row.bookingName) ?? bookingName;

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET courseRequirementsContentJson = ?
        WHERE blockBookingRequestId = ?
      `,
      [stringifyKnowledgeContent(input.content), input.bookingId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (!recipientUserId) {
    return { notificationSent: false };
  }

  const summary = extractKnowledgeContentText(input.content);
  const message =
    summary.length > 0
      ? `Course requirements for "${bookingName}" have been updated.\n\n${buildNotificationPreview(summary, 1200)}`
      : `Course requirements for "${bookingName}" have been updated.`;

  return {
    notificationSent: await sendBookingNotification({
      senderUserId: input.actorUserId,
      recipientUserId,
      message
    })
  };
}

export async function updateMemberBookingLessonContent(input: {
  lessonBookingId: number;
  actorUserId: number;
  field: MemberBookingLessonField;
  content: KnowledgeCentreRichContent;
}): Promise<{ bookingId: number }> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<LessonMutationRow[]>(
      `
        SELECT
          lesson.lessonBookingId,
          lesson.blockBookingRequestId,
          request.tutorUserId,
          request.requesterUserId,
          request.studentUserId,
          request.bookingStatus,
          request.bookingName
        FROM user_lesson_booking lesson
        INNER JOIN user_block_booking_request request
          ON request.blockBookingRequestId = lesson.blockBookingRequestId
        WHERE lesson.lessonBookingId = ?
        LIMIT 1
        FOR UPDATE
      `,
      [input.lessonBookingId]
    );

    const row = ensureAcceptedLessonParticipant(rows[0], input.actorUserId);
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    const bookingId = toPositiveInteger(row.blockBookingRequestId);

    if (!tutorUserId || !bookingId) {
      throw new Error("Lesson booking details could not be found.");
    }

    if (tutorUserId !== input.actorUserId) {
      throw new Error("Only the tutor can update lesson details.");
    }

    await connection.execute(
      `
        UPDATE user_lesson_booking
        SET ${getLessonContentColumn(input.field)} = ?
        WHERE lessonBookingId = ?
      `,
      [stringifyKnowledgeContent(input.content), input.lessonBookingId]
    );

    await connection.commit();
    return { bookingId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateMemberBookingLessonPaid(input: {
  lessonBookingId: number;
  actorUserId: number;
  paid: boolean;
}): Promise<{ bookingId: number }> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<LessonMutationRow[]>(
      `
        SELECT
          lesson.lessonBookingId,
          lesson.blockBookingRequestId,
          request.tutorUserId,
          request.requesterUserId,
          request.studentUserId,
          request.bookingStatus
        FROM user_lesson_booking lesson
        INNER JOIN user_block_booking_request request
          ON request.blockBookingRequestId = lesson.blockBookingRequestId
        WHERE lesson.lessonBookingId = ?
        LIMIT 1
        FOR UPDATE
      `,
      [input.lessonBookingId]
    );

    const row = ensureAcceptedLessonParticipant(rows[0], input.actorUserId);
    const tutorUserId = toPositiveInteger(row.tutorUserId);
    const bookingId = toPositiveInteger(row.blockBookingRequestId);

    if (!tutorUserId || !bookingId) {
      throw new Error("Lesson booking details could not be found.");
    }

    if (tutorUserId !== input.actorUserId) {
      throw new Error("Only the tutor can mark lessons as paid.");
    }

    await connection.execute(
      `
        UPDATE user_lesson_booking
        SET paidAt = CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE NULL END
        WHERE lessonBookingId = ?
      `,
      [input.paid ? 1 : 0, input.lessonBookingId]
    );

    await connection.commit();
    return { bookingId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function addMemberBookingHomeworkMessage(input: {
  lessonBookingId: number;
  actorUserId: number;
  message: string;
}): Promise<{ bookingId: number; notificationSent: boolean }> {
  const connection = await getPool().getConnection();
  let bookingId: number | null = null;
  let bookingName = `Student ${input.lessonBookingId}`;
  let bookedStartUtc: Date | null = null;
  let recipientUserIds: number[] = [];

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query<LessonMutationRow[]>(
      `
        SELECT
          lesson.lessonBookingId,
          lesson.blockBookingRequestId,
          lesson.bookedStartUtc,
          request.tutorUserId,
          request.requesterUserId,
          request.studentUserId,
          request.bookingStatus,
          request.bookingName
        FROM user_lesson_booking lesson
        INNER JOIN user_block_booking_request request
          ON request.blockBookingRequestId = lesson.blockBookingRequestId
        WHERE lesson.lessonBookingId = ?
        LIMIT 1
        FOR UPDATE
      `,
      [input.lessonBookingId]
    );

    const row = ensureAcceptedLessonParticipant(rows[0], input.actorUserId);
    bookingId = toPositiveInteger(row.blockBookingRequestId);
    bookedStartUtc = toDate(row.bookedStartUtc);

    if (!bookingId || !bookedStartUtc) {
      throw new Error("Lesson booking details could not be found.");
    }

    bookingName = toNullableText(row.bookingName) ?? bookingName;
    recipientUserIds = getBookingParticipantUserIds(row, {
      excludeUserId: input.actorUserId
    });

    await connection.execute(
      `
        INSERT INTO user_lesson_homework_message (
          lessonBookingId,
          authorUserId,
          message
        ) VALUES (?, ?, ?)
      `,
      [input.lessonBookingId, input.actorUserId, input.message.trim()]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (!bookingId || !bookedStartUtc) {
    throw new Error("Lesson booking details could not be found.");
  }

  const notificationSent = await sendBookingNotifications({
    senderUserId: input.actorUserId,
    recipientUserIds,
    message:
      `Homework question on "${bookingName}" for ${formatDateTimeLabel(bookedStartUtc)}.` +
      `\n\n${buildNotificationPreview(input.message, 1200)}`
  });

  return {
    bookingId,
    notificationSent
  };
}

export async function setMemberBookingLastLessonDate(input: {
  bookingId: number;
  actorUserId: number;
  lastLessonDate: string;
}): Promise<{ notificationSent: boolean }> {
  const connection = await getPool().getConnection();
  let recipientUserId: number | null = null;
  let bookingName = `Student ${input.bookingId}`;

  try {
    await connection.beginTransaction();

    const { row, booking } = await loadAcceptedBookingForUpdate(
      connection,
      input.bookingId,
      input.actorUserId
    );

    if (!booking.noEndDate || booking.repeatUnit === null) {
      throw new Error("Only open-ended repeating bookings can have a last lesson date.");
    }

    const timeZone = toNullableText(row.tutorTimeZone) ?? DEFAULT_AVAILABILITY_TIME_ZONE;
    const todayLocal = getCurrentDateInTimeZone(timeZone);

    if (compareDateOnly(input.lastLessonDate, todayLocal) < 0) {
      throw new Error("The last lesson date must be today or in the future.");
    }

    if (compareDateOnly(input.lastLessonDate, booking.preferredStartDate) < 0) {
      throw new Error("The last lesson date must be on or after the first lesson date.");
    }

    recipientUserId = getCounterpartUserId(row, input.actorUserId);
    bookingName = toNullableText(row.bookingName) ?? bookingName;

    const currentGeneratedUntilDate =
      booking.lessonsGeneratedUntilDate ?? getAcceptedBookingGenerationEndDate(booking);
    const updatedBooking: AcceptedBookingPersistenceRow = {
      ...booking,
      preferredEndDate: input.lastLessonDate,
      noEndDate: false,
      lessonsGeneratedUntilDate: input.lastLessonDate
    };

    await connection.execute(
      `
        UPDATE user_block_booking_request
        SET preferredEndDate = ?,
            noEndDate = 0,
            lessonsGeneratedUntilDate = ?
        WHERE blockBookingRequestId = ?
      `,
      [input.lastLessonDate, input.lastLessonDate, input.bookingId]
    );

    if (compareDateOnly(input.lastLessonDate, currentGeneratedUntilDate) > 0) {
      await syncAcceptedBookingLessons(connection, {
        booking: updatedBooking,
        actorUserId: input.actorUserId,
        generateUntilDate: input.lastLessonDate
      });
    }

    await deleteAcceptedBookingLessonsAfterDate(connection, {
      booking: updatedBooking,
      timeZone,
      lastLessonDate: input.lastLessonDate
    });

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  if (!recipientUserId) {
    return { notificationSent: false };
  }

  return {
    notificationSent: await sendBookingNotification({
      senderUserId: input.actorUserId,
      recipientUserId,
      message: `The last lesson for "${bookingName}" has been set to ${formatLongDate(input.lastLessonDate)}.`
    })
  };
}

export async function ensureMemberBookingMaterializedForUser(
  actorUserId: number,
  bookingId: number
): Promise<void> {
  await ensureAcceptedBookingMaterialized(bookingId, actorUserId);
}
