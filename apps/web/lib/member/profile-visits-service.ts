import "server-only";

import { execute, query, type DbRow } from "@acme/db";

import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import { membersTutorMessageRoute, membersTutorProfileRoute } from "@/lib/member/profile-routes";

const PROFILE_VISITS_PAGE_SIZE = 10;

export type ProfileVisitsTab = "visited" | "viewed-you";

type CountRow = DbRow & {
  totalCount?: unknown;
};

type ProfileVisitRow = DbRow & {
  memberUserId?: unknown;
  accountType?: unknown;
  preferredName?: unknown;
  profileTitle?: unknown;
  town?: unknown;
  county?: unknown;
  lastOnline?: unknown;
  avgRating?: unknown;
  noRatings?: unknown;
  subjectSummary?: unknown;
  levelSummary?: unknown;
  minHourlyRate?: unknown;
  favouriteUserId?: unknown;
  photoMediaId?: unknown;
  photoFileSuffix?: unknown;
  visitDate?: unknown;
};

export type MemberProfileVisitListItem = {
  memberUserId: number;
  preferredName: string;
  accountTypeLabel: string;
  profileTitle: string | null;
  locationLabel: string;
  lastActiveLabel: string;
  isOnline: boolean;
  isNew: boolean;
  profilePhotoUrl: string | null;
  profileHref: string | null;
  messageHref: string | null;
  isFavourite: boolean;
  rating: number | null;
  reviewCount: number | null;
  subjectSummary: string | null;
  levelSummary: string | null;
  minHourlyRate: number | null;
  visitDateLabel: string;
  visitDateShortLabel: string;
};

export type MemberProfileVisitsPageData = {
  activeTab: ProfileVisitsTab;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  visitedTotalCount: number;
  viewedYouTotalCount: number;
  viewedYouWeekCount: number;
  items: MemberProfileVisitListItem[];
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

function toNullableNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function formatVisitDateLabel(value: unknown): string {
  const date =
    value instanceof Date
      ? value
      : typeof value === "string" && value.trim().length > 0
        ? new Date(value)
        : null;

  if (!date || Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function toDate(value: unknown): Date | null {
  const date =
    value instanceof Date
      ? value
      : typeof value === "string" && value.trim().length > 0
        ? new Date(value)
        : null;

  return date && !Number.isNaN(date.getTime()) ? date : null;
}

function formatVisitShortLabel(value: unknown): string {
  const date = toDate(value);
  if (!date) {
    return "";
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfVisit = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayDifference = Math.round(
    (startOfToday.getTime() - startOfVisit.getTime()) / (24 * 60 * 60 * 1000)
  );
  const timeLabel = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);

  if (dayDifference === 0) {
    return `Today at ${timeLabel}`;
  }

  if (dayDifference === 1) {
    return `Yesterday at ${timeLabel}`;
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function formatLastActiveLabel(value: unknown): { label: string; isOnline: boolean } {
  const date = toDate(value);
  if (!date) {
    return { label: "Recently", isOnline: false };
  }

  const diffMinutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (diffMinutes <= 15) {
    return { label: "Today", isOnline: true };
  }

  if (diffMinutes < 24 * 60) {
    return { label: "Today", isOnline: false };
  }

  if (diffMinutes < 48 * 60) {
    return { label: "Yesterday", isOnline: false };
  }

  return {
    label: new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date),
    isOnline: false
  };
}

function formatLocationLabel(row: ProfileVisitRow): string {
  const town = toText(row.town);
  const county = toText(row.county);
  const location = [town, county].filter((part) => part.length > 0).join(", ");
  return location.length > 0 ? location : "Location not set";
}

function getAccountTypeLabel(value: unknown): string {
  switch (toText(value).toUpperCase()) {
    case "T":
      return "Tutor";
    case "P":
      return "Parent";
    case "S":
      return "Student";
    default:
      return "Member";
  }
}

function isRecentVisit(value: unknown): boolean {
  const date = toDate(value);
  if (!date) {
    return false;
  }

  return Date.now() - date.getTime() <= 24 * 60 * 60 * 1000;
}

async function buildProfilePhotoUrl(
  userId: number,
  photoMediaId: number | null,
  photoFileSuffix: string | null
): Promise<string | null> {
  if (!photoMediaId || !photoFileSuffix) {
    return null;
  }

  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId: mediaCategory.PROFILE_PHOTO,
      userId,
      mediaTypeId: mediaType.PROFILE_PHOTO,
      mediaId: photoMediaId,
      fileSuffix: photoFileSuffix
    });
  } catch {
    return null;
  }
}

async function getVisitCount(
  userId: number,
  tab: ProfileVisitsTab,
  onlyTutors = false,
  visitedOnlyTutors = false,
  recentDays?: number
): Promise<number> {
  const joinUserColumn = tab === "visited" ? "pv.visitedUserId" : "pv.userId";
  const filterColumn = tab === "visited" ? "pv.userId" : "pv.visitedUserId";
  const shouldFilterTutors = onlyTutors || (visitedOnlyTutors && tab === "visited");
  const recentFilter =
    recentDays && recentDays > 0
      ? `AND pv.visitDate >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL ${recentDays} DAY)`
      : "";
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS totalCount
      FROM user_profile_visits pv
      INNER JOIN user member
        ON member.userId = ${joinUserColumn}
      WHERE ${filterColumn} = ?
        ${shouldFilterTutors ? "AND member.accountType = 'T'" : ""}
        ${recentFilter}
    `,
    [userId]
  );

  return toPositiveInteger(rows[0]?.totalCount) ?? 0;
}

async function getWeeklyViewedYouCount(userId: number): Promise<number> {
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS totalCount
      FROM user_profile_visits
      WHERE visitedUserId = ?
        AND visitDate >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 7 DAY)
    `,
    [userId]
  );

  return toPositiveInteger(rows[0]?.totalCount) ?? 0;
}

