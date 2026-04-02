import { parseDateOnly } from "@/lib/member/availability-time";
import { WEEKDAY_OPTIONS } from "@/lib/member/availability-models";

export const TUTOR_SEARCH_PAGE_SIZE = 20;
const DEFAULT_PAGE = 1;
const DEFAULT_MIN_PRICE = 5;
const DEFAULT_MAX_PRICE = 150;

export type TutorSearchSort =
  | "price-low"
  | "price-high"
  | "rating-high"
  | "distance-near";
export type TutorSearchLocationMode = "postcode" | "online";
export type TutorSearchGenderFilter = "both" | "female" | "male";
export type TutorSearchInternationalFilter = "all" | "uk" | "international";
export type TutorSearchExperienceFilter = "teacher" | "student" | "degree";
export type TutorSearchAvailabilityTimeFilter = "before-12" | "12-4" | "after-4";

export const TUTOR_SEARCH_AVAILABILITY_DAY_OPTIONS = WEEKDAY_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
  shortLabel: option.label.slice(0, 3)
})) as Array<{ value: number; label: string; shortLabel: string }>;

export const TUTOR_SEARCH_AVAILABILITY_TIME_OPTIONS: Array<{
  value: TutorSearchAvailabilityTimeFilter;
  label: string;
}> = [
  { value: "before-12", label: "Before 12" },
  { value: "12-4", label: "12 - 4" },
  { value: "after-4", label: "After 4pm" }
];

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
  locationMode: TutorSearchLocationMode;
  location: string;
  lessonStarting: string;
  availabilityDays: number[];
  availabilityTimes: TutorSearchAvailabilityTimeFilter[];
  minPrice: number;
  maxPrice: number;
  gender: TutorSearchGenderFilter;
  international: TutorSearchInternationalFilter;
  experience: TutorSearchExperienceFilter[];
  rating: number;
  sort: TutorSearchSort;
  page: number;
};

export const TUTOR_SEARCH_MIN_PRICE = DEFAULT_MIN_PRICE;
export const TUTOR_SEARCH_MAX_PRICE = DEFAULT_MAX_PRICE;
export const TUTOR_SEARCH_PRICE_OPTIONS = Array.from(
  { length: (DEFAULT_MAX_PRICE - DEFAULT_MIN_PRICE) / 5 + 1 },
  (_, index) => DEFAULT_MIN_PRICE + index * 5
);

function getTodayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDefaultTutorSearchAvailabilityDays(): number[] {
  return TUTOR_SEARCH_AVAILABILITY_DAY_OPTIONS.map((option) => option.value);
}

export function getDefaultTutorSearchAvailabilityTimes(): TutorSearchAvailabilityTimeFilter[] {
  return TUTOR_SEARCH_AVAILABILITY_TIME_OPTIONS.map((option) => option.value);
}

function sortAvailabilityDays(days: number[]): number[] {
  const order = new Map(
    getDefaultTutorSearchAvailabilityDays().map((value, index) => [value, index])
  );

  return [...new Set(days)]
    .filter((value) => order.has(value))
    .sort((left, right) => (order.get(left) ?? 0) - (order.get(right) ?? 0));
}

function normalizeAvailabilityDays(value: unknown): number[] {
  if (typeof value !== "string") {
    return getDefaultTutorSearchAvailabilityDays();
  }

  const days = value
    .split(",")
    .map((item) => item.trim())
    .map((item) => Number.parseInt(item, 10))
    .filter((item) => Number.isInteger(item));

  const normalized = sortAvailabilityDays(days);
  return normalized.length > 0 ? normalized : getDefaultTutorSearchAvailabilityDays();
}

function normalizeAvailabilityTimes(value: unknown): TutorSearchAvailabilityTimeFilter[] {
  if (typeof value !== "string") {
    return getDefaultTutorSearchAvailabilityTimes();
  }

  const values = value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(
      (item): item is TutorSearchAvailabilityTimeFilter =>
        item === "before-12" || item === "12-4" || item === "after-4"
    );

  const normalized = sortAvailabilityTimes(values);

  return normalized.length > 0 ? normalized : getDefaultTutorSearchAvailabilityTimes();
}

function sortAvailabilityTimes(
  values: TutorSearchAvailabilityTimeFilter[]
): TutorSearchAvailabilityTimeFilter[] {
  return TUTOR_SEARCH_AVAILABILITY_TIME_OPTIONS
    .map((option) => option.value)
    .filter((option) => values.includes(option));
}

export function hasDefaultTutorSearchAvailabilityFilter(criteria: Pick<
  TutorSearchCriteria,
  "availabilityDays" | "availabilityTimes"
>): boolean {
  const defaultDays = getDefaultTutorSearchAvailabilityDays();
  const defaultTimes = getDefaultTutorSearchAvailabilityTimes();

  return (
    sortAvailabilityDays(criteria.availabilityDays).join(",") === defaultDays.join(",") &&
    sortAvailabilityTimes(criteria.availabilityTimes).join(",") === defaultTimes.join(",")
  );
}

export function getDefaultTutorSearchCriteria(): TutorSearchCriteria {
  return {
    subjectSlug: null,
    levelId: null,
    locationMode: "postcode",
    location: "",
    lessonStarting: getTodayDateOnly(),
    availabilityDays: getDefaultTutorSearchAvailabilityDays(),
    availabilityTimes: getDefaultTutorSearchAvailabilityTimes(),
    minPrice: DEFAULT_MIN_PRICE,
    maxPrice: DEFAULT_MAX_PRICE,
    gender: "both",
    international: "all",
    experience: [],
    rating: 0,
    sort: "rating-high",
    page: DEFAULT_PAGE
  };
}

