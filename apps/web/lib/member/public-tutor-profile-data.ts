import "server-only";

import { query, type DbRow } from "@acme/db";

import type { TutorBookingPageData } from "@/lib/member/availability-models";
import { getTutorBookingPageData } from "@/lib/member/availability-service";
import { addDaysToDateOnly, getCurrentDateInTimeZone } from "@/lib/member/availability-time";
import type { UserLanguage } from "@/lib/member/language-data";
import { getUserLanguagesForMember } from "@/lib/member/language-data";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import type { ProfileQualificationRecord } from "@/lib/member/qualification-data";
import type { UserReview } from "@/lib/member/review-data";
import { getUserReviewsForMember } from "@/lib/member/review-data";
import type { UserSubject } from "@/lib/member/subject-shared";
import { getUserSubjectsForMember } from "@/lib/member/subject-data";

type TutorOverviewRow = DbRow & {
  userId?: unknown;
  accountType?: unknown;
  preferredName?: unknown;
  town?: unknown;
  county?: unknown;
  postcode?: unknown;
  searchLocation?: unknown;
  profileTitle?: unknown;
  photoMediaId?: unknown;
  tutorsHome?: unknown;
  tutorTravels?: unknown;
  tutorOnline?: unknown;
  teacher?: unknown;
  degree?: unknown;
  dbsVerified?: unknown;
  avgRating?: unknown;
  noRatings?: unknown;
  createDate?: unknown;
  lastOnlineMinutes?: unknown;
};

type AboutRow = DbRow & {
  aboutYou?: unknown;
  experience?: unknown;
  methods?: unknown;
};

type ProfilePhotoRow = DbRow & {
  mediaId?: unknown;
  fileSuffix?: unknown;
};

type QualificationRow = DbRow & {
  certificateId?: unknown;
  institute?: unknown;
  level?: unknown;
  certificateYear?: unknown;
  verifiedBy?: unknown;
  subject?: unknown;
  grade?: unknown;
};

export type PublicTutorAbout = {
  aboutYou: string;
  experience: string;
  methods: string;
  isEmpty: boolean;
};

export type PublicTutorHeaderStat = {
  label: string;
  value: string;
};

export type PublicTutorProfileHeader = {
  preferredName: string;
  profileTitle: string | null;
  locationLabel: string;
  rating: number;
  reviewCount: number;
  subjectHighlights: string[];
  subjectSummary: string;
  lessonModes: string[];
  profilePhotoUrl: string | null;
  headerStats: PublicTutorHeaderStat[];
  teacher: boolean;
  degree: boolean;
  dbsVerified: boolean;
};

export type PublicTutorAvailabilityDay = {
  localDate: string;
  weekdayLabel: string;
  dateLabel: string;
  slotCount: number;
  firstTime: string | null;
  lastTime: string | null;
  slotRanges: string[];
  isToday: boolean;
};

export type PublicTutorAvailabilityPanel = {
  timeZone: string;
  slotDurationMinutes: number;
  totalSlots: number;
  nextAvailableLabel: string | null;
  days: PublicTutorAvailabilityDay[];
};

export type PublicTutorProfileData = {
  tutorUserId: number;
  header: PublicTutorProfileHeader;
  about: PublicTutorAbout;
  availability: PublicTutorAvailabilityPanel;
  qualifications: ProfileQualificationRecord[];
  subjects: UserSubject[];
  languages: UserLanguage[];
  reviews: UserReview[];
};

