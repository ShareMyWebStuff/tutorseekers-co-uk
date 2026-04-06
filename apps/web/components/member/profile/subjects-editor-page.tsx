"use client";

import { type KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { CurrencyInput } from "@/components/member/profile/currency-input";
import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { LevelsMultiSelect } from "@/components/member/profile/levels-multi-select";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  addUserSubjectsForSession,
  deleteUserSubjectForSession,
  fetchSubjectLevelsForSession
} from "@/lib/member/subject-actions";
import {
  formatPoundRate,
  type SubjectLevelOption,
  type SubjectOption,
  type UserSubject
} from "@/lib/member/subject-shared";
import { memberProfileRoute } from "@/lib/member/profile-routes";
import {
  DEFAULT_RATE_VALUE,
  DEFAULT_SUBJECT_DRAFT_VALUES,
  NOT_SELECTED_SUBJECT_OPTION_VALUE,
  type SubjectDraftFieldErrors,
  type SubjectDraftValues
} from "@/lib/member/subject-schema";
import { cn } from "@/lib/utils";

type SubjectsEditorPageProps = {
  userId: number;
  subjectOptions: SubjectOption[];
  initialSubjects: UserSubject[];
  onBackButtonStateChange?: (state: { onClick: () => void; disabled: boolean }) => void;
};

function isDefaultRate(value: string): boolean {
  return value.trim() === DEFAULT_RATE_VALUE;
}

function isDefaultDraftValues(values: SubjectDraftValues): boolean {
  return (
    values.subjectId === DEFAULT_SUBJECT_DRAFT_VALUES.subjectId &&
    values.levelIds.length === 0 &&
    isDefaultRate(values.inPersonRate) &&
    isDefaultRate(values.onlineRate)
  );
}

