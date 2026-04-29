"use client";

import { ArrowUpDown, Check, ChevronDown, Route, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition
} from "react";

import {
  getTutorSubjectLevelsAction,
  searchTutorSubjectsAction
} from "@/lib/search/tutor-search-actions";
import {
  buildTutorSearchHref,
  createTutorSubjectSlug,
  getDefaultTutorSearchAvailabilityDays,
  getDefaultTutorSearchAvailabilityTimes,
  hasDefaultTutorSearchAvailabilityFilter,
  parseTutorSearchInteger,
  TUTOR_SEARCH_AVAILABILITY_DAY_OPTIONS,
  TUTOR_SEARCH_AVAILABILITY_TIME_OPTIONS,
  TUTOR_SEARCH_MAX_PRICE,
  TUTOR_SEARCH_MIN_PRICE,
  type TutorSearchAvailabilityTimeFilter,
  type TutorSearchCriteria,
  type TutorSearchExperienceFilter,
  type TutorSearchGenderFilter,
  type TutorSearchInternationalFilter,
  type TutorSearchLevelGroup,
  type TutorSearchLocationMode,
  type TutorSearchSort,
  type TutorSearchSubjectSelection,
  type TutorSearchSubjectSuggestion
} from "@/lib/search/tutor-search-shared";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from "@/components/ui/sheet";

type TutorSearchFormProps = {
  variant: "filters";
  initialCriteria: TutorSearchCriteria;
  initialSubject: TutorSearchSubjectSelection | null;
  initialLevels: TutorSearchLevelGroup[];
};

type FormErrors = {
  subject?: string;
  level?: string;
};

type ActiveFilterChipKey =
  | "availability"
  | "price"
  | "rating"
  | "gender"
  | "experience"
  | "international";

type ActiveFilterChip = {
  key: ActiveFilterChipKey;
  label: string;
};

const SORT_OPTIONS: Array<{
  value: TutorSearchSort;
  title: string;
  subtitle: string;
  triggerLabel: string;
  Icon: typeof ArrowUpDown;
}> = [
  {
    value: "price-low",
    title: "Price",
    subtitle: "Low to high",
    triggerLabel: "Price",
    Icon: ArrowUpDown
  },
  {
    value: "price-high",
    title: "Price",
    subtitle: "High to low",
    triggerLabel: "Price",
    Icon: ArrowUpDown
  },
  {
    value: "rating-high",
    title: "Rating",
    subtitle: "High to low",
    triggerLabel: "Rating",
    Icon: Star
  },
  {
    value: "distance-near",
    title: "Distance",
    subtitle: "Near to far",
    triggerLabel: "Distance",
    Icon: Route
  }
];

const EXPERIENCE_OPTIONS: Array<{
  value: TutorSearchExperienceFilter;
  label: string;
  description: string;
}> = [
  {
    value: "teacher",
    label: "Only teachers",
    description: "Tutors marked as qualified teachers."
  },
  {
    value: "student",
    label: "Only students",
    description: "Tutors currently studying."
  },
  {
    value: "degree",
    label: "Only degree",
    description: "Tutors marked with degree-level study."
  }
];

function getInitialLevelValue(
  initialSubject: TutorSearchSubjectSelection | null,
  initialCriteria: TutorSearchCriteria,
  initialLevels: TutorSearchLevelGroup[]
): string {
  if (initialCriteria.levelId) {
    return String(initialCriteria.levelId);
  }

  return initialSubject || initialLevels.length > 0 ? "all" : "";
}

function getPriceLabel(value: number): string {
  return value >= TUTOR_SEARCH_MAX_PRICE ? `£${TUTOR_SEARCH_MAX_PRICE}+` : `£${value}`;
}

function getCompactAvailabilityDayLabel(value: number): string {
  const option = TUTOR_SEARCH_AVAILABILITY_DAY_OPTIONS.find((item) => item.value === value);
  return option ? option.label.slice(0, 3) : String(value);
}

function getAvailabilitySummaryLabel(days: number[]): string {
  if (days.length === TUTOR_SEARCH_AVAILABILITY_DAY_OPTIONS.length) {
    return "All";
  }

  return summarizeLabels(days.map((day) => getCompactAvailabilityDayLabel(day)), 3);
}

