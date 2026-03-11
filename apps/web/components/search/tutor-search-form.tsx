"use client";

import Link from "next/link";
import { Search } from "lucide-react";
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
  parseTutorSearchInteger,
  parseTutorSearchRate,
  type TutorSearchCriteria,
  type TutorSearchLevelGroup,
  type TutorSearchSubjectSelection,
  type TutorSearchSubjectSuggestion
} from "@/lib/search/tutor-search-shared";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

type TutorSearchFormProps = {
  variant: "hero" | "filters";
  initialCriteria: TutorSearchCriteria;
  initialSubject: TutorSearchSubjectSelection | null;
  initialLevels: TutorSearchLevelGroup[];
};

type FormErrors = {
  subject?: string;
  level?: string;
  minRate?: string;
  maxRate?: string;
};

function getInitialLevelValue(
  variant: TutorSearchFormProps["variant"],
  initialSubject: TutorSearchSubjectSelection | null,
  initialCriteria: TutorSearchCriteria
): string {
  if (!initialSubject) {
    return "";
  }

  if (initialCriteria.levelId) {
    return String(initialCriteria.levelId);
  }

  return variant === "filters" ? "all" : "";
}

export function TutorSearchForm({
  variant,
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
    getInitialLevelValue(variant, initialSubject, initialCriteria)
  );
  const [isLevelsLoading, setIsLevelsLoading] = useState(false);

  const [mode, setMode] = useState<TutorSearchCriteria["mode"]>(initialCriteria.mode);
  const [location, setLocation] = useState(initialCriteria.location);
  const [minRate, setMinRate] = useState(initialCriteria.minRate?.toString() ?? "");
  const [maxRate, setMaxRate] = useState(initialCriteria.maxRate?.toString() ?? "");
  const [availability, setAvailability] = useState<TutorSearchCriteria["availability"]>(
    initialCriteria.availability
  );
  const [errors, setErrors] = useState<FormErrors>({});

  const showExtendedFilters = variant === "filters";
  const showSuggestionList = isSuggestionsOpen && subjectSuggestions.length > 0;
  const totalLevelItems = useMemo(
    () => levelGroups.reduce((count, group) => count + group.items.length, 0),
    [levelGroups]
  );
  const showAllLevelOption =
    Boolean(selectedSubject) && (variant === "filters" || totalLevelItems > 1);

  function clearSubjectSelection(nextInput: string) {
    setSelectedSubject(null);
    setSubjectInput(nextInput);
    setLevelGroups([]);
    setLevelValue("");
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
    setLevelValue(variant === "filters" ? "all" : "");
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

  function validate() {
    const nextErrors: FormErrors = {};
    const requiresSubject = variant === "hero";
    const trimmedSubjectInput = subjectInput.trim();

    if (trimmedSubjectInput.length > 0 && !selectedSubject) {
      nextErrors.subject = "Select a subject from the list.";
    } else if (requiresSubject && !selectedSubject) {
      nextErrors.subject = "Select a subject.";
    }

    let nextLevelId: number | null = null;
    if (selectedSubject) {
      if (levelValue === "all") {
        nextLevelId = null;
      } else {
        nextLevelId = parseTutorSearchInteger(levelValue);
      }
    }

    if (variant === "hero" && selectedSubject && !levelValue) {
      nextErrors.level = "Select a subject level.";
    }

    if (levelValue && levelValue !== "all" && nextLevelId === null) {
      nextErrors.level = "Select a valid subject level.";
    }

    const nextMinRate = parseTutorSearchRate(minRate);
    const nextMaxRate = parseTutorSearchRate(maxRate);

    if (minRate.trim().length > 0 && nextMinRate === null) {
      nextErrors.minRate = "Enter a valid minimum rate.";
    }

    if (maxRate.trim().length > 0 && nextMaxRate === null) {
      nextErrors.maxRate = "Enter a valid maximum rate.";
    }

    if (
      nextMinRate !== null &&
      nextMaxRate !== null &&
      nextMinRate > nextMaxRate
    ) {
      nextErrors.maxRate = "Maximum rate must be at least the minimum rate.";
    }

    return {
      ok: Object.keys(nextErrors).length === 0,
      nextErrors,
      nextLevelId,
      nextMinRate,
      nextMaxRate
    };
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = validate();
    setErrors(validation.nextErrors);

    if (!validation.ok) {
      return;
    }

    startTransition(() => {
      router.push(
        buildTutorSearchHref({
          subjectSlug: selectedSubject?.slug ?? null,
          levelId: validation.nextLevelId,
          mode,
          location,
          minRate: showExtendedFilters ? validation.nextMinRate : null,
          maxRate: showExtendedFilters ? validation.nextMaxRate : null,
          availability: showExtendedFilters ? availability : "any",
          page: 1
        })
      );
    });
  }

  return (
    <Card
      className={cn(
        "border-[#d4dce4] shadow-sm",
        variant === "hero" ? "rounded-2xl border-white/50 bg-white/95 backdrop-blur" : "bg-white"
      )}
    >
      <CardContent className={cn("space-y-4", variant === "hero" ? "p-4 sm:p-5 lg:p-6" : "p-5")}>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div
            className={cn(
              "grid gap-3",
              variant === "hero"
                ? "md:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1.55fr_auto] lg:items-end"
                : "md:grid-cols-2 xl:grid-cols-4"
            )}
          >
            <div className={cn("relative", variant === "filters" ? "xl:col-span-2" : undefined)}>
              <Label className="mb-1.5 block">Subject</Label>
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
              />

              {showSuggestionList ? (
                <ul
                  id={listboxId}
                  role="listbox"
                  className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-md border bg-white p-1 shadow-lg"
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
                          "cursor-pointer rounded px-2 py-1.5 text-sm",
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
              <Label className="mb-1.5 block">Level</Label>
              <Select
                value={levelValue}
                onValueChange={(value) => {
                  setLevelValue(value);
                  setErrors((current) => ({ ...current, level: undefined }));
                }}
                disabled={!selectedSubject || isLevelsLoading}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      selectedSubject
                        ? isLevelsLoading
                          ? "Loading levels..."
                          : variant === "filters"
                            ? "All levels"
                            : "Select level"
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

            {variant === "hero" ? (
              <div>
                <Label className="mb-1.5 block">Location / format</Label>
                <div className="flex overflow-hidden rounded-md border border-input bg-background shadow-sm">
                  <Select
                    value={mode}
                    onValueChange={(value) => {
                      if (value === "any" || value === "online" || value === "in-person") {
                        setMode(value);
                        if (value === "online") {
                          setLocation("");
                        }
                      }
                    }}
                  >
                    <SelectTrigger className="w-[150px] rounded-none border-0 border-r shadow-none focus:ring-0 focus:ring-offset-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any format</SelectItem>
                      <SelectItem value="online">Online only</SelectItem>
                      <SelectItem value="in-person">In person only</SelectItem>
                    </SelectContent>
                  </Select>

                  <Input
                    value={mode === "online" ? "" : location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder={mode === "online" ? "Online only" : "Town or postcode"}
                    disabled={mode === "online"}
                    className="rounded-none border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <Label className="mb-1.5 block">Lesson format</Label>
                  <Select
                    value={mode}
                    onValueChange={(value) => {
                      if (value === "any" || value === "online" || value === "in-person") {
                        setMode(value);
                        if (value === "online") {
                          setLocation("");
                        }
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any format</SelectItem>
                      <SelectItem value="online">Online only</SelectItem>
                      <SelectItem value="in-person">In person only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="mb-1.5 block">Location</Label>
                  <Input
                    value={mode === "online" ? "" : location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder={mode === "online" ? "Not needed for online search" : "Town or postcode"}
                    disabled={mode === "online"}
                  />
                </div>
              </>
            )}

            {variant === "hero" ? (
              <div className="lg:self-end">
                <Button type="submit" className="w-full lg:min-w-32" disabled={isSubmitting || isLevelsLoading}>
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>
            ) : null}
          </div>

          {showExtendedFilters ? (
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <Label className="mb-1.5 block">Minimum rate</Label>
                <Input
                  value={minRate}
                  onChange={(event) => {
                    setMinRate(event.target.value);
                    setErrors((current) => ({ ...current, minRate: undefined }));
                  }}
                  inputMode="decimal"
                  placeholder="Any"
                />
                {errors.minRate ? <p className="mt-1 text-xs text-error">{errors.minRate}</p> : null}
              </div>

              <div>
                <Label className="mb-1.5 block">Maximum rate</Label>
                <Input
                  value={maxRate}
                  onChange={(event) => {
                    setMaxRate(event.target.value);
                    setErrors((current) => ({ ...current, maxRate: undefined }));
                  }}
                  inputMode="decimal"
                  placeholder="Any"
                />
                {errors.maxRate ? <p className="mt-1 text-xs text-error">{errors.maxRate}</p> : null}
              </div>

              <div>
                <Label className="mb-1.5 block">Availability</Label>
                <Select
                  value={availability}
                  onValueChange={(value) => {
                    if (value === "any" || value === "green" || value === "yellow" || value === "red") {
                      setAvailability(value);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any availability</SelectItem>
                    <SelectItem value="green">Good availability</SelectItem>
                    <SelectItem value="yellow">Limited availability</SelectItem>
                    <SelectItem value="red">No current availability</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}

          {variant === "filters" ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={isSubmitting || isLevelsLoading}>
                <Search className="h-4 w-4" />
                Apply filters
              </Button>

              <Button asChild variant="outline">
                <Link href="/tutor-search">Clear filters</Link>
              </Button>
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