export function SubjectsEditorPage({
  userId,
  subjectOptions,
  initialSubjects,
  onBackButtonStateChange
}: SubjectsEditorPageProps) {
  const router = useRouter();
  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const listboxId = useId();

  const levelRequestIdRef = useRef(0);
  const blurTimeoutRef = useRef<number | null>(null);

  const [draftValues, setDraftValues] = useState<SubjectDraftValues>(
    DEFAULT_SUBJECT_DRAFT_VALUES
  );
  const [subjectInput, setSubjectInput] = useState("");
  const [isSubjectSuggestionsOpen, setIsSubjectSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [subjects, setSubjects] = useState<UserSubject[]>(initialSubjects);
  const [subjectLevels, setSubjectLevels] = useState<SubjectLevelOption[]>([]);
  const [fieldErrors, setFieldErrors] = useState<SubjectDraftFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isLevelsLoading, setIsLevelsLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [deletingRowKey, setDeletingRowKey] = useState<string | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  const isDirty = !isDefaultDraftValues(draftValues);
  const subjectSuggestions = useMemo(() => {
    const query = subjectInput.trim().toLowerCase();
    const candidates =
      query.length === 0
        ? subjectOptions
        : subjectOptions.filter((option) => option.subject.toLowerCase().includes(query));

    return candidates.slice(0, 40);
  }, [subjectInput, subjectOptions]);
  const showSubjectSuggestions = isSubjectSuggestionsOpen && subjectSuggestions.length > 0;

  function clearMessages() {
    setFormError(null);
    setInfoMessage(null);
  }

  function clearFieldError(field: keyof SubjectDraftFieldErrors) {
    setFieldErrors((previous) => ({
      ...previous,
      [field]: undefined
    }));
  }

  function resetDraftValues() {
    setDraftValues(DEFAULT_SUBJECT_DRAFT_VALUES);
    setSubjectInput("");
    setIsSubjectSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    setSubjectLevels([]);
    setFieldErrors({});
    levelRequestIdRef.current += 1;
    setIsLevelsLoading(false);
  }

  async function loadSubjectLevels(subjectId: number) {
    const requestId = ++levelRequestIdRef.current;
    setIsLevelsLoading(true);

    try {
      const result = await fetchSubjectLevelsForSession(subjectId);
      if (requestId !== levelRequestIdRef.current) {
        return;
      }

      if (!result.ok) {
        setSubjectLevels([]);
        setFormError(result.message);
        return;
      }

      setSubjectLevels(result.levels);
    } finally {
      if (requestId === levelRequestIdRef.current) {
        setIsLevelsLoading(false);
      }
    }
  }

  function clearSelectedSubject() {
    levelRequestIdRef.current += 1;
    setIsLevelsLoading(false);
    setDraftValues((previous) => ({
      ...previous,
      subjectId: NOT_SELECTED_SUBJECT_OPTION_VALUE,
      levelIds: []
    }));
    setSubjectLevels([]);
  }

  function selectSubject(option: SubjectOption) {
    clearMessages();
    clearFieldError("subjectId");
    clearFieldError("levelIds");
    setSubjectInput(option.subject);
    setIsSubjectSuggestionsOpen(false);
    setActiveSuggestionIndex(-1);
    setDraftValues((previous) => ({
      ...previous,
      subjectId: String(option.subjectId),
      levelIds: []
    }));
    setSubjectLevels([]);
    void loadSubjectLevels(option.subjectId);
  }

  function onSubjectInputChange(value: string) {
    clearMessages();
    clearFieldError("subjectId");
    clearFieldError("levelIds");
    setSubjectInput(value);
    clearSelectedSubject();
    setIsSubjectSuggestionsOpen(true);
    setActiveSuggestionIndex(0);
  }

  function onSubjectInputFocus() {
    setIsSubjectSuggestionsOpen(true);
    setActiveSuggestionIndex(subjectSuggestions.length > 0 ? 0 : -1);
  }

  function onSubjectInputBlur() {
    if (blurTimeoutRef.current !== null) {
      window.clearTimeout(blurTimeoutRef.current);
    }

    blurTimeoutRef.current = window.setTimeout(() => {
      setIsSubjectSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }, 120);
  }

  function onSubjectInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!showSubjectSuggestions) {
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
      const selected = subjectSuggestions[activeSuggestionIndex];
      if (selected) {
        selectSubject(selected);
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setIsSubjectSuggestionsOpen(false);
      setActiveSuggestionIndex(-1);
    }
  }

  function onToggleLevel(levelId: number, checked: boolean) {
    clearFieldError("levelIds");
    clearMessages();

    setDraftValues((previous) => {
      if (checked) {
        if (previous.levelIds.includes(levelId)) {
          return previous;
        }

        return {
          ...previous,
          levelIds: [...previous.levelIds, levelId]
        };
      }

      return {
        ...previous,
        levelIds: previous.levelIds.filter((id) => id !== levelId)
      };
    });
  }

  function onRateChange(field: "inPersonRate" | "onlineRate", value: string) {
    clearMessages();
    clearFieldError(field);
    clearFieldError("rates");

    setDraftValues((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  async function addSubjectsAndOptionallyNavigate(
    shouldNavigateBack: boolean
  ): Promise<boolean> {
    clearMessages();
    setIsAdding(true);

    try {
      const result = await addUserSubjectsForSession(draftValues);
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setFormError(result.message);
        return false;
      }

      setSubjects(result.subjects);
      setFieldErrors({});

      if (result.message) {
        if (result.skippedLevelIds.length > 0) {
          const skippedLabels = result.skippedLevelIds
            .map((levelId) =>
              subjectLevels.find((level) => level.subLevelId === levelId)?.levelItem
            )
            .filter((label): label is string => Boolean(label));

          if (skippedLabels.length > 0) {
            setInfoMessage(`${result.message} Skipped: ${skippedLabels.join(", ")}.`);
          } else {
            setInfoMessage(result.message);
          }
        } else {
          setInfoMessage(result.message);
        }
      }

      resetDraftValues();

      if (shouldNavigateBack) {
        router.push(profileRoute);
      }

      return true;
    } finally {
      setIsAdding(false);
    }
  }

  async function onAddClick() {
    await addSubjectsAndOptionallyNavigate(false);
  }

  async function onDeleteClick(subjectId: number, subLevelId: number) {
    clearMessages();
    const rowKey = `${subjectId}-${subLevelId}`;
    setDeletingRowKey(rowKey);

    const previousSubjects = subjects;
    setSubjects((current) =>
      current.filter((row) => !(row.subjectId === subjectId && row.subLevelId === subLevelId))
    );

    try {
      const result = await deleteUserSubjectForSession({ subjectId, subLevelId });
      if (!result.ok) {
        setSubjects(previousSubjects);
        setFormError(result.message);
        return;
      }

      setSubjects(result.subjects);
    } finally {
      setDeletingRowKey(null);
    }
  }

  const onBackClick = useCallback(() => {
    if (!isDirty) {
      router.push(profileRoute);
      return;
    }

    setShowUnsavedDialog(true);
  }, [isDirty, profileRoute, router]);

  async function onSaveFromDialog() {
    setShowUnsavedDialog(false);
    await addSubjectsAndOptionallyNavigate(true);
  }

  function onDiscardFromDialog() {
    resetDraftValues();
    setShowUnsavedDialog(false);
    router.push(profileRoute);
  }

  useEffect(
    () => () => {
      if (blurTimeoutRef.current !== null) {
        window.clearTimeout(blurTimeoutRef.current);
      }
    },
    []
  );

  useEffect(() => {
    onBackButtonStateChange?.({
      onClick: onBackClick,
      disabled: isAdding
    });
  }, [isAdding, onBackButtonStateChange, onBackClick]);

  const levelsEmptyText =
    draftValues.subjectId === NOT_SELECTED_SUBJECT_OPTION_VALUE
      ? "Select a subject first."
      : "No levels found for this subject.";

  return (
    <>
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">
          Select the subjects you want to tutor in. Enter the rate you charge for in-person
          and / or online.
        </p>

        <div className="relative space-y-2">
          <Label htmlFor="subject-search-input">Subject</Label>
          <Input
            id="subject-search-input"
            value={subjectInput}
            onChange={(event) => onSubjectInputChange(event.target.value)}
            onFocus={onSubjectInputFocus}
            onBlur={onSubjectInputBlur}
            onKeyDown={onSubjectInputKeyDown}
            placeholder="Start typing a subject"
            role="combobox"
            aria-expanded={showSubjectSuggestions}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={
              activeSuggestionIndex >= 0 ? `${listboxId}-option-${activeSuggestionIndex}` : undefined
            }
            autoComplete="off"
            disabled={isAdding}
          />

          {showSubjectSuggestions ? (
            <ul
              id={listboxId}
              role="listbox"
              className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-md border bg-white p-1 shadow-lg"
            >
              {subjectSuggestions.map((option, index) => {
                const isActive = index === activeSuggestionIndex;

                return (
                  <li
                    id={`${listboxId}-option-${index}`}
                    key={option.subjectId}
                    role="option"
                    aria-selected={isActive}
                    className={cn(
                      "cursor-pointer rounded px-2 py-1.5 text-sm",
                      isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                    )}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      selectSubject(option);
                    }}
                  >
                    {option.subject}
                  </li>
                );
              })}
            </ul>
          ) : null}

          {isSubjectSuggestionsOpen && subjectSuggestions.length === 0 ? (
            <p className="text-xs text-muted-foreground">No subjects found.</p>
          ) : null}
          {fieldErrors.subjectId ? <FieldErrorText message={fieldErrors.subjectId} /> : null}
          {fieldErrors.levelIds ? <FieldErrorText message={fieldErrors.levelIds} /> : null}
        </div>

        <p className="text-sm text-muted-foreground">
          Select the levels with the rates you charge and create a list of the subjects you want
          to tutor in.
        </p>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <div className="space-y-2">
            <Label>Levels</Label>
            <LevelsMultiSelect
              options={subjectLevels}
              selectedLevelIds={draftValues.levelIds}
              disabled={isAdding || isLevelsLoading}
              loading={isLevelsLoading}
              emptyText={levelsEmptyText}
              onToggleLevel={onToggleLevel}
            />
          </div>

          <div className="space-y-2">
            <CurrencyInput
              id="in-person-rate"
              label="In Person"
              value={draftValues.inPersonRate}
              disabled={isAdding}
              onChange={(value) => onRateChange("inPersonRate", value)}
            />
            {fieldErrors.inPersonRate ? <FieldErrorText message={fieldErrors.inPersonRate} /> : null}
          </div>

          <div className="space-y-2">
            <CurrencyInput
              id="online-rate"
              label="Online"
              value={draftValues.onlineRate}
              disabled={isAdding}
              onChange={(value) => onRateChange("onlineRate", value)}
            />
            {fieldErrors.onlineRate ? <FieldErrorText message={fieldErrors.onlineRate} /> : null}
          </div>

          <div className="pb-0.5 lg:self-end">
            <Button type="button" onClick={onAddClick} disabled={isAdding || isLevelsLoading}>
              {isAdding ? "Adding..." : "Add"}
            </Button>
          </div>
        </div>

        {fieldErrors.rates ? <FieldErrorText message={fieldErrors.rates} /> : null}

        <Separator />

        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        {infoMessage ? (
          <Alert variant="success">
            <AlertDescription>{infoMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-sm">
              <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-4 py-3 font-semibold">Level</th>
                  <th className="px-4 py-3 font-semibold">In-Person</th>
                  <th className="px-4 py-3 font-semibold">Online</th>
                  <th className="px-4 py-3 font-semibold">Delete</th>
                </tr>
              </thead>

              <tbody className="bg-white">
                {subjects.length === 0 ? (
                  <tr className="border-t border-[#e5edf5]">
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                      No subjects entered.
                    </td>
                  </tr>
                ) : (
                  subjects.map((subject) => {
                    const rowKey = `${subject.subjectId}-${subject.subLevelId}`;
                    const isDeleting = deletingRowKey === rowKey;

                    return (
                      <tr key={rowKey} className="border-t border-[#e5edf5]">
                        <td className="px-4 py-3 text-[#1c4966]">{subject.subject}</td>
                        <td className="px-4 py-3 text-[#1c4966]">{subject.levelItem}</td>
                        <td className="px-4 py-3 text-[#1c4966]">{formatPoundRate(subject.inPerson)}</td>
                        <td className="px-4 py-3 text-[#1c4966]">{formatPoundRate(subject.online)}</td>
                        <td className="px-4 py-3">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isDeleting}
                            onClick={() => onDeleteClick(subject.subjectId, subject.subLevelId)}
                          >
                            {isDeleting ? "Deleting..." : "Delete"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        isSaving={isAdding}
        onCancel={() => setShowUnsavedDialog(false)}
        onDiscard={onDiscardFromDialog}
        onSave={() => {
          void onSaveFromDialog();
        }}
      />
    </>
  );
}