function getPriceSummaryLabel(minPrice: number, maxPrice: number): string {
  if (minPrice === TUTOR_SEARCH_MIN_PRICE && maxPrice === TUTOR_SEARCH_MAX_PRICE) {
    return "All";
  }

  if (minPrice === maxPrice) {
    return getPriceLabel(maxPrice);
  }

  return `${getPriceLabel(minPrice)} - ${getPriceLabel(maxPrice)}`;
}

function getGenderSummaryLabel(gender: TutorSearchGenderFilter): string {
  if (gender === "female") {
    return "Female";
  }

  if (gender === "male") {
    return "Male";
  }

  return "All";
}

function getExperienceSummaryLabel(experience: TutorSearchExperienceFilter[]): string {
  if (experience.length === 0) {
    return "All";
  }

  const labels = experience.map((item) => {
    if (item === "teacher") {
      return "Teacher";
    }

    if (item === "student") {
      return "Student";
    }

    return "Degree";
  });

  return summarizeLabels(labels, 3);
}

function getInternationalSummaryLabel(international: TutorSearchInternationalFilter): string {
  if (international === "uk") {
    return "UK";
  }

  if (international === "international") {
    return "International";
  }

  return "All";
}

function getRatingSummaryLabel(value: number): string {
  if (value <= 0) {
    return "All";
  }

  if (value >= 5) {
    return "5 star";
  }

  return `${value} star+`;
}

function summarizeLabels(labels: string[], maxVisible = 2): string {
  if (labels.length <= maxVisible) {
    return labels.join(", ");
  }

  return `${labels.slice(0, maxVisible).join(", ")} +${labels.length - maxVisible}`;
}

function getAvailabilityChipLabel(days: number[], times: TutorSearchAvailabilityTimeFilter[]): string {
  const dayLabels = TUTOR_SEARCH_AVAILABILITY_DAY_OPTIONS
    .filter((option) => days.includes(option.value))
    .map((option) => option.label);
  const timeLabels = TUTOR_SEARCH_AVAILABILITY_TIME_OPTIONS
    .filter((option) => times.includes(option.value))
    .map((option) => option.label);

  return `Availability: ${summarizeLabels(dayLabels)} / ${summarizeLabels(timeLabels)}`;
}

