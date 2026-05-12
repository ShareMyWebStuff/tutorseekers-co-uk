import "server-only";

import { execute, query, type DbRow } from "@acme/db";

import { getMemberAccountTypeLabel } from "@/lib/member/account-type";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import { membersTutorProfileRoute } from "@/lib/member/profile-routes";

const MEMBER_FAVOURITES_PAGE_SIZE = 10;

type FavouriteTargetRow = DbRow & {
  userId?: unknown;
  accountType?: unknown;
};

type FavouriteCountRow = DbRow & {
  totalCount?: unknown;
};

type FavouriteTutorRow = DbRow & {
  userId?: unknown;
  accountType?: unknown;
  preferredName?: unknown;
  profileTitle?: unknown;
  town?: unknown;
  county?: unknown;
  avgRating?: unknown;
  noRatings?: unknown;
  dbsVerified?: unknown;
  tutorsHome?: unknown;
  tutorTravels?: unknown;
  tutorOnline?: unknown;
  teacher?: unknown;
  subjectSummary?: unknown;
  levelSummary?: unknown;
  minHourlyRate?: unknown;
  photoMediaId?: unknown;
  photoFileSuffix?: unknown;
  createDate?: unknown;
};

type FavouriteExistsRow = DbRow & {
  favouriteUserId?: unknown;
};

export type MemberFavouriteListItem = {
  userId: number;
  preferredName: string;
  accountTypeLabel: string | null;
  profileTitle: string | null;
  locationLabel: string | null;
  favouriteDateLabel: string | null;
  rating: number | null;
  reviewCount: number | null;
  dbsChecked: boolean;
  offersInPerson: boolean;
  offersOnline: boolean;
  isTeacher: boolean;
  willTravel: boolean;
  subjectSummary: string | null;
  levelSummary: string | null;
  minHourlyRate: number | null;
  profilePhotoUrl: string | null;
  profileHref: string;
};

export type MemberFavouritesPageMode = "savedTutors" | "favouritedByMembers";

export type MemberFavouritesPageData = {
  mode: MemberFavouritesPageMode;
  totalCount: number;
  totalPages: number;
  currentPage: number;
  items: MemberFavouriteListItem[];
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

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  const numeric = toNullableNumber(value);
  if (numeric !== null) {
    return numeric === 2;
  }

  if (typeof value === "number") {
    return false;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "yes";
  }

  return false;
}

function hasTravelDistance(value: unknown): boolean {
  const numeric = toNullableNumber(value);
  return numeric !== null && numeric > 0;
}