function getVisitRowQuery(
  tab: ProfileVisitsTab,
  offset: number,
  onlyTutors = false,
  visitedOnlyTutors = false,
  recentDays?: number
): string {
  const joinUserColumn = tab === "visited" ? "pv.visitedUserId" : "pv.userId";
  const filterColumn = tab === "visited" ? "pv.userId" : "pv.visitedUserId";
  const tieBreakerColumn = tab === "visited" ? "pv.visitedUserId" : "pv.userId";
  const shouldFilterTutors = onlyTutors || (visitedOnlyTutors && tab === "visited");
  const recentFilter =
    recentDays && recentDays > 0
      ? `AND pv.visitDate >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL ${recentDays} DAY)`
      : "";

  return `
    SELECT
      member.userId AS memberUserId,
      member.accountType,
      details.preferredName,
      details.profileTitle,
      details.town,
      details.county,
      details.lastOnline,
      details.avgRating,
      details.noRatings,
      subject_summary.subjectSummary,
      subject_summary.levelSummary,
      subject_summary.minHourlyRate,
      favourite.favouriteUserId,
      photo.mediaId AS photoMediaId,
      photo.fileSuffix AS photoFileSuffix,
      pv.visitDate
    FROM user_profile_visits pv
    INNER JOIN user member
      ON member.userId = ${joinUserColumn}
    LEFT JOIN user_details details
      ON details.userId = member.userId
    LEFT JOIN (
      SELECT
        us.userId,
        GROUP_CONCAT(DISTINCT ss.subject ORDER BY ss.subject SEPARATOR ', ') AS subjectSummary,
        GROUP_CONCAT(DISTINCT sl.levelItem ORDER BY sl.orderAsc SEPARATOR ', ') AS levelSummary,
        NULLIF(
          LEAST(
            COALESCE(MIN(us.inPerson), 999.99),
            COALESCE(MIN(us.online), 999.99)
          ),
          999.99
        ) AS minHourlyRate
      FROM user_subject us
      INNER JOIN sub_subject ss
        ON ss.subjectId = us.subjectId
      INNER JOIN sub_level_item sl
        ON sl.subLevelId = us.subLevelId
      GROUP BY us.userId
    ) subject_summary
      ON subject_summary.userId = member.userId
    LEFT JOIN user_favourites favourite
      ON favourite.userId = ?
      AND favourite.favouriteUserId = member.userId
    LEFT JOIN user_media_profile photo
      ON photo.mediaId = details.photoMediaId
      AND photo.userId = member.userId
      AND photo.mediaCatId = ${mediaCategory.PROFILE_PHOTO}
      AND photo.mediaTypeId = ${mediaType.PROFILE_PHOTO}
      AND photo.status = 'V'
      AND photo.verifiedBy IS NOT NULL
    WHERE ${filterColumn} = ?
      ${shouldFilterTutors ? "AND member.accountType = 'T'" : ""}
      ${recentFilter}
    ORDER BY pv.visitDate DESC, ${tieBreakerColumn} DESC
    LIMIT ${offset}, ${PROFILE_VISITS_PAGE_SIZE}
  `;
}