export function TutorSearchForm({
  initialCriteria,
  initialSubject,
  initialLevels
}: TutorSearchFormProps) {
  const router = useRouter();
  const listboxId = useId();
  const blurTimeoutRef = useRef<number | null>(null);
  const requestIdRef = useRef(0);
  const [isSubmitting, startTransition] = useTransition();

  const [subjectInput, setSubjectInput] = useState(initialSubject?.subject ?? "");
  const [selectedSubject, setSelectedSubject] = useState<TutorSearchSubjectSelection | null>(
    initialSubject
  );
  const [subjectSuggestions, setSubjectSuggestions] = useState<TutorSearchSubjectSuggestion[]>([]);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [isSubjectsLoading, setIsSubjectsLoading] = useState(false);

  const [levelGroups, setLevelGroups] = useState(initialLevels);
  const [levelValue, setLevelValue] = useState(
    getInitialLevelValue(initialSubject, initialCriteria, initialLevels)
  );
  const [isLevelsLoading, setIsLevelsLoading] = useState(false);

  const [locationMode, setLocationMode] = useState<TutorSearchLocationMode>(
    initialCriteria.locationMode
  );
  const [location, setLocation] = useState(initialCriteria.location);
  const [lessonStarting, setLessonStarting] = useState(initialCriteria.lessonStarting);
  const [availabilityDays, setAvailabilityDays] = useState(initialCriteria.availabilityDays);
  const [availabilityTimes, setAvailabilityTimes] = useState(initialCriteria.availabilityTimes);
  const [minPrice, setMinPrice] = useState(initialCriteria.minPrice);
  const [maxPrice, setMaxPrice] = useState(initialCriteria.maxPrice);
  const [gender, setGender] = useState<TutorSearchGenderFilter>(initialCriteria.gender);
  const [international, setInternational] = useState<TutorSearchInternationalFilter>(
    initialCriteria.international
  );
  const [experience, setExperience] = useState<TutorSearchExperienceFilter[]>(
    initialCriteria.experience
  );
  const [rating, setRating] = useState(initialCriteria.rating);
  const [sort, setSort] = useState<TutorSearchSort>(initialCriteria.sort);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const showSuggestionList = isSuggestionsOpen && subjectSuggestions.length > 0;
  const isOnlineMode = locationMode === "online";
  const defaultLevelGroups = useMemo(
    () => (initialSubject ? [] : initialLevels),
    [initialLevels, initialSubject]
  );
  const totalLevelItems = useMemo(
    () => levelGroups.reduce((count, group) => count + group.items.length, 0),
    [levelGroups]
  );
  const showAllLevelOption = totalLevelItems > 1;
  const activeFilterChips = useMemo(() => {
    const chips: ActiveFilterChip[] = [];

    if (!hasDefaultTutorSearchAvailabilityFilter({ availabilityDays, availabilityTimes })) {
      chips.push({
        key: "availability",
        label: getAvailabilityChipLabel(availabilityDays, availabilityTimes)
      });
    }

    if (minPrice > TUTOR_SEARCH_MIN_PRICE || maxPrice < TUTOR_SEARCH_MAX_PRICE) {
      chips.push({
        key: "price",
        label: `Price: ${getPriceSummaryLabel(minPrice, maxPrice)}`
      });
    }

    if (rating > 0) {
      chips.push({
        key: "rating",
        label: `Rating: ${getRatingSummaryLabel(rating)}`
      });
    }

    if (gender !== "both") {
      chips.push({
        key: "gender",
        label: `Gender: ${gender === "female" ? "Female" : "Male"}`
      });
    }

    if (experience.length > 0) {
      chips.push({
        key: "experience",
        label: `Experience: ${getExperienceSummaryLabel(experience)}`
      });
    }

    if (international !== "all") {
      chips.push({
        key: "international",
        label: `International: ${international === "uk" ? "UK" : "International"}`
      });
    }

    return chips;
  }, [
    availabilityDays,
    availabilityTimes,
    experience,
    gender,
    international,
    maxPrice,
    minPrice,
    rating
  ]);
  const activeFilterCount = activeFilterChips.length;
  const currentSortOption = SORT_OPTIONS.find((option) => option.value === sort) ?? SORT_OPTIONS[0];

  function clearSubjectSelection(nextInput: string) {
    setSelectedSubject(null);
    setSubjectInput(nextInput);
    setLevelGroups(defaultLevelGroups);
    setLevelValue(defaultLevelGroups.length > 0 ? "all" : "");
  }

  async function fetchLevels(subjectId: number) {
    setIsLevelsLoading(true);

    try {
      const levels = await getTutorSubjectLevelsAction(subjectId);
      setLevelGroups(levels);
    } finally {
      setIsLevelsLoading(false);
    }
  }

  function selectSubject(subject: TutorSearchSubjectSuggestion) {
    const normalizedSubject: TutorSearchSubjectSelection = {
      ...subject,
      slug: createTutorSubjectSlug(subject.subject)
    };

    setSelectedSubject(normalizedSubject);
    setSubjectInput(subject.subject);
    setSubjectSuggestions([]);
    setIsSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    setLevelGroups([]);
    setLevelValue("all");
    setErrors((current) => ({ ...current, subject: undefined, level: undefined }));
    void fetchLevels(subject.subjectId);
  }

  useEffect(() => {
    if (selectedSubject && subjectInput.trim() === selectedSubject.subject) {
      return;
    }

    const trimmed = subjectInput.trim();
    if (trimmed.length < 2) {
      setSubjectSuggestions([]);
      setIsSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
      setIsSubjectsLoading(false);
      return;
    }

    const timerId = window.setTimeout(() => {
      const currentRequestId = requestIdRef.current + 1;
      requestIdRef.current = currentRequestId;
      setIsSubjectsLoading(true);

      void (async () => {
        try {
          const results = await searchTutorSubjectsAction(trimmed);
          if (requestIdRef.current !== currentRequestId) {
            return;
          }

          setSubjectSuggestions(results);
          setIsSuggestionsOpen(true);
          setActiveSuggestionIndex(results.length > 0 ? 0 : -1);
        } catch {
          if (requestIdRef.current !== currentRequestId) {
            return;
          }

          setSubjectSuggestions([]);
        } finally {
          if (requestIdRef.current === currentRequestId) {
            setIsSubjectsLoading(false);
          }
        }
      })();
    }, 250);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [selectedSubject, subjectInput]);

  useEffect(
    () => () => {
      if (blurTimeoutRef.current !== null) {
        window.clearTimeout(blurTimeoutRef.current);
      }
    },
    []
  );

  function handleSubjectInputBlur() {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
    }

    blurTimeoutRef.current = window.setTimeout(() => {
      setIsSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }, 120);
  }

  function handleSubjectInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestionList) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((index) =>
        index + 1 >= subjectSuggestions.length ? 0 : index + 1
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex((index) =>
        index - 1 < 0 ? subjectSuggestions.length - 1 : index - 1
      );
      return;
    }

    if (event.key === "Enter" && activeSuggestionIndex >= 0) {
      event.preventDefault();
      const subject = subjectSuggestions[activeSuggestionIndex];
      if (subject) {
        selectSubject(subject);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setIsSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }
  }

  function toggleExperience(value: TutorSearchExperienceFilter, checked: boolean) {
    setExperience((current) => {
      if (checked) {
        return current.includes(value) ? current : [...current, value];
      }

      return current.filter((item) => item !== value);
    });
  }

  function toggleAvailabilityDay(value: number, checked: boolean) {
    setAvailabilityDays((current) => {
      if (checked) {
        return current.includes(value) ? current : [...current, value];
      }

      if (current.length === 1) {
        return current;
      }

      return current.filter((item) => item !== value);
    });
  }

  function toggleAvailabilityTime(value: TutorSearchAvailabilityTimeFilter, checked: boolean) {
    setAvailabilityTimes((current) => {
      if (checked) {
        return current.includes(value) ? current : [...current, value];
      }

      if (current.length === 1) {
        return current;
      }

      return current.filter((item) => item !== value);
    });
  }

  function validate() {
    const nextErrors: FormErrors = {};
    const trimmedSubjectInput = subjectInput.trim();

    if (trimmedSubjectInput.length > 0 && !selectedSubject) {
      nextErrors.subject = "Select a subject from the list.";
    }

    let nextLevelId: number | null = null;
    if (levelValue !== "all") {
      nextLevelId = parseTutorSearchInteger(levelValue);
    }

    if (levelValue && levelValue !== "all" && nextLevelId === null) {
      nextErrors.level = "Select a valid subject level.";
    }

    return {
      ok: Object.keys(nextErrors).length === 0,
      nextErrors,
      nextLevelId
    };
  }

  function buildNextHref(overrides: Partial<TutorSearchCriteria> = {}) {
    const validation = validate();
    setErrors(validation.nextErrors);

    if (!validation.ok) {
      return null;
    }

    return buildTutorSearchHref({
      subjectSlug: selectedSubject?.slug ?? null,
      levelId: validation.nextLevelId,
      locationMode,
      location: locationMode === "online" ? "" : location,
      lessonStarting,
      availabilityDays,
      availabilityTimes,
      minPrice,
      maxPrice,
      gender,
      international,
      experience,
      rating,
      sort,
      page: 1,
      ...overrides
    });
  }

  function handleLocationModeChange(value: string) {
    if (value !== "postcode" && value !== "online") {
      return;
    }

    setLocationMode(value);
    if (value === "online") {
      setLocation("");
    }
  }

  function runSearch(overrides: Partial<TutorSearchCriteria> = {}, onComplete?: () => void) {
    const href = buildNextHref(overrides);
    if (!href) {
      return;
    }

    startTransition(() => {
      router.push(href);
      onComplete?.();
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch();
  }

  function changeSort(nextSort: TutorSearchSort) {
    setSort(nextSort);
    runSearch({ sort: nextSort });
  }

  function removeFilterChip(filterKey: ActiveFilterChipKey) {
    if (filterKey === "availability") {
      const nextAvailabilityDays = getDefaultTutorSearchAvailabilityDays();
      const nextAvailabilityTimes = getDefaultTutorSearchAvailabilityTimes();

      setAvailabilityDays(nextAvailabilityDays);
      setAvailabilityTimes(nextAvailabilityTimes);
      runSearch({
        availabilityDays: nextAvailabilityDays,
        availabilityTimes: nextAvailabilityTimes
      });
      return;
    }

    if (filterKey === "price") {
      setMinPrice(TUTOR_SEARCH_MIN_PRICE);
      setMaxPrice(TUTOR_SEARCH_MAX_PRICE);
      runSearch({
        minPrice: TUTOR_SEARCH_MIN_PRICE,
        maxPrice: TUTOR_SEARCH_MAX_PRICE
      });
      return;
    }

    if (filterKey === "rating") {
      setRating(0);
      runSearch({ rating: 0 });
      return;
    }

    if (filterKey === "gender") {
      setGender("both");
      runSearch({ gender: "both" });
      return;
    }

    if (filterKey === "experience") {
      setExperience([]);
      runSearch({ experience: [] });
      return;
    }

    setInternational("all");
    runSearch({ international: "all" });
  }

  function renderFilterTrigger(title: string, value: string) {
    return <span className="truncate font-semibold text-[#1c4966]">{`${title} - ${value}`}</span>;
  }

  return (
    <Card className="overflow-visible border-[#D9E2EC] bg-white shadow-[0_16px_48px_rgba(8,24,35,0.08)]">
      <CardContent className="p-0">
        <div className="border-b border-[#dfe7ef] bg-[radial-gradient(circle_at_top_left,#eef6fd_0%,#ffffff_48%,#f8fbfd_100%)] p-5 md:p-6">
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr_1fr_1fr_auto] lg:items-end">
              <div className="relative">
                <Label className="mb-1.5 block text-[#1c4966]">Subject</Label>
                <Input
                  value={subjectInput}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    if (selectedSubject && nextValue.trim() !== selectedSubject.subject) {
                      clearSubjectSelection(nextValue);
                    } else {
                      setSubjectInput(nextValue);
                    }

                    setErrors((current) => ({ ...current, subject: undefined, level: undefined }));
                    setIsSuggestionsOpen(nextValue.trim().length >= 2);
                  }}
                  onFocus={() => {
                    if (subjectSuggestions.length > 0) {
                      setIsSuggestionsOpen(true);
                    }
                  }}
                  onBlur={handleSubjectInputBlur}
                  onKeyDown={handleSubjectInputKeyDown}
                  placeholder="Start typing a subject"
                  role="combobox"
                  aria-expanded={showSuggestionList}
                  aria-controls={listboxId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    activeSuggestionIndex >= 0 ? `${listboxId}-option-${activeSuggestionIndex}` : undefined
                  }
                  autoComplete="off"
                  className="border-[#c8d6e2] bg-white"
                />

                {showSuggestionList ? (
                  <ul
                    id={listboxId}
                    role="listbox"
                    className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-2xl border border-[#d4dce4] bg-white p-1 shadow-lg"
                  >
                    {subjectSuggestions.map((subject, index) => {
                      const isActive = index === activeSuggestionIndex;

                      return (
                        <li
                          id={`${listboxId}-option-${index}`}
                          key={subject.subjectId}
                          role="option"
                          aria-selected={isActive}
                          className={cn(
                            "cursor-pointer rounded-xl px-3 py-2 text-sm",
                            isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                          )}
                          onMouseDown={(mouseEvent) => {
                            mouseEvent.preventDefault();
                            selectSubject(subject);
                          }}
                        >
                          {subject.subject}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                {isSubjectsLoading ? (
                  <p className="mt-1 text-xs text-muted-foreground">Searching subjects...</p>
                ) : null}
                {errors.subject ? <p className="mt-1 text-xs text-error">{errors.subject}</p> : null}
              </div>

              <div>
                <Label className="mb-1.5 block text-[#1c4966]">Level</Label>
                <Select
                  value={levelValue}
                  onValueChange={(value) => {
                    setLevelValue(value);
                    setErrors((current) => ({ ...current, level: undefined }));
                  }}
                  disabled={levelGroups.length === 0 || isLevelsLoading}
                >
                  <SelectTrigger className="border-[#c8d6e2] bg-white">
                    <SelectValue
                      placeholder={
                        levelGroups.length > 0
                          ? isLevelsLoading
                            ? "Loading levels..."
                            : "All levels"
                          : "Select subject first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 overflow-y-auto">
                    {showAllLevelOption ? (
                      <>
                        <SelectItem value="all">All levels</SelectItem>
                        <SelectSeparator />
                      </>
                    ) : null}

                    {levelGroups.map((group, groupIndex) => (
                      <SelectGroup key={group.levelId}>
                        <SelectLabel>{group.levelTitle}</SelectLabel>
                        {group.items.map((item) => (
                          <SelectItem key={item.levelItemId} value={String(item.levelItemId)}>
                            {item.levelItemTitle}
                          </SelectItem>
                        ))}
                        {groupIndex < levelGroups.length - 1 ? <SelectSeparator /> : null}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
                {errors.level ? <p className="mt-1 text-xs text-error">{errors.level}</p> : null}
              </div>

              <div>
                <Label className="mb-1.5 block text-[#1c4966]">Enter Location</Label>
                <div className="relative">
                  <Input
                    value={isOnlineMode ? "Tutor online" : location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder="Postcode"
                    readOnly={isOnlineMode}
                    className="border-[#c8d6e2] bg-white pr-10"
                  />

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label="Location mode"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuRadioGroup value={locationMode} onValueChange={handleLocationModeChange}>
                        <DropdownMenuRadioItem value="postcode">Enter location</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="online">Tutor online</DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div>
                <Label className="mb-1.5 block text-[#1c4966]">Lesson Starting</Label>
                <Input
                  type="date"
                  value={lessonStarting}
                  onChange={(event) => setLessonStarting(event.target.value)}
                  className="border-[#c8d6e2] bg-white"
                />
              </div>

              <div className="lg:self-end">
                <Button
                  type="submit"
                  className="w-full lg:min-w-32"
                  disabled={isSubmitting || isLevelsLoading}
                >
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Sheet open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
                <SheetTrigger asChild>
                  <Button type="button" variant="outline" className="border-[#c8d6e2] bg-white">
                    <SlidersHorizontal className="h-4 w-4" />
                    Show Filters
                    {activeFilterCount > 0 ? (
                      <span className="rounded-full bg-[#eef4fa] px-2 py-0.5 text-xs font-semibold text-[#1c4966]">
                        {activeFilterCount}
                      </span>
                    ) : null}
                  </Button>
                </SheetTrigger>

                <SheetContent side="left" className="w-full max-w-md overflow-y-auto border-[#d4dce4] bg-white p-0 sm:max-w-md">
                  <div className="space-y-6 p-6">
                    <SheetHeader className="space-y-2 text-left">
                      <SheetTitle className="text-[#1c4966]">Filters</SheetTitle>
                      <SheetDescription>
                        Refine the current tutor results and apply when you are ready.
                      </SheetDescription>
                    </SheetHeader>

                    <div className="space-y-4">
                      <Accordion
                        type="multiple"
                        defaultValue={[]}
                        className="space-y-3"
                      >
                        <AccordionItem value="availability" className="rounded-2xl border border-[#dfe7ef] bg-[#f8fafc] px-4">
                          <AccordionTrigger className="text-[#1c4966] hover:no-underline">
                            {renderFilterTrigger(
                              "Availability",
                              getAvailabilitySummaryLabel(availabilityDays)
                            )}
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <div className="grid grid-cols-7 gap-2">
                                  {TUTOR_SEARCH_AVAILABILITY_DAY_OPTIONS.map((option) => (
                                    <label
                                      key={option.value}
                                      className="flex flex-col items-center gap-2 rounded-xl border border-[#d4dce4] bg-white px-2 py-3"
                                    >
                                      <span className="text-xs font-semibold text-[#1c4966]">
                                        {option.shortLabel}
                                      </span>
                                      <Checkbox
                                        checked={availabilityDays.includes(option.value)}
                                        onCheckedChange={(checked) =>
                                          toggleAvailabilityDay(option.value, checked === true)
                                        }
                                      />
                                    </label>
                                  ))}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6d8798]">
                                  Time
                                </p>
                                <div className="grid gap-2 sm:grid-cols-3">
                                  {TUTOR_SEARCH_AVAILABILITY_TIME_OPTIONS.map((option) => (
                                    <label
                                      key={option.value}
                                      className="flex flex-col items-center gap-2 rounded-xl border border-[#d4dce4] bg-white px-3 py-3 text-center"
                                    >
                                      <Checkbox
                                        checked={availabilityTimes.includes(option.value)}
                                        onCheckedChange={(checked) =>
                                          toggleAvailabilityTime(option.value, checked === true)
                                        }
                                      />
                                      <span className="text-sm font-medium leading-tight text-[#1c4966]">
                                        {option.label}
                                      </span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="price" className="rounded-2xl border border-[#dfe7ef] bg-[#f8fafc] px-4">
                          <AccordionTrigger className="text-[#1c4966] hover:no-underline">
                            {renderFilterTrigger("Price", getPriceSummaryLabel(minPrice, maxPrice))}
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <div className="space-y-3">
                              <p className="text-xs text-muted-foreground">
                                Choose the lesson rate range you want to see.
                              </p>
                              <Slider
                                value={[minPrice, maxPrice]}
                                min={TUTOR_SEARCH_MIN_PRICE}
                                max={TUTOR_SEARCH_MAX_PRICE}
                                step={5}
                                minStepsBetweenThumbs={0}
                                aria-label="Price range"
                                onValueChange={(values) => {
                                  const [nextMinPrice, nextMaxPrice] = values;
                                  if (
                                    typeof nextMinPrice !== "number" ||
                                    typeof nextMaxPrice !== "number"
                                  ) {
                                    return;
                                  }

                                  setMinPrice(nextMinPrice);
                                  setMaxPrice(nextMaxPrice);
                                }}
                              />

                              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                <span>{getPriceLabel(TUTOR_SEARCH_MIN_PRICE)}</span>
                                <span>{getPriceLabel(TUTOR_SEARCH_MAX_PRICE)}</span>
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="rating" className="rounded-2xl border border-[#dfe7ef] bg-[#f8fafc] px-4">
                          <AccordionTrigger className="text-[#1c4966] hover:no-underline">
                            {renderFilterTrigger("Rating", getRatingSummaryLabel(rating))}
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <div className="space-y-3">
                              <p className="text-xs text-muted-foreground">
                                Choose the minimum tutor rating.
                              </p>
                              <input
                                type="range"
                                min={0}
                                max={5}
                                step={1}
                                value={rating}
                                onChange={(event) => setRating(Number(event.target.value))}
                                className="h-2 w-full cursor-pointer accent-[#1c4966]"
                              />
                              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                <span>All tutors</span>
                                <span>5 Stars</span>
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="gender" className="rounded-2xl border border-[#dfe7ef] bg-[#f8fafc] px-4">
                          <AccordionTrigger className="text-[#1c4966] hover:no-underline">
                            {renderFilterTrigger("Gender", getGenderSummaryLabel(gender))}
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <RadioGroup
                              value={gender}
                              onValueChange={(value) => {
                                if (value === "both" || value === "female" || value === "male") {
                                  setGender(value);
                                }
                              }}
                              className="flex flex-wrap gap-x-6 gap-y-3"
                            >
                              <label className="flex items-center gap-2 text-sm font-medium text-[#1c4966]">
                                <RadioGroupItem value="both" />
                                <span>Both</span>
                              </label>
                              <label className="flex items-center gap-2 text-sm font-medium text-[#1c4966]">
                                <RadioGroupItem value="female" />
                                <span>Female</span>
                              </label>
                              <label className="flex items-center gap-2 text-sm font-medium text-[#1c4966]">
                                <RadioGroupItem value="male" />
                                <span>Male</span>
                              </label>
                            </RadioGroup>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="experience" className="rounded-2xl border border-[#dfe7ef] bg-[#f8fafc] px-4">
                          <AccordionTrigger className="text-[#1c4966] hover:no-underline">
                            {renderFilterTrigger(
                              "Tuition Experience",
                              getExperienceSummaryLabel(experience)
                            )}
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <div className="space-y-3">
                              {EXPERIENCE_OPTIONS.map((option) => (
                                <label
                                  key={option.value}
                                  className="flex items-start gap-3 rounded-xl border border-[#d4dce4] bg-white p-3"
                                >
                                  <Checkbox
                                    checked={experience.includes(option.value)}
                                    onCheckedChange={(checked) =>
                                      toggleExperience(option.value, checked === true)
                                    }
                                    className="mt-0.5"
                                  />
                                  <div>
                                    <p className="text-sm font-medium text-[#1c4966]">{option.label}</p>
                                    <p className="text-xs text-muted-foreground">{option.description}</p>
                                  </div>
                                </label>
                              ))}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="international" className="rounded-2xl border border-[#dfe7ef] bg-[#f8fafc] px-4">
                          <AccordionTrigger className="text-[#1c4966] hover:no-underline">
                            {renderFilterTrigger(
                              "International",
                              getInternationalSummaryLabel(international)
                            )}
                          </AccordionTrigger>
                          <AccordionContent className="pb-4">
                            <RadioGroup
                              value={international}
                              onValueChange={(value) => {
                                if (
                                  value === "all" ||
                                  value === "uk" ||
                                  value === "international"
                                ) {
                                  setInternational(value);
                                }
                              }}
                              className="gap-3"
                            >
                              <label className="flex items-start gap-3 rounded-xl border border-[#d4dce4] bg-white p-3">
                                <RadioGroupItem value="all" className="mt-0.5" />
                                <div>
                                  <p className="text-sm font-medium text-[#1c4966]">All tutors</p>
                                  <p className="text-xs text-muted-foreground">
                                    Do not filter by tutor country.
                                  </p>
                                </div>
                              </label>
                              <label className="flex items-start gap-3 rounded-xl border border-[#d4dce4] bg-white p-3">
                                <RadioGroupItem value="uk" className="mt-0.5" />
                                <div>
                                  <p className="text-sm font-medium text-[#1c4966]">UK based</p>
                                  <p className="text-xs text-muted-foreground">
                                    Tutors with an address in the UK.
                                  </p>
                                </div>
                              </label>
                              <label className="flex items-start gap-3 rounded-xl border border-[#d4dce4] bg-white p-3">
                                <RadioGroupItem value="international" className="mt-0.5" />
                                <div>
                                  <p className="text-sm font-medium text-[#1c4966]">International</p>
                                  <p className="text-xs text-muted-foreground">
                                    Tutors based outside the UK.
                                  </p>
                                </div>
                              </label>
                            </RadioGroup>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>

                      <Button
                        type="button"
                        className="w-full"
                        disabled={isSubmitting || isLevelsLoading}
                        onClick={() => runSearch({}, () => setIsFiltersOpen(false))}
                      >
                        Apply
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>

              <div className="w-full sm:w-auto">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#c8d6e2] bg-white px-4 text-sm font-medium text-[#1c4966] transition-colors hover:bg-[#f8fafc] sm:min-w-[150px]"
                    >
                      <span>{currentSortOption.triggerLabel}</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="end"
                    className="w-[260px] rounded-[24px] border-[#dfe7ef] bg-white p-2 shadow-lg"
                  >
                    {SORT_OPTIONS.map((option) => {
                      const selected = option.value === sort;

                      return (
                        <DropdownMenuItem
                          key={option.value}
                          onSelect={() => changeSort(option.value)}
                          className={cn(
                            "rounded-2xl px-3 py-3 focus:bg-[#eef4fa]",
                            selected ? "bg-[#f1f3f6]" : "bg-transparent"
                          )}
                        >
                          <div className="flex w-full items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f4f7fb] text-[#1c4966]">
                              <option.Icon className="h-4 w-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#1c4966]">
                                {option.title}
                              </p>
                              <p className="text-xs text-muted-foreground">{option.subtitle}</p>
                            </div>

                            {selected ? (
                              <Check className="h-4 w-4 shrink-0 text-[#1c4966]" />
                            ) : null}
                          </div>
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {activeFilterChips.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {activeFilterChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => removeFilterChip(chip.key)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e3e5ea] px-3 py-1.5 text-sm font-medium text-[#344050] transition-colors hover:bg-[#d7dae1]"
                    aria-label={`Remove ${chip.label} filter`}
                  >
                    <span>{chip.label}</span>
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#c8ccd4] text-[#344050]">
                      <X className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
