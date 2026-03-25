import "server-only";

import { execute, query, type DbRow } from "@acme/db";

import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import { membersTutorProfileRoute } from "@/lib/member/profile-routes";

const PROFILE_VISITS_PAGE_SIZE = 20;

export type ProfileVisitsTab = "visited" | "viewed-you";

type CountRow = DbRow & {
  totalCount?: unknown;
};

type ProfileVisitRow = DbRow & {
  memberUserId?: unknown;
  accountType?: unknown;
  preferredName?: unknown;
  profileTitle?: unknown;
  photoMediaId?: unknown;
  photoFileSuffix?: unknown;
  visitDate?: unknown;
};

export type MemberProfileVisitListItem = {
  memberUserId: number;
  preferredName: string;
  profileTitle: string | null;
  profilePhotoUrl: string | null;
  profileHref: string | null;
  visitDateLabel: string;
};

export type MemberProfileVisitsPageData = {
  activeTab: ProfileVisitsTab;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  visitedTotalCount: number;
  viewedYouTotalCount: number;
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
  tab: ProfileVisitsTab
): Promise<number> {
  const column = tab === "visited" ? "userId" : "visitedUserId";
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS totalCount
      FROM user_profile_visits
      WHERE ${column} = ?
    `,
    [userId]
  );

  return toPositiveInteger(rows[0]?.totalCount) ?? 0;
}

function getVisitRowQuery(
  tab: ProfileVisitsTab,
  offset: number
): string {
  const joinUserColumn = tab === "visited" ? "pv.visitedUserId" : "pv.userId";
  const filterColumn = tab === "visited" ? "pv.userId" : "pv.visitedUserId";
  const tieBreakerColumn = tab === "visited" ? "pv.visitedUserId" : "pv.userId";

  return `
    SELECT
      member.userId AS memberUserId,
      member.accountType,
      details.preferredName,
      details.profileTitle,
      photo.mediaId AS photoMediaId,
      photo.fileSuffix AS photoFileSuffix,
      pv.visitDate
    FROM user_profile_visits pv
    INNER JOIN user member
      ON member.userId = ${joinUserColumn}
    LEFT JOIN user_details details
      ON details.userId = member.userId
    LEFT JOIN user_media_profile photo
      ON photo.mediaId = (
        SELECT profile_photo.mediaId
        FROM user_media_profile profile_photo
        WHERE profile_photo.userId = member.userId
          AND profile_photo.mediaCatId = ${mediaCategory.PROFILE_PHOTO}
          AND profile_photo.mediaTypeId = ${mediaType.PROFILE_PHOTO}
          AND profile_photo.status = 'V'
          AND profile_photo.verifiedBy IS NOT NULL
        ORDER BY
          CASE WHEN profile_photo.mediaId = details.photoMediaId THEN 0 ELSE 1 END,
          profile_photo.slotNo DESC,
          profile_photo.mediaId DESC
        LIMIT 1
      )
    WHERE ${filterColumn} = ?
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
  requestedPage: number
): Promise<MemberProfileVisitsPageData> {
  const [visitedTotalCount, viewedYouTotalCount] = await Promise.all([
    getVisitCount(userId, "visited"),
    getVisitCount(userId, "viewed-you")
  ]);

  const totalCount = activeTab === "visited" ? visitedTotalCount : viewedYouTotalCount;
  const totalPages = Math.max(1, Math.ceil(totalCount / PROFILE_VISITS_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const offset = Math.max(0, (currentPage - 1) * PROFILE_VISITS_PAGE_SIZE);

  const rows = await query<ProfileVisitRow>(
    getVisitRowQuery(activeTab, offset),
    [userId]
  );

  const items = await Promise.all(
    rows.map(async (row) => {
      const memberUserId = toPositiveInteger(row.memberUserId);
      if (!memberUserId) {
        return null;
      }

      const accountType = toText(row.accountType).toUpperCase();

      return {
        memberUserId,
        preferredName: toText(row.preferredName) || `Member ${memberUserId}`,
        profileTitle: toNullableText(row.profileTitle),
        profilePhotoUrl: await buildProfilePhotoUrl(
          memberUserId,
          toPositiveInteger(row.photoMediaId),
          toNullableText(row.photoFileSuffix)
        ),
        profileHref: accountType === "T" ? membersTutorProfileRoute(memberUserId) : null,
        visitDateLabel: formatVisitDateLabel(row.visitDate)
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
    items: items.filter((item): item is MemberProfileVisitListItem => item !== null)
  };
}
