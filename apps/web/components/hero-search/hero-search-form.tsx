"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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
import { cn } from "@/lib/utils";

type SubjectSuggestion = {
  subjectId: number;
  subject: string;
};

type SubjectLevelItem = {
  levelItemId: number;
  levelItemTitle: string;
  order: number;
};

type SubjectLevel = {
  levelId: number;
  levelTitle: string;
  items: SubjectLevelItem[];
};

const heroSearchSchema = z
  .object({
    subjectId: z.string().trim().min(1, "Select a subject."),
    levelId: z.string().trim().min(1, "Select a subject level."),
    locationMode: z.enum(["postcode", "online"]),
    postcode: z.string().trim().optional()
  })
  .superRefine((value, ctx) => {
    if (value.locationMode !== "postcode") {
      return;
    }

    const postcode = value.postcode?.trim() ?? "";
    if (postcode.length < 3 || postcode.length > 11) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["postcode"],
        message: "Postcode must be between 3 and 11 characters."
      });
    }
  });

type HeroSearchFormValues = z.infer<typeof heroSearchSchema>;

export function HeroSearchForm() {
  const router = useRouter();
  const listboxId = useId();
  const blurTimeoutRef = useRef<number | null>(null);

  const form = useForm<HeroSearchFormValues>({
    resolver: zodResolver(heroSearchSchema),
    defaultValues: {
      subjectId: "",
      levelId: "",
      locationMode: "postcode",
      postcode: ""
    },
    mode: "onSubmit",
    reValidateMode: "onChange"
  });

  const [subjectInput, setSubjectInput] = useState("");
  const [subjectSuggestions, setSubjectSuggestions] = useState<SubjectSuggestion[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectSuggestion | null>(null);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [isSubjectsLoading, setIsSubjectsLoading] = useState(false);
  const [subjectError, setSubjectError] = useState<string | null>(null);

  const [levels, setLevels] = useState<SubjectLevel[]>([]);
  const [isLevelsLoading, setIsLevelsLoading] = useState(false);
  const [levelsError, setLevelsError] = useState<string | null>(null);

  const locationMode = form.watch("locationMode");
  const postcodeValue = form.watch("postcode") ?? "";
  const isOnlineMode = locationMode === "online";

  const showSuggestionList = isSuggestionsOpen && subjectSuggestions.length > 0;

  async function fetchLevels(subjectId: number) {
    setIsLevelsLoading(true);
    setLevelsError(null);

    try {
      const response = await fetch(`/api/subjects/${subjectId}/levels`, { method: "GET" });
      if (!response.ok) {
        throw new Error("Unable to load levels.");
      }

      const payload = (await response.json()) as {
        levels: Array<{
          levelId: number;
          levelTitle: string;
          items: Array<{ levelItemId: number; levelItemTitle: string; order: number }>;
        }>;
      };
      setLevels(
        payload.levels.map((level) => ({
          levelId: level.levelId,
          levelTitle: level.levelTitle,
          items: level.items
            .slice()
            .sort((left, right) => left.order - right.order)
            .map((item) => ({
              levelItemId: item.levelItemId,
              levelItemTitle: item.levelItemTitle,
              order: item.order
            }))
        }))
      );
    } catch (error) {
      console.error(error);
      setLevels([]);
      setLevelsError("Unable to load subject levels right now.");
    } finally {
      setIsLevelsLoading(false);
    }
  }

  function clearSubjectSelection() {
    setSelectedSubject(null);
    form.setValue("subjectId", "", { shouldValidate: false, shouldDirty: true });
    form.setValue("levelId", "", { shouldValidate: false, shouldDirty: true });
    form.clearErrors(["subjectId", "levelId"]);
    setLevels([]);
    setLevelsError(null);
  }

  function selectSubject(subject: SubjectSuggestion) {
    setSelectedSubject(subject);
    setSubjectInput(subject.subject);
    setSubjectSuggestions([]);
    setIsSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    setSubjectError(null);
    form.setValue("subjectId", String(subject.subjectId), {
      shouldValidate: form.formState.isSubmitted,
      shouldDirty: true
    });
    form.setValue("levelId", "", { shouldValidate: false, shouldDirty: true });
    form.clearErrors(["subjectId", "levelId"]);
    setLevels([]);
    void fetchLevels(subject.subjectId);
  }

  useEffect(() => {
    if (selectedSubject && subjectInput.trim() === selectedSubject.subject) {
      return;
    }

    const trimmed = subjectInput.trim();
    if (trimmed.length < 2) {
      setSubjectSuggestions([]);
      setActiveSuggestionIndex(-1);
      setIsSuggestionsOpen(false);
      setIsSubjectsLoading(false);
      setSubjectError(null);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsSubjectsLoading(true);
      setSubjectError(null);

      try {
        const response = await fetch(`/api/subjects/search?q=${encodeURIComponent(trimmed)}`, {
          method: "GET",
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Unable to search subjects.");
        }

        const payload = (await response.json()) as { subjects: SubjectSuggestion[] };
        setSubjectSuggestions(payload.subjects);
        setIsSuggestionsOpen(true);
        setActiveSuggestionIndex(payload.subjects.length > 0 ? 0 : -1);
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          return;
        }
        console.error(error);
        setSubjectSuggestions([]);
        setSubjectError("Unable to fetch subjects right now.");
      } finally {
        setIsSubjectsLoading(false);
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [selectedSubject, subjectInput]);

  useEffect(() => {
    if (!isOnlineMode) {
      return;
    }

    form.setValue("postcode", "", { shouldValidate: false, shouldDirty: true });
    form.clearErrors("postcode");
  }, [form, isOnlineMode]);

  useEffect(
    () => () => {
      if (blurTimeoutRef.current !== null) {
        window.clearTimeout(blurTimeoutRef.current);
      }
    },
    []
  );

  const currentSubjectId = form.watch("subjectId");
  const currentLevelId = form.watch("levelId");

  const isLocationValid = useMemo(() => {
    if (isOnlineMode) {
      return true;
    }

    const trimmed = postcodeValue.trim();
    return trimmed.length >= 3 && trimmed.length <= 11;
  }, [isOnlineMode, postcodeValue]);

  const isSubmitDisabled = useMemo(
    () => !selectedSubject || !currentSubjectId || !currentLevelId || !isLocationValid || isLevelsLoading,
    [currentLevelId, currentSubjectId, isLevelsLoading, isLocationValid, selectedSubject]
  );

  const totalLevelItems = useMemo(
    () => levels.reduce((count, level) => count + level.items.length, 0),
    [levels]
  );
  const showAllLevelOption = totalLevelItems > 1;

  function handleSubjectInputChange(value: string) {
    setSubjectInput(value);
    clearSubjectSelection();
    setIsSuggestionsOpen(value.trim().length >= 2);
  }

  function handleSubjectInputBlur() {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
    }

    blurTimeoutRef.current = window.setTimeout(() => {
      setIsSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }, 120);
  }

  function handleSubjectInputFocus() {
    if (subjectSuggestions.length > 0) {
      setIsSuggestionsOpen(true);
    }
  }

  function handleSubjectInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestionList) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((index) => {
        const next = index + 1;
        return next >= subjectSuggestions.length ? 0 : next;
      });
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex((index) => {
        const next = index - 1;
        return next < 0 ? subjectSuggestions.length - 1 : next;
      });
      return;
    }

    if (event.key === "Enter") {
      if (activeSuggestionIndex < 0) {
        return;
      }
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

  function onSubmit(values: HeroSearchFormValues) {
    const params = new URLSearchParams({
      subjectId: values.subjectId,
      levelId: values.levelId,
      mode: values.locationMode
    });

    if (values.locationMode === "postcode") {
      params.set("postcode", values.postcode?.trim() ?? "");
    }

    router.push(`/search?${params.toString()}`);
  }

  function handleLocationModeChange(value: string) {
    if (value !== "postcode" && value !== "online") {
      return;
    }

    form.setValue("locationMode", value, {
      shouldValidate: form.formState.isSubmitted,
      shouldDirty: true
    });
  }

  return (
    <Card className="rounded-2xl border-white/50 bg-white/95 shadow-xl backdrop-blur">
      <CardContent className="p-4 sm:p-5 lg:p-6">
        <form
          className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-end"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="relative">
            <label className="mb-1.5 block text-sm font-medium text-foreground">Search our subjects</label>
            <Input
              value={subjectInput}
              onChange={(event) => handleSubjectInputChange(event.target.value)}
              onFocus={handleSubjectInputFocus}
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

            <input type="hidden" {...form.register("subjectId")} />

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
                      onMouseDown={(event) => {
                        event.preventDefault();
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
            {subjectError ? <p className="mt-1 text-xs text-error">{subjectError}</p> : null}
            {form.formState.isSubmitted && form.formState.errors.subjectId ? (
              <p className="mt-1 text-xs text-error">{form.formState.errors.subjectId.message}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Select subject level</label>
            <Select
              value={form.watch("levelId")}
              onValueChange={(value) =>
                form.setValue("levelId", value, {
                  shouldValidate: form.formState.isSubmitted,
                  shouldDirty: true
                })
              }
              disabled={!selectedSubject || isLevelsLoading}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    selectedSubject
                      ? isLevelsLoading
                        ? "Loading levels..."
                        : "Select level"
                      : "Select subject first"
                  }
                />
              </SelectTrigger>
              <SelectContent className="max-h-60 overflow-y-auto">
                {showAllLevelOption ? (
                  <>
                    <SelectItem value="all">All</SelectItem>
                    <SelectSeparator />
                  </>
                ) : null}

                {levels.map((level, levelIndex) => (
                  <SelectGroup key={level.levelId}>
                    <SelectLabel>{level.levelTitle}</SelectLabel>
                    {level.items.map((item) => (
                      <SelectItem key={item.levelItemId} value={`item:${item.levelItemId}`}>
                        {item.levelItemTitle}
                      </SelectItem>
                    ))}
                    {levelIndex < levels.length - 1 ? <SelectSeparator /> : null}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            {levelsError ? <p className="mt-1 text-xs text-error">{levelsError}</p> : null}
            {form.formState.isSubmitted && form.formState.errors.levelId ? (
              <p className="mt-1 text-xs text-error">{form.formState.errors.levelId.message}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Enter location</label>
            <div className="relative">
              <Input
                className="pr-10"
                placeholder="Postcode"
                value={isOnlineMode ? "Tutor online" : postcodeValue}
                readOnly={isOnlineMode}
                onChange={(event) =>
                  form.setValue("postcode", event.target.value, {
                    shouldValidate: form.formState.isSubmitted,
                    shouldDirty: true
                  })
                }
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
            {form.formState.isSubmitted && form.formState.errors.postcode ? (
              <p className="mt-1 text-xs text-error">{form.formState.errors.postcode.message}</p>
            ) : null}
          </div>

          <div className="lg:self-end">
            <Button type="submit" className="w-full lg:min-w-32" disabled={isSubmitDisabled}>
              <Search className="mr-2 h-4 w-4" />
              Search
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