export function createTutorSubjectSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['â€™]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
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

export function normalizeTutorSearchLocation(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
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

function normalizeLessonStarting(value: unknown): string {
  if (typeof value === "string" && parseDateOnly(value)) {
    return value;
  }

  return getTodayDateOnly();
}

function normalizePriceBoundary(value: unknown, fallback: number): number {
  const parsed = parseTutorSearchInteger(value);
  if (!parsed) {
    return fallback;
  }

  return Math.max(DEFAULT_MIN_PRICE, Math.min(DEFAULT_MAX_PRICE, parsed));
}

function normalizeGender(value: unknown): TutorSearchGenderFilter {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (normalized === "female" || normalized === "male") {
    return normalized;
  }

  return "both";
}

function normalizeInternational(value: unknown): TutorSearchInternationalFilter {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (normalized === "uk" || normalized === "international") {
    return normalized;
  }

  return "all";
}

function normalizeExperience(value: unknown): TutorSearchExperienceFilter[] {
  if (typeof value !== "string") {
    return [];
  }

  const values = value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item): item is TutorSearchExperienceFilter =>
      item === "teacher" || item === "student" || item === "degree"
    );

  return [...new Set(values)];
}

function normalizeRating(value: unknown): number {
  const parsed = parseTutorSearchInteger(value);
  if (!parsed) {
    return 0;
  }

  return Math.max(0, Math.min(5, parsed));
}

function normalizeSort(value: unknown): TutorSearchSort {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";

  if (
    normalized === "price-low" ||
    normalized === "price-high" ||
    normalized === "rating-high" ||
    normalized === "distance-near"
  ) {
    return normalized;
  }

  return "rating-high";
}

function normalizeLocationMode(value: unknown): TutorSearchLocationMode {
  return value === "online" ? "online" : "postcode";
}

export function parseTutorSearchParams(
  rawParams:
    | Record<string, string | string[] | undefined>
    | URLSearchParams
): TutorSearchCriteria {
  const defaults = getDefaultTutorSearchCriteria();
  const get = (key: string): string | undefined => {
    if (rawParams instanceof URLSearchParams) {
      return readTutorSearchParamValue(rawParams.getAll(key));
    }

    return readTutorSearchParamValue(rawParams[key]);
  };

  const subjectSlug = get("subject") ?? null;
  const parsedPage = parseTutorSearchInteger(get("page"));
  const parsedLevelId = subjectSlug ? parseTutorSearchInteger(get("level")) : null;
  const parsedMinPrice = normalizePriceBoundary(get("minPrice"), DEFAULT_MIN_PRICE);
  const parsedMaxPrice = normalizePriceBoundary(get("maxPrice"), DEFAULT_MAX_PRICE);
  const minPrice = Math.min(parsedMinPrice, parsedMaxPrice);
  const maxPrice = Math.max(parsedMinPrice, parsedMaxPrice);

  return {
    subjectSlug,
    levelId: parsedLevelId,
    locationMode: normalizeLocationMode(get("locationMode")),
    location: normalizeTutorSearchLocation(get("location")),
    lessonStarting: normalizeLessonStarting(get("lessonStarting")),
    availabilityDays: normalizeAvailabilityDays(get("availabilityDays")),
    availabilityTimes: normalizeAvailabilityTimes(get("availabilityTimes")),
    minPrice,
    maxPrice,
    gender: normalizeGender(get("gender")),
    international: normalizeInternational(get("international")),
    experience: normalizeExperience(get("experience")),
    rating: normalizeRating(get("rating")),
    sort: normalizeSort(get("sort")),
    page: parsedPage ?? defaults.page
  };
}

export function buildTutorSearchHref(input: Partial<TutorSearchCriteria>): string {
  const defaults = getDefaultTutorSearchCriteria();
  const criteria: TutorSearchCriteria = {
    ...defaults,
    ...input
  };

  const params = new URLSearchParams();

  if (criteria.subjectSlug) {
    params.set("subject", criteria.subjectSlug);
  }

  if (criteria.levelId) {
    params.set("level", String(criteria.levelId));
  }

  if (criteria.location.trim().length > 0) {
    params.set("location", criteria.location.trim());
  }

  if (criteria.locationMode !== defaults.locationMode) {
    params.set("locationMode", criteria.locationMode);
  }

  if (criteria.lessonStarting !== defaults.lessonStarting) {
    params.set("lessonStarting", criteria.lessonStarting);
  }

  if (sortAvailabilityDays(criteria.availabilityDays).join(",") !== defaults.availabilityDays.join(",")) {
    params.set("availabilityDays", sortAvailabilityDays(criteria.availabilityDays).join(","));
  }

  if (sortAvailabilityTimes(criteria.availabilityTimes).join(",") !== defaults.availabilityTimes.join(",")) {
    params.set("availabilityTimes", sortAvailabilityTimes(criteria.availabilityTimes).join(","));
  }

  if (criteria.minPrice !== defaults.minPrice) {
    params.set("minPrice", String(criteria.minPrice));
  }

  if (criteria.maxPrice !== defaults.maxPrice) {
    params.set("maxPrice", String(criteria.maxPrice));
  }

  if (criteria.gender !== defaults.gender) {
    params.set("gender", criteria.gender);
  }

  if (criteria.international !== defaults.international) {
    params.set("international", criteria.international);
  }

  if (criteria.experience.length > 0) {
    params.set("experience", criteria.experience.join(","));
  }

  if (criteria.rating !== defaults.rating) {
    params.set("rating", String(criteria.rating));
  }

  if (criteria.sort !== defaults.sort) {
    params.set("sort", criteria.sort);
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
  return buildTutorSearchHref({
    ...input,
    subjectSlug,
    page: 1
  });
}
