import "server-only";

import { cache } from "react";

import { getPool, query, type DbRow } from "@acme/db";

import { getSubjectLevelsBySubjectId } from "@/lib/db/subjects";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import {
  membersTutorBookingRoute,
  membersTutorProfileRoute
} from "@/lib/member/profile-routes";
import {
  buildTutorSearchHref,
  createTutorSubjectSlug,
  parseTutorSearchInteger,
  parseTutorSearchParams,
  readTutorSearchParamValue,
  TUTOR_SEARCH_PAGE_SIZE,
  type TutorAvailabilityStatus,
  type TutorSearchCriteria,
  type TutorSearchLevelGroup,
  type TutorSearchSubjectSelection
} from "@/lib/search/tutor-search-shared";

type SubjectRow = DbRow & {
  subjectId: number | string;
  subject: string;
};

type SearchCountRow = DbRow & {
  totalCount?: unknown;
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
  degree?: unknown;
  dbsVerified?: unknown;
  lastOnlineMinutes?: unknown;
  minInPersonRate?: unknown;
  maxInPersonRate?: unknown;
  minOnlineRate?: unknown;
  maxOnlineRate?: unknown;
  availabilitySlotCount?: unknown;
  photoMediaId?: unknown;
  photoFileSuffix?: unknown;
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

export type TutorSearchCardSubject = {
  subjectId: number;
  subject: string;
  subLevelId: number;
  levelItem: string;
  inPerson: number | null;
  online: number | null;
};

export type TutorSearchAvailabilitySummary = {
  status: TutorAvailabilityStatus;
  slotCount: number;
  label: string;
  detail: string;
};

export type TutorSearchCardData = {
  userId: number;
  preferredName: string;
  profileTitle: string | null;
  locationLabel: string;
  rating: number;
  reviewCount: number;
  lastOnlineLabel: string;
  minInPersonRate: number | null;
  maxInPersonRate: number | null;
  minOnlineRate: number | null;
  maxOnlineRate: number | null;
  offersInPerson: boolean;
  offersOnline: boolean;
  teacher: boolean;
  degree: boolean;
  dbsVerified: boolean;
  availability: TutorSearchAvailabilitySummary;
  profilePhotoUrl: string | null;
  subjects: TutorSearchCardSubject[];
  profileHref: string;
  bookHref: string;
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

function extractProcedureRowSets(rawProcedureResult: unknown): Array<DbRow[]> {
  if (!Array.isArray(rawProcedureResult)) {
    return [];
  }

  return rawProcedureResult.filter((item): item is DbRow[] => Array.isArray(item));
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

function getAvailabilitySummary(slotCountValue: unknown): TutorSearchAvailabilitySummary {
  const numericSlotCount = toNumber(slotCountValue);
  const slotCount = numericSlotCount !== null && numericSlotCount > 0 ? Math.round(numericSlotCount) : 0;

  if (slotCount >= 8) {
    return {
      status: "green",
      slotCount,
      label: "Good availability",
      detail: `${slotCount} open slots in the next 14 days`
    };
  }

  if (slotCount >= 1) {
    return {
      status: "yellow",
      slotCount,
      label: "Limited availability",
      detail: `${slotCount} open slot${slotCount === 1 ? "" : "s"} in the next 14 days`
    };
  }

  return {
    status: "red",
    slotCount: 0,
    label: "No current availability",
    detail: "No open slots in the next 14 days"
  };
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

function findLevelLabel(
  levelGroups: TutorSearchLevelGroup[],
  levelId: number | null
): string | null {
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

async function runTutorSearchProcedure(
  criteria: TutorSearchCriteria,
  subjectId: number | null,
  levelId: number | null
): Promise<{ totalCount: number; rows: SearchTutorRow[] }> {
  const offset = Math.max(0, (criteria.page - 1) * TUTOR_SEARCH_PAGE_SIZE);
  const [rawResult] = await getPool().query(
    "CALL `spSearchTutors`(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      0,
      subjectId ?? 0,
      levelId ?? 0,
      criteria.location,
      criteria.mode === "online" ? "O" : criteria.mode === "in-person" ? "P" : "A",
      criteria.minRate,
      criteria.maxRate,
      criteria.availability === "green"
        ? "G"
        : criteria.availability === "yellow"
          ? "Y"
          : criteria.availability === "red"
            ? "R"
            : "A",
      offset,
      TUTOR_SEARCH_PAGE_SIZE
    ]
  );

  const rowSets = extractProcedureRowSets(rawResult);
  const countRows = (rowSets[0] ?? []) as SearchCountRow[];
  const resultRows = (rowSets[1] ?? []) as SearchTutorRow[];
  const totalCountValue = toNumber(countRows[0]?.totalCount);

  return {
    totalCount: totalCountValue !== null ? Math.max(0, Math.round(totalCountValue)) : 0,
    rows: resultRows
  };
}

async function getSubjectsForTutorCards(
  userIds: number[],
  selectedSubjectId: number | null
): Promise<Map<number, TutorSearchCardSubject[]>> {
  if (userIds.length === 0) {
    return new Map<number, TutorSearchCardSubject[]>();
  }

  const placeholders = userIds.map(() => "?").join(", ");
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
    WHERE us.userId IN (${placeholders})
  `;

  if (selectedSubjectId) {
    sql += " AND us.subjectId = ?";
    params.push(selectedSubjectId);
  }

  sql += `
    ORDER BY
      us.userId ASC,
      ss.subject ASC,
      sli.orderAsc ASC,
      us.subLevelId ASC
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

export async function getTutorSearchPageData(
  rawSearchParams: Record<string, string | string[] | undefined>
): Promise<TutorSearchPageData> {
  const requestedCriteria = parseTutorSearchParams(rawSearchParams);
  const selectedSubject = requestedCriteria.subjectSlug
    ? await getTutorSearchSubjectBySlug(requestedCriteria.subjectSlug)
    : null;

  const levelOptions = selectedSubject
    ? await getTutorSearchLevelGroupsBySubjectId(selectedSubject.subjectId)
    : [];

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

  let searchResult = await runTutorSearchProcedure(
    effectiveCriteria,
    selectedSubject?.subjectId ?? null,
    effectiveCriteria.levelId
  );

  let totalPages = Math.max(1, Math.ceil(searchResult.totalCount / TUTOR_SEARCH_PAGE_SIZE));
  let currentPage = Math.min(effectiveCriteria.page, totalPages);

  if (currentPage !== effectiveCriteria.page) {
    const adjustedCriteria = { ...effectiveCriteria, page: currentPage };
    searchResult = await runTutorSearchProcedure(
      adjustedCriteria,
      selectedSubject?.subjectId ?? null,
      effectiveCriteria.levelId
    );
  }

  totalPages = Math.max(1, Math.ceil(searchResult.totalCount / TUTOR_SEARCH_PAGE_SIZE));
  currentPage = Math.min(effectiveCriteria.page, totalPages);

  const userIds = searchResult.rows
    .map((row) => toPositiveInteger(row.userId))
    .filter((value): value is number => value !== null);

  const subjectsByUserId = await getSubjectsForTutorCards(
    userIds,
    selectedSubject?.subjectId ?? null
  );

  const results = await Promise.all(
    searchResult.rows.map(async (row) => {
      const userId = toPositiveInteger(row.userId);
      if (!userId) {
        return null;
      }

      const minInPersonRate = toRate(row.minInPersonRate);
      const maxInPersonRate = toRate(row.maxInPersonRate);
      const minOnlineRate = toRate(row.minOnlineRate);
      const maxOnlineRate = toRate(row.maxOnlineRate);

      return {
        userId,
        preferredName: toText(row.preferredName) || "Tutor",
        profileTitle: toNullableText(row.profileTitle),
        locationLabel: buildLocationLabel(row),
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
        offersOnline: minOnlineRate !== null && toBooleanFlag(row.tutorOnline),
        teacher: toBooleanFlag(row.teacher),
        degree: toBooleanFlag(row.degree),
        dbsVerified: toBooleanFlag(row.dbsVerified),
        availability: getAvailabilitySummary(row.availabilitySlotCount),
        profilePhotoUrl: await buildProfilePhotoUrl(
          userId,
          toPositiveInteger(row.photoMediaId),
          toNullableText(row.photoFileSuffix)
        ),
        subjects: (subjectsByUserId.get(userId) ?? []).slice(0, 4),
        profileHref: membersTutorProfileRoute(userId),
        bookHref: membersTutorBookingRoute(userId)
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
    totalCount: searchResult.totalCount,
    totalPages,
    currentPage,
    results: results.filter((row): row is TutorSearchCardData => row !== null)
  };
}

export async function resolveLegacyTutorSearchHref(
  rawSearchParams: Record<string, string | string[] | undefined>
): Promise<string> {
  const canonicalCriteria = parseTutorSearchParams(rawSearchParams);
  let subjectSlug = canonicalCriteria.subjectSlug;

  const legacySubjectId = parseTutorSearchInteger(
    readTutorSearchParamValue(rawSearchParams.subjectId)
  );
  if (!subjectSlug && legacySubjectId) {
    subjectSlug = (await getTutorSearchSubjectById(legacySubjectId))?.slug ?? null;
  }

  let levelId = canonicalCriteria.levelId;
  if (!levelId) {
    const legacyLevelRaw = readTutorSearchParamValue(rawSearchParams.levelId);
    if (legacyLevelRaw && legacyLevelRaw.toLowerCase() !== "all") {
      const levelToken = legacyLevelRaw.startsWith("item:")
        ? legacyLevelRaw.slice(5)
        : legacyLevelRaw;
      levelId = parseTutorSearchInteger(levelToken);
    }
  }

  const legacyModeRaw = readTutorSearchParamValue(rawSearchParams.mode);
  const mode =
    legacyModeRaw?.toLowerCase() === "online"
      ? "online"
      : canonicalCriteria.mode;

  const legacyLocation = readTutorSearchParamValue(rawSearchParams.postcode);
  const location =
    mode === "online"
      ? ""
      : canonicalCriteria.location || legacyLocation || "";

  return buildTutorSearchHref({
    ...canonicalCriteria,
    subjectSlug,
    levelId,
    mode,
    location,
    page: 1
  });
}