function formatDateLabel(value: unknown): string | null {
  const date =
    value instanceof Date
      ? value
      : typeof value === "string" && value.trim().length > 0
        ? new Date(value)
        : null;

  if (!date || Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function formatLocationLabel(row: FavouriteTutorRow): string | null {
  const town = toText(row.town);
  const county = toText(row.county);
  const location = [town, county].filter((part) => part.length > 0).join(", ");
  return location.length > 0 ? location : null;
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

export async function isTutorUser(userId: number): Promise<boolean> {
  const rows = await query<FavouriteTargetRow>(
    `
      SELECT userId, accountType
      FROM user
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  const targetUserId = toPositiveInteger(rows[0]?.userId);
  const accountType = toText(rows[0]?.accountType).toUpperCase();

  return targetUserId === userId && accountType === "T";
}

export async function isTutorFavouritedByUser(
  userId: number,
  favouriteTutorUserId: number
): Promise<boolean> {
  const rows = await query<FavouriteExistsRow>(
    `
      SELECT favouriteUserId
      FROM user_favourites
      WHERE userId = ?
        AND favouriteUserId = ?
      LIMIT 1
    `,
    [userId, favouriteTutorUserId]
  );

  return toPositiveInteger(rows[0]?.favouriteUserId) === favouriteTutorUserId;
}

export async function addTutorFavouriteForUser(
  userId: number,
  favouriteTutorUserId: number
): Promise<void> {
  await execute(
    `
      INSERT IGNORE INTO user_favourites (
        userId,
        favouriteUserId
      ) VALUES (?, ?)
    `,
    [userId, favouriteTutorUserId]
  );
}

export async function removeTutorFavouriteForUser(
  userId: number,
  favouriteTutorUserId: number
): Promise<void> {
  await execute(
    `
      DELETE FROM user_favourites
      WHERE userId = ?
        AND favouriteUserId = ?
    `,
    [userId, favouriteTutorUserId]
  );
}

export async function getMemberFavouritesPageData(
  userId: number,
  requestedPage: number,
  options?: {
    isTutorView?: boolean;
  }
): Promise<MemberFavouritesPageData> {
  const isTutorView = options?.isTutorView === true;
  const countRows = await query<FavouriteCountRow>(
    isTutorView
      ? `
          SELECT COUNT(*) AS totalCount
          FROM user_favourites uf
          INNER JOIN user u
            ON u.userId = uf.userId
          WHERE uf.favouriteUserId = ?
            AND u.accountType IN ('P', 'S')
        `
      : `
          SELECT COUNT(*) AS totalCount
          FROM user_favourites uf
          INNER JOIN user u
            ON u.userId = uf.favouriteUserId
          WHERE uf.userId = ?
            AND u.accountType = 'T'
        `,
    [userId]
  );

  const totalCount = toPositiveInteger(countRows[0]?.totalCount) ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / MEMBER_FAVOURITES_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const offset = Math.max(0, (currentPage - 1) * MEMBER_FAVOURITES_PAGE_SIZE);

  const rows = await query<FavouriteTutorRow>(
    `
      SELECT
        u.userId,
        u.accountType,
        ud.preferredName,
        ud.profileTitle,
        ud.town,
        ud.county,
        ud.avgRating,
        ud.noRatings,
        ud.dbsVerified,
        ud.tutorsHome,
        ud.tutorTravels,
        ud.tutorOnline,
        ud.teacher,
        subject_summary.subjectSummary,
        subject_summary.levelSummary,
        subject_summary.minHourlyRate,
        photo.mediaId AS photoMediaId,
        photo.fileSuffix AS photoFileSuffix,
        uf.createDate
      FROM user_favourites uf
      INNER JOIN user u
        ON u.userId = ${isTutorView ? "uf.userId" : "uf.favouriteUserId"}
      LEFT JOIN user_details ud
        ON ud.userId = u.userId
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
        ON subject_summary.userId = u.userId
      LEFT JOIN user_media_profile photo
        ON photo.mediaId = ud.photoMediaId
        AND photo.userId = u.userId
        AND photo.mediaCatId = ${mediaCategory.PROFILE_PHOTO}
        AND photo.mediaTypeId = ${mediaType.PROFILE_PHOTO}
        AND photo.status = 'V'
        AND photo.verifiedBy IS NOT NULL
      WHERE ${isTutorView ? "uf.favouriteUserId" : "uf.userId"} = ?
        AND u.accountType ${isTutorView ? "IN ('P', 'S')" : "= 'T'"}
      ORDER BY uf.createDate DESC, u.userId DESC
      LIMIT ${offset}, ${MEMBER_FAVOURITES_PAGE_SIZE}
    `,
    [userId]
  );

  const items = await Promise.all(
    rows.map(async (row) => {
      const favouriteUserId = toPositiveInteger(row.userId);
      if (!favouriteUserId) {
        return null;
      }

      const preferredName =
        toText(row.preferredName) ||
        `${isTutorView ? "Member" : "Tutor"} ${favouriteUserId}`;

      return {
        userId: favouriteUserId,
        preferredName,
        accountTypeLabel: isTutorView ? getMemberAccountTypeLabel(row.accountType) : null,
        profileTitle: toNullableText(row.profileTitle),
        locationLabel: formatLocationLabel(row),
        favouriteDateLabel: formatDateLabel(row.createDate),
        rating: toNullableNumber(row.avgRating),
        reviewCount: toPositiveInteger(row.noRatings),
        dbsChecked: toBoolean(row.dbsVerified),
        offersInPerson: toBoolean(row.tutorsHome),
        offersOnline: toBoolean(row.tutorOnline),
        isTeacher: toBoolean(row.teacher),
        willTravel: hasTravelDistance(row.tutorTravels),
        subjectSummary: toNullableText(row.subjectSummary),
        levelSummary: toNullableText(row.levelSummary),
        minHourlyRate: toNullableNumber(row.minHourlyRate),
        profilePhotoUrl: await buildProfilePhotoUrl(
          favouriteUserId,
          toPositiveInteger(row.photoMediaId),
          toNullableText(row.photoFileSuffix)
        ),
        profileHref: membersTutorProfileRoute(favouriteUserId)
      } satisfies MemberFavouriteListItem;
    })
  );

  return {
    mode: isTutorView ? "favouritedByMembers" : "savedTutors",
    totalCount,
    totalPages,
    currentPage,
    items: items.filter((item): item is MemberFavouriteListItem => item !== null)
  };
}
