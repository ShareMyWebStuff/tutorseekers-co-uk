import "server-only";

import { cache } from "react";

import { query, type DbRow } from "@acme/db";

import { getAllSubjectLevelGroups, getSubjectLevelsBySubjectId } from "@/lib/db/subjects";
import { getWeekdayForDateOnly, parseTimeLocal } from "@/lib/member/availability-time";
import type { TutorAvailabilityModeSummary, TutorWeeklyAvailabilityView } from "@/lib/member/availability-models";
import {
  getTutorAvailabilityModeSummaries,
  getTutorWeekAvailabilityViews
} from "@/lib/member/availability-service";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import {
  membersTutorBookingOptionsRoute,
  membersTutorMessageRoute,
  membersTutorProfileRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import {
  buildTutorSearchHref,
  createTutorSubjectSlug,
  getDefaultTutorSearchCriteria,
  TUTOR_SEARCH_MAX_PRICE,
  TUTOR_SEARCH_MIN_PRICE,
  hasDefaultTutorSearchAvailabilityFilter,
  parseTutorSearchInteger,
  parseTutorSearchParams,
  readTutorSearchParamValue,
  TUTOR_SEARCH_PAGE_SIZE,
  type TutorSearchAvailabilityTimeFilter,
  type TutorSearchCriteria,
  type TutorSearchExperienceFilter,
  type TutorSearchLevelGroup,
  type TutorSearchSubjectSelection
} from "@/lib/search/tutor-search-shared";

type SubjectRow = DbRow & {
  subjectId: number | string;
  subject: string;
};

type SearchTutorRow = DbRow & {
  userId?: unknown;
  preferredName?: unknown;
  profileTitle?: unknown;
  town?: unknown;
  county?: unknown;
  postcode?: unknown;
  searchLocation?: unknown;
  avgRating?: unknown;
  noRatings?: unknown;
  tutorsHome?: unknown;
  tutorTravels?: unknown;
  tutorOnline?: unknown;
  teacher?: unknown;
  student?: unknown;
  degree?: unknown;
  dbsVerified?: unknown;
  lastOnlineMinutes?: unknown;
  minInPersonRate?: unknown;
  maxInPersonRate?: unknown;
  minOnlineRate?: unknown;
  maxOnlineRate?: unknown;
  photoMediaId?: unknown;
  photoFileSuffix?: unknown;
  distanceMiles?: unknown;
  memberDays?: unknown;
};

type CountRow = DbRow & {
  totalCount?: unknown;
};

type TutorSubjectRow = DbRow & {
  userId: number | string;
  subjectId: number | string;
  subject: string;
  subLevelId: number | string;
  levelItem: string;
  inPerson: number | string | null;
  online: number | string | null;
};

type GeoLocationRow = DbRow & {
  locationId?: unknown;
  latitude?: unknown;
  longitude?: unknown;
};

type CountryRow = DbRow & {
  countryId?: unknown;
};

type FavouriteRow = DbRow & {
  favouriteUserId?: unknown;
};

const AVAILABILITY_TIME_RANGES: Record<
  TutorSearchAvailabilityTimeFilter,
  { startMinutes: number; endMinutes: number }
> = {
  "before-12": { startMinutes: 0, endMinutes: 12 * 60 },
  "12-4": { startMinutes: 12 * 60, endMinutes: 16 * 60 },
  "after-4": { startMinutes: 16 * 60, endMinutes: 24 * 60 }
};

export type TutorSearchCardSubject = {
  subjectId: number;
  subject: string;
  subLevelId: number;
  levelItem: string;
  inPerson: number | null;
  online: number | null;
};

export type TutorSearchCardData = {
  userId: number;
  preferredName: string;
  profileTitle: string | null;
  locationLabel: string;
  isNew: boolean;
  isFavourite: boolean;
  canFavourite: boolean;
  rating: number;
  reviewCount: number;
  lastOnlineLabel: string;
  minInPersonRate: number | null;
  maxInPersonRate: number | null;
  minOnlineRate: number | null;
  maxOnlineRate: number | null;
  offersInPerson: boolean;
  offersHome: boolean;
  offersOnline: boolean;
  offersTravel: boolean;
  teacher: boolean;
  student: boolean;
  degree: boolean;
  dbsVerified: boolean;
  distanceMiles: number | null;
  weeklyAvailability: TutorWeeklyAvailabilityView;
  availabilityModeSummary: TutorAvailabilityModeSummary;
  profilePhotoUrl: string | null;
  subjects: TutorSearchCardSubject[];
  profileHref: string;
  primaryCtaHref: string;
  primaryCtaLabel: string;
};

export type TutorSearchPageData = {
  criteria: TutorSearchCriteria;
  selectedSubject: TutorSearchSubjectSelection | null;
  levelOptions: TutorSearchLevelGroup[];
  selectedLevelLabel: string | null;
  totalCount: number;
  totalPages: number;
  currentPage: number;
  results: TutorSearchCardData[];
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

function toBooleanFlag(value: unknown): boolean {
  const numeric = toNumber(value);
  return numeric === 2 || value === true;
}

function toTravelFlag(value: unknown): boolean {
  const numeric = toNumber(value);
  return numeric !== null && numeric > 0;
}

function toRate(value: unknown): number | null {
  const numeric = toNumber(value);
  if (numeric === null || numeric < 0) {
    return null;
  }

  return Math.round(numeric * 100) / 100;
}

function createPlaceholderList(length: number): string {
  return Array.from({ length }, () => "?").join(", ");
}

function formatLastOnlineLabel(minutesValue: unknown): string {
  const minutes = toNumber(minutesValue);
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

function toLocalMinutes(value: string): number | null {
  const parsed = parseTimeLocal(value);
  if (!parsed) {
    return null;
  }

  return parsed.hour * 60 + parsed.minute;
}

function tutorMatchesAvailabilityCriteria(
  availability: TutorWeeklyAvailabilityView,
  criteria: Pick<TutorSearchCriteria, "availabilityDays" | "availabilityTimes">
): boolean {
  if (criteria.availabilityDays.length === 0 || criteria.availabilityTimes.length === 0) {
    return false;
  }

  const selectedDays = new Set(criteria.availabilityDays);
  const selectedRanges = criteria.availabilityTimes
    .map((value) => AVAILABILITY_TIME_RANGES[value])
    .filter((value) => value !== undefined);

  if (selectedRanges.length === 0) {
    return false;
  }

  return availability.days.some((day) => {
    const weekday = getWeekdayForDateOnly(day.localDate);
    if (!selectedDays.has(weekday)) {
      return false;
    }

    return day.windows.some((window) => {
      const startMinutes = toLocalMinutes(window.startTimeLocal);
      const endMinutes = toLocalMinutes(window.endTimeLocal);

      if (startMinutes === null || endMinutes === null) {
        return false;
      }

      return selectedRanges.some(
        (range) => startMinutes < range.endMinutes && endMinutes > range.startMinutes
      );
    });
  });
}

function buildLocationLabel(row: SearchTutorRow): string {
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

const getAllSubjects = cache(async (): Promise<TutorSearchSubjectSelection[]> => {
  const rows = await query<SubjectRow>(
    "SELECT subjectId, subject FROM sub_subject ORDER BY subject ASC"
  );

  return rows
    .map((row) => {
      const subjectId = toPositiveInteger(row.subjectId);
      const subject = toText(row.subject);
      if (!subjectId || subject.length === 0) {
        return null;
      }

      return {
        subjectId,
        subject,
        slug: createTutorSubjectSlug(subject)
      };
    })
    .filter((row): row is TutorSearchSubjectSelection => row !== null);
});

export async function getTutorSearchSubjectBySlug(
  subjectSlug: string
): Promise<TutorSearchSubjectSelection | null> {
  const normalizedSlug = createTutorSubjectSlug(subjectSlug);
  if (normalizedSlug.length === 0) {
    return null;
  }

  const subjects = await getAllSubjects();
  return subjects.find((subject) => subject.slug === normalizedSlug) ?? null;
}

export async function getTutorSearchSubjectById(
  subjectId: number
): Promise<TutorSearchSubjectSelection | null> {
  const subjects = await getAllSubjects();
  return subjects.find((subject) => subject.subjectId === subjectId) ?? null;
}

export async function getTutorSearchLevelGroupsBySubjectId(
  subjectId: number
): Promise<TutorSearchLevelGroup[]> {
  const subjectLevels = await getSubjectLevelsBySubjectId(subjectId);
  if (!subjectLevels) {
    return [];
  }

  return subjectLevels.levels.map((level) => ({
    levelId: level.levelId,
    levelTitle: level.levelTitle,
    items: level.items.map((item) => ({
      levelItemId: item.levelItemId,
      levelItemTitle: item.levelItemTitle,
      order: item.order
    }))
  }));
}

function findLevelLabel(levelGroups: TutorSearchLevelGroup[], levelId: number | null): string | null {
  if (!levelId) {
    return null;
  }

  for (const group of levelGroups) {
    const match = group.items.find((item) => item.levelItemId === levelId);
    if (match) {
      return match.levelItemTitle;
    }
  }

  return null;
}

async function getUkCountryId(): Promise<number | null> {
  const rows = await query<CountryRow>(
    "SELECT countryId FROM geo_countries WHERE ctryCode = 'GB' LIMIT 1"
  );
  return toPositiveInteger(rows[0]?.countryId);
}

async function resolveSearchLocation(location: string): Promise<{ latitude: number; longitude: number } | null> {
  if (location.trim().length === 0) {
    return null;
  }

  const locationLookup = location.replace(/\s+/g, "");
  const rows = await query<GeoLocationRow>(
    `
      SELECT locationId, latitude, longitude
      FROM geo_locations
      WHERE location COLLATE utf8mb4_unicode_ci LIKE CONCAT(?, '%') COLLATE utf8mb4_unicode_ci
         OR REPLACE(location, ' ', '') COLLATE utf8mb4_unicode_ci LIKE CONCAT(?, '%') COLLATE utf8mb4_unicode_ci
      ORDER BY
        CASE
          WHEN REPLACE(location, ' ', '') COLLATE utf8mb4_unicode_ci = ? COLLATE utf8mb4_unicode_ci THEN 0
          ELSE 1
        END,
        locationId ASC
      LIMIT 1
    `,
    [location, locationLookup, locationLookup]
  );

  const latitude = toNumber(rows[0]?.latitude);
  const longitude = toNumber(rows[0]?.longitude);
  return latitude !== null && longitude !== null ? { latitude, longitude } : null;
}

function buildSearchQuery(criteria: TutorSearchCriteria, input: {
  subjectId: number | null;
  levelId: number | null;
  ukCountryId: number | null;
  searchLocation: { latitude: number; longitude: number } | null;
  countOnly: boolean;
  applyPagination: boolean;
}): { sql: string; params: Array<number | string> } {
  const subjectWhere: string[] = [];
  const params: Array<number | string> = [];

  if (input.subjectId) {
    subjectWhere.push("us.subjectId = ?");
    params.push(input.subjectId);
  }

  if (input.levelId) {
    subjectWhere.push("us.subLevelId = ?");
    params.push(input.levelId);
  }

  const filters: string[] = ["u.accountType = 'T'"];
  const locationLookup = criteria.location.replace(/\s+/g, "");

  if (
    criteria.minPrice > TUTOR_SEARCH_MIN_PRICE ||
    criteria.maxPrice < TUTOR_SEARCH_MAX_PRICE
  ) {
    filters.push(
      `
        (
          (
            subject_rates.minInPersonRate IS NOT NULL
            AND subject_rates.maxInPersonRate IS NOT NULL
            AND subject_rates.minInPersonRate <= ?
            AND subject_rates.maxInPersonRate >= ?
          )
          OR
          (
            subject_rates.minOnlineRate IS NOT NULL
            AND subject_rates.maxOnlineRate IS NOT NULL
            AND subject_rates.minOnlineRate <= ?
            AND subject_rates.maxOnlineRate >= ?
          )
        )
      `
    );
    params.push(
      criteria.maxPrice,
      criteria.minPrice,
      criteria.maxPrice,
      criteria.minPrice
    );
  }

  if (criteria.gender === "female") {
    filters.push("ud.gender = 1");
  } else if (criteria.gender === "male") {
    filters.push("ud.gender = 2");
  }

  if (criteria.international === "uk" && input.ukCountryId) {
    filters.push("ud.countryId = ?");
    params.push(input.ukCountryId);
  } else if (criteria.international === "international" && input.ukCountryId) {
    filters.push("ud.countryId <> ?");
    params.push(input.ukCountryId);
  }

  const experienceFilters = criteria.experience as TutorSearchExperienceFilter[];
  if (experienceFilters.includes("teacher")) {
    filters.push("ud.teacher = 2");
  }
  if (experienceFilters.includes("student")) {
    filters.push("ud.student = 2");
  }
  if (experienceFilters.includes("degree")) {
    filters.push("ud.degree = 2");
  }

  if (criteria.rating > 0) {
    filters.push("IFNULL(ud.avgRating, 0) >= ?");
    params.push(criteria.rating);
  }

  if (criteria.location.trim().length > 0) {
    filters.push(
      `
        (
          REPLACE(IFNULL(ud.postcode, ''), ' ', '') COLLATE utf8mb4_unicode_ci LIKE CONCAT(?, '%') COLLATE utf8mb4_unicode_ci
          OR IFNULL(ud.town, '') COLLATE utf8mb4_unicode_ci LIKE CONCAT(?, '%') COLLATE utf8mb4_unicode_ci
          OR IFNULL(ud.county, '') COLLATE utf8mb4_unicode_ci LIKE CONCAT(?, '%') COLLATE utf8mb4_unicode_ci
          OR IFNULL(gl.location, '') COLLATE utf8mb4_unicode_ci LIKE CONCAT(?, '%') COLLATE utf8mb4_unicode_ci
          OR subject_rates.minOnlineRate IS NOT NULL
        )
      `
    );
    params.push(locationLookup, criteria.location, criteria.location, criteria.location);
  }

  const distanceSql = input.searchLocation
    ? `
        CASE
          WHEN gl.latitude IS NOT NULL AND gl.longitude IS NOT NULL THEN
            3959 * ACOS(
              LEAST(
                1,
                GREATEST(
                  -1,
                  COS(RADIANS(?)) * COS(RADIANS(gl.latitude)) * COS(RADIANS(gl.longitude) - RADIANS(?))
                  + SIN(RADIANS(?)) * SIN(RADIANS(gl.latitude))
                )
              )
            )
          ELSE NULL
        END AS distanceMiles
      `
    : "NULL AS distanceMiles";

  if (input.searchLocation) {
    params.push(input.searchLocation.latitude, input.searchLocation.longitude, input.searchLocation.latitude);
  }

  const baseFrom = `
    FROM (
      SELECT
        us.userId,
        MIN(NULLIF(us.inPerson, 0)) AS minInPersonRate,
        MAX(NULLIF(us.inPerson, 0)) AS maxInPersonRate,
        MIN(NULLIF(us.online, 0)) AS minOnlineRate,
        MAX(NULLIF(us.online, 0)) AS maxOnlineRate
      FROM user_subject us
      ${subjectWhere.length > 0 ? `WHERE ${subjectWhere.join(" AND ")}` : ""}
      GROUP BY us.userId
    ) subject_rates
    INNER JOIN \`user\` u
      ON u.userId = subject_rates.userId
    INNER JOIN user_details ud
      ON ud.userId = subject_rates.userId
    LEFT JOIN geo_locations gl
      ON gl.locationId = ud.searchLocationId
    LEFT JOIN user_media_profile photo
      ON photo.mediaId = (
        SELECT profile_photo.mediaId
        FROM user_media_profile profile_photo
        WHERE profile_photo.userId = ud.userId
          AND profile_photo.mediaCatId = ${mediaCategory.PROFILE_PHOTO}
          AND profile_photo.mediaTypeId = ${mediaType.PROFILE_PHOTO}
          AND profile_photo.status = 'V'
          AND profile_photo.verifiedBy IS NOT NULL
        ORDER BY
          CASE WHEN profile_photo.mediaId = ud.photoMediaId THEN 0 ELSE 1 END,
          profile_photo.slotNo DESC,
          profile_photo.mediaId DESC
        LIMIT 1
      )
    WHERE ${filters.join(" AND ")}
  `;

  if (input.countOnly) {
    return {
      sql: `SELECT COUNT(*) AS totalCount ${baseFrom}`,
      params
    };
  }

  let orderBy = "ORDER BY IFNULL(ud.avgRating, 0) DESC, IFNULL(ud.noRatings, 0) DESC, ud.preferredName ASC";
  if (criteria.sort === "price-low") {
    orderBy = `
      ORDER BY
        (
          CASE
            WHEN subject_rates.minInPersonRate IS NULL THEN subject_rates.minOnlineRate
            WHEN subject_rates.minOnlineRate IS NULL THEN subject_rates.minInPersonRate
            ELSE LEAST(subject_rates.minInPersonRate, subject_rates.minOnlineRate)
          END
        ) ASC,
        IFNULL(ud.avgRating, 0) DESC,
        ud.preferredName ASC
    `;
  } else if (criteria.sort === "price-high") {
    orderBy = `
      ORDER BY
        (
          CASE
            WHEN subject_rates.minInPersonRate IS NULL THEN subject_rates.minOnlineRate
            WHEN subject_rates.minOnlineRate IS NULL THEN subject_rates.minInPersonRate
            ELSE LEAST(subject_rates.minInPersonRate, subject_rates.minOnlineRate)
          END
        ) DESC,
        IFNULL(ud.avgRating, 0) DESC,
        ud.preferredName ASC
    `;
  } else if (criteria.sort === "rating-high") {
    orderBy = "ORDER BY IFNULL(ud.avgRating, 0) DESC, IFNULL(ud.noRatings, 0) DESC, ud.preferredName ASC";
  } else if (criteria.sort === "distance-near" && input.searchLocation) {
    orderBy = "ORDER BY distanceMiles IS NULL ASC, distanceMiles ASC, IFNULL(ud.avgRating, 0) DESC, ud.preferredName ASC";
  }

  return {
    sql: `
      SELECT
        u.userId,
        ud.preferredName,
        ud.profileTitle,
        ud.town,
        ud.county,
        ud.postcode,
        gl.location AS searchLocation,
        ud.avgRating,
        ud.noRatings,
        ud.tutorsHome,
        ud.tutorTravels,
        ud.tutorOnline,
        ud.teacher,
        ud.student,
        ud.degree,
        ud.dbsVerified,
        TIMESTAMPDIFF(MINUTE, ud.lastOnline, UTC_TIMESTAMP()) AS lastOnlineMinutes,
        TIMESTAMPDIFF(DAY, ud.createDate, UTC_TIMESTAMP()) AS memberDays,
        subject_rates.minInPersonRate,
        subject_rates.maxInPersonRate,
        subject_rates.minOnlineRate,
        subject_rates.maxOnlineRate,
        photo.mediaId AS photoMediaId,
        photo.fileSuffix AS photoFileSuffix,
        ${distanceSql}
        ${baseFrom}
        ${orderBy}
        ${
          input.applyPagination
            ? `LIMIT ${Math.max(0, (criteria.page - 1) * TUTOR_SEARCH_PAGE_SIZE)}, ${TUTOR_SEARCH_PAGE_SIZE}`
            : ""
        }
    `,
    params
  };
}

async function getSubjectsForTutorCards(
  userIds: number[],
  selectedSubjectId: number | null
): Promise<Map<number, TutorSearchCardSubject[]>> {
  if (userIds.length === 0) {
    return new Map<number, TutorSearchCardSubject[]>();
  }

  const params: Array<number> = [...userIds];
  let sql = `
    SELECT
      us.userId,
      ss.subjectId,
      ss.subject,
      us.subLevelId,
      sli.levelItem,
      us.inPerson,
      us.online
    FROM user_subject us
    INNER JOIN sub_subject ss ON ss.subjectId = us.subjectId
    INNER JOIN sub_level_item sli ON sli.subLevelId = us.subLevelId
    WHERE us.userId IN (${createPlaceholderList(userIds.length)})
  `;

  if (selectedSubjectId) {
    sql += " AND us.subjectId = ?";
    params.push(selectedSubjectId);
  }

  sql += `
    ORDER BY us.userId ASC, ss.subject ASC, sli.orderAsc ASC, us.subLevelId ASC
  `;

  const rows = await query<TutorSubjectRow>(sql, params);
  const grouped = new Map<number, TutorSearchCardSubject[]>();

  for (const row of rows) {
    const userId = toPositiveInteger(row.userId);
    const subjectId = toPositiveInteger(row.subjectId);
    const subLevelId = toPositiveInteger(row.subLevelId);
    const subject = toText(row.subject);
    const levelItem = toText(row.levelItem);

    if (!userId || !subjectId || !subLevelId || subject.length === 0 || levelItem.length === 0) {
      continue;
    }

    const existing = grouped.get(userId) ?? [];
    existing.push({
      subjectId,
      subject,
      subLevelId,
      levelItem,
      inPerson: toRate(row.inPerson),
      online: toRate(row.online)
    });
    grouped.set(userId, existing);
  }

  return grouped;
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

async function getFavouriteTutorUserIds(
  memberUserId: number | null,
  tutorUserIds: number[]
): Promise<Set<number>> {
  if (!memberUserId || tutorUserIds.length === 0) {
    return new Set<number>();
  }

  const rows = await query<FavouriteRow>(
    `
      SELECT favouriteUserId
      FROM user_favourites
      WHERE userId = ?
        AND favouriteUserId IN (${createPlaceholderList(tutorUserIds.length)})
    `,
    [memberUserId, ...tutorUserIds]
  );

  return new Set(
    rows
      .map((row) => toPositiveInteger(row.favouriteUserId))
      .filter((value): value is number => value !== null)
  );
}

export async function getTutorSearchPageData(
  rawSearchParams: Record<string, string | string[] | undefined>
): Promise<TutorSearchPageData> {
  const sessionMember = await getSessionMemberContext();
  const requestedCriteria = parseTutorSearchParams(rawSearchParams);
  const selectedSubject = requestedCriteria.subjectSlug
    ? await getTutorSearchSubjectBySlug(requestedCriteria.subjectSlug)
    : null;
  const levelOptions = selectedSubject
    ? await getTutorSearchLevelGroupsBySubjectId(selectedSubject.subjectId)
    : await getAllSubjectLevelGroups();

  const validLevelIds = new Set<number>();
  for (const group of levelOptions) {
    for (const item of group.items) {
      validLevelIds.add(item.levelItemId);
    }
  }

  const effectiveCriteria: TutorSearchCriteria = {
    ...requestedCriteria,
    subjectSlug: selectedSubject?.slug ?? null,
    levelId:
      requestedCriteria.levelId && validLevelIds.has(requestedCriteria.levelId)
        ? requestedCriteria.levelId
        : null
  };

  const [ukCountryId, searchLocation] = await Promise.all([
    getUkCountryId(),
    resolveSearchLocation(effectiveCriteria.location)
  ]);

  const hasAvailabilityFilter = !hasDefaultTutorSearchAvailabilityFilter(effectiveCriteria);

  let totalCount = 0;
  let totalPages = 1;
  let currentPage = effectiveCriteria.page;
  let rowsForPage: SearchTutorRow[] = [];
  let weekViewsByUserId = new Map<number, TutorWeeklyAvailabilityView>();

  if (hasAvailabilityFilter) {
    const resultQuery = buildSearchQuery(effectiveCriteria, {
      subjectId: selectedSubject?.subjectId ?? null,
      levelId: effectiveCriteria.levelId,
      ukCountryId,
      searchLocation,
      countOnly: false,
      applyPagination: false
    });
    const allRows = await query<SearchTutorRow>(resultQuery.sql, resultQuery.params);
    const allUserIds = allRows
      .map((row) => toPositiveInteger(row.userId))
      .filter((value): value is number => value !== null);

    weekViewsByUserId = await getTutorWeekAvailabilityViews(allUserIds, effectiveCriteria.lessonStarting);

    const filteredRows = allRows.filter((row) => {
      const userId = toPositiveInteger(row.userId);
      if (!userId) {
        return false;
      }

      const weeklyAvailability = weekViewsByUserId.get(userId);
      return weeklyAvailability
        ? tutorMatchesAvailabilityCriteria(weeklyAvailability, effectiveCriteria)
        : false;
    });

    totalCount = filteredRows.length;
    totalPages = Math.max(1, Math.ceil(totalCount / TUTOR_SEARCH_PAGE_SIZE));
    currentPage = Math.min(effectiveCriteria.page, totalPages);

    const offset = Math.max(0, (currentPage - 1) * TUTOR_SEARCH_PAGE_SIZE);
    rowsForPage = filteredRows.slice(offset, offset + TUTOR_SEARCH_PAGE_SIZE);
  } else {
    const countQuery = buildSearchQuery(effectiveCriteria, {
      subjectId: selectedSubject?.subjectId ?? null,
      levelId: effectiveCriteria.levelId,
      ukCountryId,
      searchLocation,
      countOnly: true,
      applyPagination: false
    });
    const countRows = await query<CountRow>(countQuery.sql, countQuery.params);
    totalCount = toPositiveInteger(countRows[0]?.totalCount) ?? 0;
    totalPages = Math.max(1, Math.ceil(totalCount / TUTOR_SEARCH_PAGE_SIZE));
    currentPage = Math.min(effectiveCriteria.page, totalPages);

    const resultQuery = buildSearchQuery(
      { ...effectiveCriteria, page: currentPage },
      {
        subjectId: selectedSubject?.subjectId ?? null,
        levelId: effectiveCriteria.levelId,
        ukCountryId,
        searchLocation,
        countOnly: false,
        applyPagination: true
      }
    );
    rowsForPage = await query<SearchTutorRow>(resultQuery.sql, resultQuery.params);
  }

  const userIds = rowsForPage
    .map((row) => toPositiveInteger(row.userId))
    .filter((value): value is number => value !== null);
  const [
    subjectsByUserId,
    pagedWeekViewsByUserId,
    modeSummariesByUserId,
    favouriteTutorUserIds
  ] = await Promise.all([
    getSubjectsForTutorCards(userIds, selectedSubject?.subjectId ?? null),
    hasAvailabilityFilter
      ? Promise.resolve(weekViewsByUserId)
      : getTutorWeekAvailabilityViews(userIds, effectiveCriteria.lessonStarting),
    getTutorAvailabilityModeSummaries(userIds),
    getFavouriteTutorUserIds(sessionMember?.userId ?? null, userIds)
  ]);

  const results = await Promise.all(
    rowsForPage.map(async (row) => {
      const userId = toPositiveInteger(row.userId);
      if (!userId) {
        return null;
      }

      const weeklyAvailability = pagedWeekViewsByUserId.get(userId);
      if (!weeklyAvailability) {
        return null;
      }

      const availabilityModeSummary = modeSummariesByUserId.get(userId) ?? {
        hasDirectAvailability: false,
        hasMessageAvailability: false,
        activeRuleCount: 0
      };
      const minInPersonRate = toRate(row.minInPersonRate);
      const maxInPersonRate = toRate(row.maxInPersonRate);
      const minOnlineRate = toRate(row.minOnlineRate);
      const maxOnlineRate = toRate(row.maxOnlineRate);
      const primaryCtaLabel =
        weeklyAvailability.bookingState === "message-only" || !availabilityModeSummary.hasDirectAvailability
          ? "Message tutor"
          : "Request lesson";

      return {
        userId,
        preferredName: toText(row.preferredName) || "Tutor",
        profileTitle: toNullableText(row.profileTitle),
        locationLabel: buildLocationLabel(row),
        isNew: (toNumber(row.memberDays) ?? 999) < 30,
        isFavourite: favouriteTutorUserIds.has(userId),
        canFavourite: sessionMember?.userId !== userId,
        rating: toNumber(row.avgRating) ?? 0,
        reviewCount: toPositiveInteger(row.noRatings) ?? 0,
        lastOnlineLabel: formatLastOnlineLabel(row.lastOnlineMinutes),
        minInPersonRate,
        maxInPersonRate,
        minOnlineRate,
        maxOnlineRate,
        offersInPerson:
          minInPersonRate !== null &&
          (toBooleanFlag(row.tutorsHome) || toTravelFlag(row.tutorTravels)),
        offersHome: toBooleanFlag(row.tutorsHome),
        offersOnline: minOnlineRate !== null && toBooleanFlag(row.tutorOnline),
        offersTravel: toTravelFlag(row.tutorTravels),
        teacher: toBooleanFlag(row.teacher),
        student: toBooleanFlag(row.student),
        degree: toBooleanFlag(row.degree),
        dbsVerified: toBooleanFlag(row.dbsVerified),
        distanceMiles: toNumber(row.distanceMiles),
        weeklyAvailability,
        availabilityModeSummary,
        profilePhotoUrl: await buildProfilePhotoUrl(
          userId,
          toPositiveInteger(row.photoMediaId),
          toNullableText(row.photoFileSuffix)
        ),
        subjects: (subjectsByUserId.get(userId) ?? []).slice(0, 4),
        profileHref: membersTutorProfileRoute(userId),
        primaryCtaHref:
          primaryCtaLabel === "Message tutor"
            ? membersTutorMessageRoute(userId)
            : membersTutorBookingOptionsRoute(userId),
        primaryCtaLabel
      } satisfies TutorSearchCardData;
    })
  );

  return {
    criteria: {
      ...effectiveCriteria,
      page: currentPage
    },
    selectedSubject,
    levelOptions,
    selectedLevelLabel: findLevelLabel(levelOptions, effectiveCriteria.levelId),
    totalCount,
    totalPages,
    currentPage,
    results: results.filter((row): row is TutorSearchCardData => row !== null)
  };
}

export async function resolveLegacyTutorSearchHref(
  rawSearchParams: Record<string, string | string[] | undefined>
): Promise<string> {
  const defaults = getDefaultTutorSearchCriteria();
  let subjectSlug = parseTutorSearchParams(rawSearchParams).subjectSlug;
  const legacySubjectId = parseTutorSearchInteger(
    readTutorSearchParamValue(rawSearchParams.subjectId)
  );

  if (!subjectSlug && legacySubjectId) {
    subjectSlug = (await getTutorSearchSubjectById(legacySubjectId))?.slug ?? null;
  }

  let levelId = parseTutorSearchParams(rawSearchParams).levelId;
  if (!levelId) {
    const legacyLevelRaw = readTutorSearchParamValue(rawSearchParams.levelId);
    if (legacyLevelRaw && legacyLevelRaw.toLowerCase() !== "all") {
      levelId = parseTutorSearchInteger(legacyLevelRaw.startsWith("item:") ? legacyLevelRaw.slice(5) : legacyLevelRaw);
    }
  }

  return buildTutorSearchHref({
    subjectSlug,
    levelId,
    location: readTutorSearchParamValue(rawSearchParams.postcode) ?? "",
    lessonStarting: defaults.lessonStarting,
    page: 1
  });
}
