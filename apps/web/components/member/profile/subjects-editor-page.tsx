"use client";

import { type KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, HelpCircle, Info, Pencil, Trash2 } from "lucide-react";

import { CurrencyInput } from "@/components/member/profile/currency-input";
import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { LevelsMultiSelect } from "@/components/member/profile/levels-multi-select";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  backHref?: string;
  onBackButtonStateChange?: (state: { onClick: () => void; disabled: boolean }) => void;
};

type SubjectGroup = {
  subjectId: number;
  subject: string;
  levels: UserSubject[];
  inPerson: number | null;
  online: number | null;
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

function groupSubjects(subjects: UserSubject[]): SubjectGroup[] {
  const groups = new Map<number, SubjectGroup>();

  for (const subject of subjects) {
    const existing = groups.get(subject.subjectId);
    if (existing) {
      existing.levels.push(subject);
      if (existing.inPerson === null && subject.inPerson !== null) {
        existing.inPerson = subject.inPerson;
      }
      if (existing.online === null && subject.online !== null) {
        existing.online = subject.online;
      }
      continue;
    }

    groups.set(subject.subjectId, {
      subjectId: subject.subjectId,
      subject: subject.subject,
      levels: [subject],
      inPerson: subject.inPerson,
      online: subject.online
    });
  }

  return Array.from(groups.values());
}

export function SubjectsEditorPage({
  userId,
  subjectOptions,
  initialSubjects,
  backHref,
  onBackButtonStateChange
}: SubjectsEditorPageProps) {
  const router = useRouter();
  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const backRoute = backHref ?? profileRoute;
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
  const [deleteTarget, setDeleteTarget] = useState<SubjectGroup | null>(null);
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
  const subjectGroups = useMemo(() => groupSubjects(subjects), [subjects]);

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
    const selectedSubjectLabel = subjectInput.trim();
    const selectedLevelLabels = draftValues.levelIds
      .map((levelId) => subjectLevels.find((level) => level.subLevelId === levelId)?.levelItem)
      .filter((label): label is string => Boolean(label));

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
      } else if (selectedSubjectLabel.length > 0) {
        const levelsText = selectedLevelLabels.length > 0 ? ` (${selectedLevelLabels.join(", ")})` : "";
        setInfoMessage(`${selectedSubjectLabel}${levelsText} added successfully.`);
      }

      resetDraftValues();

      if (shouldNavigateBack) {
        router.push(backRoute);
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

  async function onDeleteSubjectGroup(group: SubjectGroup) {
    clearMessages();
    setDeletingRowKey(`subject-${group.subjectId}`);
    const previousSubjects = subjects;
    setSubjects((current) => current.filter((row) => row.subjectId !== group.subjectId));

    try {
      for (const level of group.levels) {
        const result = await deleteUserSubjectForSession({
          subjectId: level.subjectId,
          subLevelId: level.subLevelId
        });

        if (!result.ok) {
          setSubjects(previousSubjects);
          setFormError(result.message);
          return;
        }
      }

      setSubjects((current) => current.filter((row) => row.subjectId !== group.subjectId));
    } finally {
      setDeletingRowKey(null);
    }
  }

  async function onConfirmDeleteSubjectGroup() {
    if (!deleteTarget) {
      return;
    }

    const target = deleteTarget;
    setDeleteTarget(null);
    await onDeleteSubjectGroup(target);
  }

  function onEditSubjectGroup(group: SubjectGroup) {
    clearMessages();
    setSubjectInput(group.subject);
    setDraftValues({
      subjectId: String(group.subjectId),
      levelIds: group.levels.map((level) => level.subLevelId),
      inPersonRate: group.inPerson === null ? DEFAULT_RATE_VALUE : String(group.inPerson),
      onlineRate: group.online === null ? DEFAULT_RATE_VALUE : String(group.online)
    });
    void loadSubjectLevels(group.subjectId);
  }

  const onBackClick = useCallback(() => {
    if (!isDirty) {
      router.push(backRoute);
      return;
    }

    setShowUnsavedDialog(true);
  }, [backRoute, isDirty, router]);

  async function onSaveFromDialog() {
    setShowUnsavedDialog(false);
    await addSubjectsAndOptionallyNavigate(true);
  }

  function onDiscardFromDialog() {
    resetDraftValues();
    setShowUnsavedDialog(false);
    router.push(backRoute);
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
      <div className="space-y-7">
        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#102F45]">Add a subject</h2>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1.15fr)_minmax(0,0.85fr)_minmax(0,0.85fr)_auto] xl:items-start">
            <div className="relative space-y-2">
              <Label htmlFor="subject-search-input" className="flex items-center gap-1.5 text-sm font-semibold text-[#102F45]">
                Subject
                <Info className="h-4 w-4 text-[#52677A]" aria-hidden="true" />
              </Label>
              <Input
                id="subject-search-input"
                value={subjectInput}
                onChange={(event) => onSubjectInputChange(event.target.value)}
                onFocus={onSubjectInputFocus}
                onBlur={onSubjectInputBlur}
                onKeyDown={onSubjectInputKeyDown}
                placeholder="Start typing and select a subject"
                role="combobox"
                aria-expanded={showSubjectSuggestions}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={
                  activeSuggestionIndex >= 0 ? `${listboxId}-option-${activeSuggestionIndex}` : undefined
                }
                autoComplete="off"
                disabled={isAdding}
                className="h-12 border-[#C8D6E2] text-[#102F45]"
              />

              {showSubjectSuggestions ? (
                <ul
                  id={listboxId}
                  role="listbox"
                  className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-[#C8D6E2] bg-white p-1 shadow-lg"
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
                          "cursor-pointer rounded px-3 py-2 text-sm",
                          isActive ? "bg-[#0F9F8F] text-white" : "text-[#102F45] hover:bg-[#E6F4F1]"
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

              <p className="text-xs text-[#52677A]">
                Can't find your subject? <span className="font-semibold text-[#2F80ED]">Add your own.</span>
              </p>
              {isSubjectSuggestionsOpen && subjectSuggestions.length === 0 ? (
                <p className="text-xs text-muted-foreground">No subjects found.</p>
              ) : null}
              {fieldErrors.subjectId ? <FieldErrorText message={fieldErrors.subjectId} /> : null}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-sm font-semibold text-[#102F45]">
                Levels <span className="font-normal text-[#52677A]">(select one or more)</span>
                <Info className="h-4 w-4 text-[#52677A]" aria-hidden="true" />
              </Label>
              <LevelsMultiSelect
                options={subjectLevels}
                selectedLevelIds={draftValues.levelIds}
                disabled={isAdding || isLevelsLoading}
                loading={isLevelsLoading}
                emptyText={levelsEmptyText}
                onToggleLevel={onToggleLevel}
              />
              <p className="text-xs text-[#52677A]">The available levels depend on the subject.</p>
              {fieldErrors.levelIds ? <FieldErrorText message={fieldErrors.levelIds} /> : null}
            </div>

            <div className="space-y-2">
              <CurrencyInput
                id="in-person-rate"
                label="In-person hourly rate"
                value={draftValues.inPersonRate}
                disabled={isAdding}
                onChange={(value) => onRateChange("inPersonRate", value)}
              />
              {fieldErrors.inPersonRate ? <FieldErrorText message={fieldErrors.inPersonRate} /> : null}
            </div>

            <div className="space-y-2">
              <CurrencyInput
                id="online-rate"
                label="Online hourly rate"
                value={draftValues.onlineRate}
                disabled={isAdding}
                onChange={(value) => onRateChange("onlineRate", value)}
              />
              {fieldErrors.onlineRate ? <FieldErrorText message={fieldErrors.onlineRate} /> : null}
            </div>

            <div className="pt-7">
              <Button
                type="button"
                onClick={onAddClick}
                disabled={isAdding || isLevelsLoading}
                className="h-12 min-w-32"
              >
                {isAdding ? "Adding..." : "Add subject"}
              </Button>
            </div>
          </div>

          {fieldErrors.rates ? <FieldErrorText message={fieldErrors.rates} /> : null}

          <div className="flex items-center gap-3 rounded-lg border border-[#D4E8FB] bg-[#EEF8FF] p-4 text-sm font-medium text-[#2F80ED]">
            <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
            Add at least one level and at least one rate (in-person or online) before adding the subject.
          </div>
        </section>

        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <section className="space-y-5">
          <h2 className="text-xl font-semibold text-[#102F45]">Your added subjects</h2>

          <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-sm">
                <thead className="bg-[#F1F5F9] text-left text-[#102F45]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Subject</th>
                    <th className="px-4 py-3 font-semibold">Levels</th>
                    <th className="px-4 py-3 font-semibold">In-person (per hour)</th>
                    <th className="px-4 py-3 font-semibold">Online (per hour)</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="bg-white">
                  {subjectGroups.length === 0 ? (
                    <tr className="border-t border-[#e5edf5]">
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        No subjects entered.
                      </td>
                    </tr>
                  ) : (
                    subjectGroups.map((group) => {
                      const isDeleting = deletingRowKey === `subject-${group.subjectId}`;

                      return (
                        <tr key={group.subjectId} className="border-t border-[#e5edf5]">
                          <td className="px-4 py-4 font-semibold text-[#102F45]">{group.subject}</td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              {group.levels.map((level) => (
                                <span
                                  key={level.subLevelId}
                                  className="rounded-full bg-[#EEF4FA] px-3 py-1 text-xs font-semibold text-[#31536A]"
                                >
                                  {level.levelItem}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-4 font-semibold text-[#31536A]">
                            {formatPoundRate(group.inPerson).replace(" ", "")}
                            {group.inPerson !== null ? "/hr" : ""}
                          </td>
                          <td className="px-4 py-4 font-semibold text-[#31536A]">
                            {formatPoundRate(group.online).replace(" ", "")}
                            {group.online !== null ? "/hr" : ""}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => onEditSubjectGroup(group)}
                                disabled={isAdding || isDeleting}
                                className="border-[#D4E8FB] bg-[#F5FAFF] text-[#2F80ED]"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isDeleting}
                                onClick={() => setDeleteTarget(group)}
                                className="border-[#FFE1DA] bg-[#FFF7F5] text-[#E5482F]"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                                {isDeleting ? "Deleting..." : "Delete"}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {infoMessage ? (
            <Alert variant="success" className="border-[#BFE8CC] bg-[#EAF8ED] text-[#1F7A3A]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>{infoMessage}</AlertDescription>
            </Alert>
          ) : null}
        </section>

        <footer className="border-t border-[#E3E8EE] pt-6">
          <a
            href="/company/contact-us"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C4966]"
          >
            <HelpCircle className="h-5 w-5 text-[#2F80ED]" aria-hidden="true" />
            Need help? Visit our <span className="text-[#2F80ED]">Help Centre</span>
            <ExternalLink className="h-4 w-4 text-[#2F80ED]" aria-hidden="true" />
          </a>
        </footer>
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

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Delete subject?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {deleteTarget?.subject ? `"${deleteTarget.subject}"` : "this subject"} from your profile?
            </DialogDescription>
          </DialogHeader>

          <p className="text-sm leading-6 text-[#52677A]">
            This will remove the subject, all selected levels, and the hourly rates linked to it.
            Students will no longer see this subject on your tutor profile.
          </p>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deletingRowKey !== null}
              className="border-[#C8D6E2] bg-white text-[#102F45]"
            >
              Keep subject
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                void onConfirmDeleteSubjectGroup();
              }}
              disabled={deletingRowKey !== null}
            >
              {deletingRowKey !== null ? "Deleting..." : "Delete subject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