export type PublicTutorActionData = {
  tutorUserId: number;
  preferredName: string;
  subjects: UserSubject[];
};

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }

    const parsed = Number.parseInt(trimmed, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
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

function toBooleanFlag(value: unknown): boolean {
  const numeric = toNumber(value);
  return numeric === 2 || value === true;
}

function toTravelLabel(value: unknown): string | null {
  const numeric = toNumber(value);
  if (numeric === null || numeric <= 0) {
    return null;
  }

  if (numeric === 1) {
    return "Travels up to 1 mile";
  }

  if (numeric === 99) {
    return "Travels 10+ miles";
  }

  return `Travels up to ${numeric} miles`;
}

function formatMonthYear(value: unknown): string {
  const date = value instanceof Date ? value : typeof value === "string" ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(date);
}

function formatLastOnlineLabel(value: unknown): string {
  const minutes = toNumber(value);
  if (minutes === null || minutes < 0) {
    return "Recently active";
  }

  if (minutes < 60) {
    const rounded = Math.max(1, Math.round(minutes));
    return `${rounded} min${rounded === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function buildLocationLabel(row: TutorOverviewRow): string {
  const town = toText(row.town);
  const county = toText(row.county);
  const searchLocation = toText(row.searchLocation);
  const postcode = toText(row.postcode);

  const townAndCounty = [town, county].filter((value) => value.length > 0).join(", ");
  if (townAndCounty.length > 0) {
    return townAndCounty;
  }

  if (searchLocation.length > 0) {
    return searchLocation;
  }

  return postcode.length > 0 ? postcode : "Location not set";
}

function buildSubjectHighlights(subjects: UserSubject[]): string[] {
  const uniqueSubjects = new Set<string>();

  for (const subject of subjects) {
    const normalized = subject.subject.trim();
    if (normalized.length > 0) {
      uniqueSubjects.add(normalized);
    }
  }

  return Array.from(uniqueSubjects).slice(0, 4);
}

function buildSubjectSummary(subjectHighlights: string[], totalSubjectCount: number): string {
  if (subjectHighlights.length === 0) {
    return "Subjects not listed";
  }

  if (totalSubjectCount <= subjectHighlights.length) {
    return subjectHighlights.join(", ");
  }

  return `${subjectHighlights.join(", ")} and ${totalSubjectCount - subjectHighlights.length} more`;
}

function buildLessonModes(row: TutorOverviewRow): string[] {
  const modes: string[] = [];

  if (toBooleanFlag(row.tutorOnline)) {
    modes.push("Online");
  }

  if (toBooleanFlag(row.tutorsHome)) {
    modes.push("At tutor's home");
  }

  const travelLabel = toTravelLabel(row.tutorTravels);
  if (travelLabel) {
    modes.push(travelLabel);
  }

  return modes;
}

function createDateLabelFormatter(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: "UTC"
  });
}

function formatDateOnlyLabel(dateOnly: string, formatter: Intl.DateTimeFormat): string {
  return formatter.format(new Date(`${dateOnly}T00:00:00Z`));
}

async function getTutorOverviewRow(userId: number): Promise<TutorOverviewRow | null> {
  const rows = await query<TutorOverviewRow>(
    `
      SELECT
        u.userId,
        u.accountType,
        ud.preferredName,
        ud.town,
        ud.county,
        ud.postcode,
        gl.location AS searchLocation,
        ud.profileTitle,
        ud.photoMediaId,
        ud.tutorsHome,
        ud.tutorTravels,
        ud.tutorOnline,
        ud.teacher,
        ud.degree,
        ud.dbsVerified,
        ud.avgRating,
        ud.noRatings,
        ud.createDate,
        TIMESTAMPDIFF(MINUTE, ud.lastOnline, NOW()) AS lastOnlineMinutes
      FROM user u
      INNER JOIN user_details ud ON ud.userId = u.userId
      LEFT JOIN geo_locations gl ON gl.locationId = ud.searchLocationId
      WHERE u.userId = ?
      LIMIT 1
    `,
    [userId]
  );

  return rows[0] ?? null;
}

async function getLiveAbout(userId: number): Promise<PublicTutorAbout> {
  const rows = await query<AboutRow>(
    `
      SELECT aboutYou, experience, methods
      FROM user_about
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  const row = rows[0];
  const aboutYou = toText(row?.aboutYou);
  const experience = toText(row?.experience);
  const methods = toText(row?.methods);

  return {
    aboutYou,
    experience,
    methods,
    isEmpty: aboutYou.length === 0 && experience.length === 0 && methods.length === 0
  };
}

async function getVerifiedProfilePhotoUrl(
  userId: number,
  photoMediaId: number | null
): Promise<string | null> {
  if (!photoMediaId) {
    return null;
  }

  const rows = await query<ProfilePhotoRow>(
    `
      SELECT mediaId, fileSuffix
      FROM user_media_profile
      WHERE userId = ?
        AND mediaId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
        AND status = 'A'
        AND verifiedBy IS NOT NULL
      LIMIT 1
    `,
    [userId, photoMediaId, mediaCategory.PROFILE_PHOTO, mediaType.PROFILE_PHOTO]
  );

  const row = rows[0];
  const mediaId = toPositiveInteger(row?.mediaId);
  const fileSuffix = toNullableText(row?.fileSuffix);

  if (!mediaId || !fileSuffix) {
    return null;
  }

  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId: mediaCategory.PROFILE_PHOTO,
      userId,
      mediaTypeId: mediaType.PROFILE_PHOTO,
      mediaId,
      fileSuffix
    });
  } catch {
    return null;
  }
}

