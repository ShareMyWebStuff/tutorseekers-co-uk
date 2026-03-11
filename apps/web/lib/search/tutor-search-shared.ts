export const TUTOR_SEARCH_PAGE_SIZE = 20;
const DEFAULT_PAGE = 1;

export type TutorSearchMode = "any" | "online" | "in-person";
export type TutorAvailabilityFilter = "any" | "green" | "yellow" | "red";
export type TutorAvailabilityStatus = Exclude<TutorAvailabilityFilter, "any">;

export type TutorSearchSubjectSuggestion = {
  subjectId: number;
  subject: string;
};

export type TutorSearchSubjectSelection = TutorSearchSubjectSuggestion & {
  slug: string;
};

export type TutorSearchLevelItem = {
  levelItemId: number;
  levelItemTitle: string;
  order: number;
};

export type TutorSearchLevelGroup = {
  levelId: number;
  levelTitle: string;
  items: TutorSearchLevelItem[];
};

export type TutorSearchCriteria = {
  subjectSlug: string | null;
  levelId: number | null;
  mode: TutorSearchMode;
  location: string;
  minRate: number | null;
  maxRate: number | null;
  availability: TutorAvailabilityFilter;
  page: number;
};

export const DEFAULT_TUTOR_SEARCH_CRITERIA: TutorSearchCriteria = {
  subjectSlug: null,
  levelId: null,
  mode: "any",
  location: "",
  minRate: null,
  maxRate: null,
  availability: "any",
  page: DEFAULT_PAGE
};

export function createTutorSubjectSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function normalizeTutorSearchMode(value: unknown): TutorSearchMode {
  if (typeof value !== "string") {
    return "any";
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "online") {
    return "online";
  }

  if (normalized === "in-person" || normalized === "inperson" || normalized === "in_person") {
    return "in-person";
  }

  return "any";
}

export function normalizeTutorAvailabilityFilter(value: unknown): TutorAvailabilityFilter {
  if (typeof value !== "string") {
    return "any";
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "green" || normalized === "yellow" || normalized === "red") {
    return normalized;
  }

  return "any";
}

export function parseTutorSearchInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseTutorSearchRate(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value;
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const parsed = Number.parseFloat(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return Math.round(parsed * 100) / 100;
}

export function normalizeTutorSearchLocation(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

export function readTutorSearchParamValue(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) {
    return value.find((item) => typeof item === "string" && item.trim().length > 0)?.trim();
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  return undefined;
}

export function parseTutorSearchParams(
  rawParams:
    | Record<string, string | string[] | undefined>
    | URLSearchParams
): TutorSearchCriteria {
  const get = (key: string): string | undefined => {
    if (rawParams instanceof URLSearchParams) {
      return readTutorSearchParamValue(rawParams.getAll(key));
    }

    return readTutorSearchParamValue(rawParams[key]);
  };

  const subjectSlug = get("subject") ?? null;
  const mode = normalizeTutorSearchMode(get("mode"));
  const location = mode === "online" ? "" : normalizeTutorSearchLocation(get("location"));
  const availability = normalizeTutorAvailabilityFilter(get("availability"));
  let minRate = parseTutorSearchRate(get("minRate"));
  let maxRate = parseTutorSearchRate(get("maxRate"));

  if (minRate !== null && maxRate !== null && minRate > maxRate) {
    const lower = maxRate;
    maxRate = minRate;
    minRate = lower;
  }

  const parsedPage = parseTutorSearchInteger(get("page"));
  const parsedLevelId = subjectSlug ? parseTutorSearchInteger(get("level")) : null;

  return {
    subjectSlug,
    levelId: parsedLevelId,
    mode,
    location,
    minRate,
    maxRate,
    availability,
    page: parsedPage ?? DEFAULT_PAGE
  };
}

export function buildTutorSearchHref(input: Partial<TutorSearchCriteria>): string {
  const criteria: TutorSearchCriteria = {
    ...DEFAULT_TUTOR_SEARCH_CRITERIA,
    ...input
  };

  const params = new URLSearchParams();

  if (criteria.subjectSlug) {
    params.set("subject", criteria.subjectSlug);
  }

  if (criteria.levelId) {
    params.set("level", String(criteria.levelId));
  }

  if (criteria.mode !== "any") {
    params.set("mode", criteria.mode);
  }

  if (criteria.mode !== "online" && criteria.location.trim().length > 0) {
    params.set("location", criteria.location.trim());
  }

  if (criteria.minRate !== null) {
    params.set("minRate", String(criteria.minRate));
  }

  if (criteria.maxRate !== null) {
    params.set("maxRate", String(criteria.maxRate));
  }

  if (criteria.availability !== "any") {
    params.set("availability", criteria.availability);
  }

  if (criteria.page > DEFAULT_PAGE) {
    params.set("page", String(criteria.page));
  }

  const queryString = params.toString();
  return queryString.length > 0 ? `/tutor-search?${queryString}` : "/tutor-search";
}

export function buildTutorSubjectRoute(
  subjectSlug: string,
  input: Partial<TutorSearchCriteria> = {}
): string {
  const criteria: TutorSearchCriteria = {
    ...DEFAULT_TUTOR_SEARCH_CRITERIA,
    ...input,
    subjectSlug
  };

  const params = new URLSearchParams();

  if (criteria.levelId) {
    params.set("level", String(criteria.levelId));
  }

  if (criteria.mode !== "any") {
    params.set("mode", criteria.mode);
  }

  if (criteria.mode !== "online" && criteria.location.trim().length > 0) {
    params.set("location", criteria.location.trim());
  }

  if (criteria.minRate !== null) {
    params.set("minRate", String(criteria.minRate));
  }

  if (criteria.maxRate !== null) {
    params.set("maxRate", String(criteria.maxRate));
  }

  if (criteria.availability !== "any") {
    params.set("availability", criteria.availability);
  }

  if (criteria.page > DEFAULT_PAGE) {
    params.set("page", String(criteria.page));
  }

  const queryString = params.toString();
  return queryString.length > 0
    ? `/subjects/${encodeURIComponent(subjectSlug)}?${queryString}`
    : `/subjects/${encodeURIComponent(subjectSlug)}`;
}