export async function recordProfileVisit(
  userId: number,
  visitedUserId: number
): Promise<void> {
  if (
    !Number.isInteger(userId) ||
    !Number.isInteger(visitedUserId) ||
    userId <= 0 ||
    visitedUserId <= 0 ||
    userId === visitedUserId
  ) {
    return;
  }

  await execute(
    `
      INSERT INTO user_profile_visits (
        userId,
        visitedUserId,
        visitDate
      ) VALUES (?, ?, CURRENT_TIMESTAMP)
      ON DUPLICATE KEY UPDATE visitDate = CURRENT_TIMESTAMP
    `,
    [userId, visitedUserId]
  );
}

export async function getMemberProfileVisitsPageData(
  userId: number,
  activeTab: ProfileVisitsTab,
  requestedPage: number,
  options?: {
    onlyTutors?: boolean;
    visitedOnlyTutors?: boolean;
    recentDays?: number;
  }
): Promise<MemberProfileVisitsPageData> {
  const onlyTutors = options?.onlyTutors === true;
  const visitedOnlyTutors = options?.visitedOnlyTutors === true;
  const recentDays =
    typeof options?.recentDays === "number" && Number.isInteger(options.recentDays) && options.recentDays > 0
      ? Math.min(options.recentDays, 365)
      : undefined;
  const [visitedTotalCount, viewedYouTotalCount, viewedYouWeekCount] = await Promise.all([
    getVisitCount(userId, "visited", onlyTutors, visitedOnlyTutors, recentDays),
    getVisitCount(userId, "viewed-you", onlyTutors, visitedOnlyTutors, recentDays),
    getWeeklyViewedYouCount(userId)
  ]);

  const totalCount = activeTab === "visited" ? visitedTotalCount : viewedYouTotalCount;
  const totalPages = Math.max(1, Math.ceil(totalCount / PROFILE_VISITS_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const offset = Math.max(0, (currentPage - 1) * PROFILE_VISITS_PAGE_SIZE);

  const rows = await query<ProfileVisitRow>(
    getVisitRowQuery(activeTab, offset, onlyTutors, visitedOnlyTutors, recentDays),
    [userId, userId]
  );

  const items = await Promise.all(
    rows.map(async (row) => {
      const memberUserId = toPositiveInteger(row.memberUserId);
      if (!memberUserId) {
        return null;
      }

      const accountType = toText(row.accountType).toUpperCase();
      const lastActive = formatLastActiveLabel(row.lastOnline);

      return {
        memberUserId,
        preferredName: toText(row.preferredName) || `Member ${memberUserId}`,
        accountTypeLabel: getAccountTypeLabel(row.accountType),
        profileTitle: toNullableText(row.profileTitle),
        locationLabel: formatLocationLabel(row),
        lastActiveLabel: lastActive.label,
        isOnline: lastActive.isOnline,
        isNew: isRecentVisit(row.visitDate),
        profilePhotoUrl: await buildProfilePhotoUrl(
          memberUserId,
          toPositiveInteger(row.photoMediaId),
          toNullableText(row.photoFileSuffix)
        ),
        profileHref: accountType === "A" ? null : membersTutorProfileRoute(memberUserId),
        messageHref: accountType === "T" ? membersTutorMessageRoute(memberUserId) : null,
        isFavourite: toPositiveInteger(row.favouriteUserId) === memberUserId,
        rating: toNullableNumber(row.avgRating),
        reviewCount: toPositiveInteger(row.noRatings),
        subjectSummary: toNullableText(row.subjectSummary),
        levelSummary: toNullableText(row.levelSummary),
        minHourlyRate: toNullableNumber(row.minHourlyRate),
        visitDateLabel: formatVisitDateLabel(row.visitDate),
        visitDateShortLabel: formatVisitShortLabel(row.visitDate)
      } satisfies MemberProfileVisitListItem;
    })
  );

  return {
    activeTab,
    currentPage,
    totalPages,
    totalCount,
    visitedTotalCount,
    viewedYouTotalCount,
    viewedYouWeekCount,
    items: items.filter((item): item is MemberProfileVisitListItem => item !== null)
  };
}