async function getPublicQualifications(userId: number): Promise<ProfileQualificationRecord[]> {
  const rows = await query<QualificationRow>(
    `
      SELECT
        ec.certificateId,
        ec.institute,
        ec.level,
        ec.certificateYear,
        ec.verifiedBy,
        e.subject,
        e.grade
      FROM user_exam_certificate ec
      LEFT JOIN user_exam e
        ON e.userId = ec.userId
       AND e.certificateId = ec.certificateId
      WHERE ec.userId = ?
        AND ec.valid = true
        AND ec.verifiedBy IS NOT NULL
      ORDER BY ec.certificateYear DESC, ec.certificateId DESC, e.examId ASC
    `,
    [userId]
  );

  const grouped = new Map<number, ProfileQualificationRecord>();

  for (const row of rows) {
    const certificateId = toPositiveInteger(row.certificateId);
    const certificateYear = toPositiveInteger(row.certificateYear);
    const verifiedBy = toPositiveInteger(row.verifiedBy);
    const institute = toText(row.institute);
    const level = toText(row.level);
    const subject = toText(row.subject);
    const grade = toText(row.grade);

    if (!certificateId || !certificateYear || !verifiedBy || institute.length === 0 || level.length === 0) {
      continue;
    }

    const existing = grouped.get(certificateId) ?? {
      certificateId,
      institute,
      level,
      certificateYear,
      verifiedBy,
      comment: null,
      exams: []
    };

    if (subject.length > 0 && grade.length > 0) {
      const examKey = `${subject.toLowerCase()}|${grade.toLowerCase()}`;
      const hasExam = existing.exams.some(
        (exam) => `${exam.subject.toLowerCase()}|${exam.grade.toLowerCase()}` === examKey
      );
      if (!hasExam) {
        existing.exams.push({ subject, grade });
      }
    }

    grouped.set(certificateId, existing);
  }

  return Array.from(grouped.values()).sort((left, right) => {
    if (left.certificateYear !== right.certificateYear) {
      return right.certificateYear - left.certificateYear;
    }

    return (right.certificateId ?? 0) - (left.certificateId ?? 0);
  });
}

function buildAvailabilityPanel(bookingData: TutorBookingPageData): PublicTutorAvailabilityPanel {
  const dayFormatter = createDateLabelFormatter({ weekday: "short" });
  const dateFormatter = createDateLabelFormatter({ day: "numeric", month: "short" });
  const today = getCurrentDateInTimeZone(bookingData.settings.timeZone);
  const targetDates = Array.from({ length: 14 }, (_, index) => addDaysToDateOnly(today, index));
  const targetDateSet = new Set(targetDates);

  const slotsByDate = new Map<string, TutorBookingPageData["slots"]>();
  for (const slot of bookingData.slots) {
    if (!targetDateSet.has(slot.localDate)) {
      continue;
    }

    const existing = slotsByDate.get(slot.localDate) ?? [];
    existing.push(slot);
    slotsByDate.set(slot.localDate, existing);
  }

  const days = targetDates.map((dateOnly) => {
    const slots = (slotsByDate.get(dateOnly) ?? []).slice().sort((left, right) =>
      left.localStartTime.localeCompare(right.localStartTime)
    );

    return {
      localDate: dateOnly,
      weekdayLabel: formatDateOnlyLabel(dateOnly, dayFormatter),
      dateLabel: formatDateOnlyLabel(dateOnly, dateFormatter),
      slotCount: slots.length,
      firstTime: slots[0]?.localStartTime ?? null,
      lastTime: slots.length > 0 ? slots[slots.length - 1]?.localEndTime ?? null : null,
      slotRanges: slots.map((slot) => `${slot.localStartTime} - ${slot.localEndTime}`),
      isToday: dateOnly === today
    } satisfies PublicTutorAvailabilityDay;
  });

  const totalSlots = days.reduce((sum, day) => sum + day.slotCount, 0);
  const nextAvailableDay = days.find((day) => day.slotCount > 0);

  return {
    timeZone: bookingData.settings.timeZone,
    slotDurationMinutes: bookingData.settings.slotDurationMinutes,
    totalSlots,
    nextAvailableLabel:
      nextAvailableDay && nextAvailableDay.firstTime
        ? `${nextAvailableDay.weekdayLabel} ${nextAvailableDay.dateLabel} at ${nextAvailableDay.firstTime}`
        : null,
    days
  };
}

export async function getPublicTutorProfileData(
  userId: number
): Promise<PublicTutorProfileData | null> {
  const overview = await getTutorOverviewRow(userId);
  if (!overview || toText(overview.accountType).toUpperCase() !== "T") {
    return null;
  }

  const photoMediaId = toPositiveInteger(overview.photoMediaId);

  const [about, subjects, languages, reviews, qualifications, bookingData, profilePhotoUrl] =
    await Promise.all([
      getLiveAbout(userId),
      getUserSubjectsForMember(userId),
      getUserLanguagesForMember(userId),
      getUserReviewsForMember(userId),
      getPublicQualifications(userId),
      getTutorBookingPageData(userId),
      getVerifiedProfilePhotoUrl(userId, photoMediaId)
    ]);

  const subjectHighlights = buildSubjectHighlights(subjects);
  const totalSubjectCount = new Set(subjects.map((subject) => subject.subject)).size;
  const locationLabel = buildLocationLabel(overview);

  return {
    tutorUserId: userId,
    header: {
      preferredName: toText(overview.preferredName) || `Tutor ${userId}`,
      profileTitle: toNullableText(overview.profileTitle),
      locationLabel,
      rating: toNumber(overview.avgRating) ?? 0,
      reviewCount: toPositiveInteger(overview.noRatings) ?? reviews.length,
      subjectHighlights,
      subjectSummary: buildSubjectSummary(subjectHighlights, totalSubjectCount),
      lessonModes: buildLessonModes(overview),
      profilePhotoUrl,
      headerStats: [
        { label: "Joined", value: formatMonthYear(overview.createDate) },
        { label: "Last online", value: formatLastOnlineLabel(overview.lastOnlineMinutes) }
      ],
      teacher: toBooleanFlag(overview.teacher),
      degree: toBooleanFlag(overview.degree),
      dbsVerified: toBooleanFlag(overview.dbsVerified)
    },
    about,
    availability: buildAvailabilityPanel(bookingData),
    qualifications,
    subjects,
    languages,
    reviews
  };
}

export async function getPublicTutorActionData(
  userId: number
): Promise<PublicTutorActionData | null> {
  const overview = await getTutorOverviewRow(userId);
  if (!overview || toText(overview.accountType).toUpperCase() !== "T") {
    return null;
  }

  const subjects = await getUserSubjectsForMember(userId);

  return {
    tutorUserId: userId,
    preferredName: toText(overview.preferredName) || `Tutor ${userId}`,
    subjects
  };
}
