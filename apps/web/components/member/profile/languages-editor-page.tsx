"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Info, Pencil, Plus, Trash2 } from "lucide-react";

import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  addUserLanguageForSession,
  deleteUserLanguageForSession,
  updateUserLanguageForSession
} from "@/lib/member/language-actions";
import type {
  LanguageOption,
  ProficiencyOption,
  UserLanguage
} from "@/lib/member/language-data";
import {
  DEFAULT_LANGUAGE_DRAFT_VALUES,
  NOT_SELECTED_OPTION_VALUE,
  type LanguageDraftFieldErrors,
  type LanguageDraftValues
} from "@/lib/member/language-schema";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type LanguagesEditorPageProps = {
  userId: number;
  languageOptions: LanguageOption[];
  proficiencyOptions: ProficiencyOption[];
  initialLanguages: UserLanguage[];
  onBackButtonStateChange?: (state: { onClick: () => void; disabled: boolean }) => void;
};

function isDefaultDraftValues(values: LanguageDraftValues): boolean {
  return (
    values.languageId === DEFAULT_LANGUAGE_DRAFT_VALUES.languageId &&
    values.spokenProficiencyId === DEFAULT_LANGUAGE_DRAFT_VALUES.spokenProficiencyId &&
    values.writtenProficiencyId === DEFAULT_LANGUAGE_DRAFT_VALUES.writtenProficiencyId &&
    values.native === DEFAULT_LANGUAGE_DRAFT_VALUES.native
  );
}

function toNativeLabel(isNative: boolean): string {
  return isNative ? "Yes" : "No";
}

function getLanguageFlag(language: string): string {
  const normalized = language.trim().toLowerCase();
  const flags: Record<string, string> = {
    arabic: "🇸🇦",
    bengali: "🇧🇩",
    chinese: "🇨🇳",
    dutch: "🇳🇱",
    english: "🇬🇧",
    french: "🇫🇷",
    german: "🇩🇪",
    greek: "🇬🇷",
    hindi: "🇮🇳",
    italian: "🇮🇹",
    japanese: "🇯🇵",
    polish: "🇵🇱",
    portuguese: "🇵🇹",
    punjabi: "🇮🇳",
    russian: "🇷🇺",
    spanish: "🇪🇸",
    urdu: "🇵🇰",
    welsh: "🏴"
  };

  return flags[normalized] ?? "🌐";
}

function FieldLabel({
  children,
  htmlFor
}: {
  children: ReactNode;
  htmlFor: string;
}) {
  return (
    <Label htmlFor={htmlFor} className="flex items-center gap-1.5 text-sm font-semibold text-[#082f49]">
      {children}
      <Info className="h-4 w-4 text-[#1c4966]" aria-hidden="true" />
    </Label>
  );
}

export function LanguagesEditorPage({
  userId,
  languageOptions,
  proficiencyOptions,
  initialLanguages,
  onBackButtonStateChange
}: LanguagesEditorPageProps) {
  const router = useRouter();

  const [draftValues, setDraftValues] = useState<LanguageDraftValues>(
    DEFAULT_LANGUAGE_DRAFT_VALUES
  );
  const [languages, setLanguages] = useState<UserLanguage[]>(initialLanguages);
  const [fieldErrors, setFieldErrors] = useState<LanguageDraftFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [deletingLanguageId, setDeletingLanguageId] = useState<number | null>(null);
  const [editingLanguageId, setEditingLanguageId] = useState<number | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const isDirty = !isDefaultDraftValues(draftValues);

  function updateDraftField<K extends keyof LanguageDraftValues>(
    fieldName: K,
    value: LanguageDraftValues[K]
  ) {
    setDraftValues((previous) => ({
      ...previous,
      [fieldName]: value
    }));
  }

  function resetDraftValues() {
    setDraftValues(DEFAULT_LANGUAGE_DRAFT_VALUES);
    setFieldErrors({});
    setEditingLanguageId(null);
  }

  async function addLanguageAndOptionallyNavigate(shouldNavigateBack: boolean): Promise<boolean> {
    setIsAdding(true);
    setFormError(null);

    try {
      const result =
        editingLanguageId === null
          ? await addUserLanguageForSession(draftValues)
          : await updateUserLanguageForSession(draftValues);
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setFormError(result.message);
        return false;
      }

      setLanguages(result.languages);
      resetDraftValues();
      setFormError(null);

      if (shouldNavigateBack) {
        router.push(profileRoute);
      }

      return true;
    } finally {
      setIsAdding(false);
    }
  }

  async function onAddLanguageClick() {
    await addLanguageAndOptionallyNavigate(false);
  }

  async function onDeleteLanguageClick(languageId: number) {
    setFormError(null);
    setDeletingLanguageId(languageId);

    const previousLanguages = languages;
    setLanguages((current) => current.filter((item) => item.languageId !== languageId));
    if (editingLanguageId === languageId) {
      resetDraftValues();
    }

    try {
      const result = await deleteUserLanguageForSession({ languageId });
      if (!result.ok) {
        setFormError(result.message);
        setLanguages(previousLanguages);
        return;
      }

      setLanguages(result.languages);
    } finally {
      setDeletingLanguageId(null);
    }
  }

  function onEditLanguageClick(language: UserLanguage) {
    setFieldErrors({});
    setFormError(null);
    setEditingLanguageId(language.languageId);
    setDraftValues({
      languageId: String(language.languageId),
      native: language.native ? "yes" : "no",
      spokenProficiencyId: String(language.spokenProficiencyId),
      writtenProficiencyId: String(language.writtenProficiencyId)
    });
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
    await addLanguageAndOptionallyNavigate(true);
  }

  function onDiscardFromDialog() {
    resetDraftValues();
    setShowUnsavedDialog(false);
    router.push(profileRoute);
  }

  useEffect(() => {
    onBackButtonStateChange?.({
      onClick: onBackClick,
      disabled: isAdding
    });
  }, [isAdding, onBackButtonStateChange, onBackClick]);

  return (
    <>
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-2">
          <div className="space-y-2">
            <FieldLabel htmlFor="language-select">Language</FieldLabel>
            <Select
              value={draftValues.languageId}
              onValueChange={(value) => updateDraftField("languageId", value)}
              disabled={editingLanguageId !== null}
            >
              <SelectTrigger
                id="language-select"
                className="h-12 rounded-xl border-[#b7c7d6] bg-white text-[#082f49] focus:ring-[#0F9F8F]"
              >
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent className="max-h-[calc(7*2.25rem+0.5rem)]">
                <SelectItem value={NOT_SELECTED_OPTION_VALUE} className="h-9">
                  Select language
                </SelectItem>
                {languageOptions.map((option) => (
                  <SelectItem
                    key={option.languageId}
                    value={String(option.languageId)}
                    className="h-9"
                  >
                    {option.language}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.languageId ? (
              <FieldErrorText message={fieldErrors.languageId} />
            ) : null}
          </div>

          <div className="space-y-2">
            <FieldLabel htmlFor="native-language-select">Native speaker?</FieldLabel>
            <Select
              value={draftValues.native}
              onValueChange={(value) =>
                updateDraftField("native", value === "yes" ? "yes" : "no")
              }
            >
              <SelectTrigger
                id="native-language-select"
                className="h-12 rounded-xl border-[#b7c7d6] bg-white text-[#082f49] focus:ring-[#0F9F8F]"
              >
                <SelectValue placeholder="Select yes or no" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="no">No</SelectItem>
                <SelectItem value="yes">Yes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <FieldLabel htmlFor="spoken-proficiency-select">Spoken proficiency</FieldLabel>
            <Select
              value={draftValues.spokenProficiencyId}
              onValueChange={(value) => updateDraftField("spokenProficiencyId", value)}
            >
              <SelectTrigger
                id="spoken-proficiency-select"
                className="h-12 rounded-xl border-[#b7c7d6] bg-white text-[#082f49] focus:ring-[#0F9F8F]"
              >
                <SelectValue placeholder="Select spoken level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOT_SELECTED_OPTION_VALUE}>Select spoken level</SelectItem>
                {proficiencyOptions.map((option) => (
                  <SelectItem key={option.proficiencyId} value={String(option.proficiencyId)}>
                    {option.proficiency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.spokenProficiencyId ? (
              <FieldErrorText message={fieldErrors.spokenProficiencyId} />
            ) : null}
          </div>

          <div className="space-y-2">
            <FieldLabel htmlFor="written-proficiency-select">Written proficiency</FieldLabel>
            <Select
              value={draftValues.writtenProficiencyId}
              onValueChange={(value) => updateDraftField("writtenProficiencyId", value)}
            >
              <SelectTrigger
                id="written-proficiency-select"
                className="h-12 rounded-xl border-[#b7c7d6] bg-white text-[#082f49] focus:ring-[#0F9F8F]"
              >
                <SelectValue placeholder="Select written level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOT_SELECTED_OPTION_VALUE}>Select written level</SelectItem>
                {proficiencyOptions.map((option) => (
                  <SelectItem key={option.proficiencyId} value={String(option.proficiencyId)}>
                    {option.proficiency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.writtenProficiencyId ? (
              <FieldErrorText message={fieldErrors.writtenProficiencyId} />
            ) : null}
          </div>
        </div>

        <div className="flex justify-end border-b border-[#dfe7ef] pb-5">
          <Button
            type="button"
            onClick={onAddLanguageClick}
            disabled={isAdding}
            className="h-12 min-w-[160px] rounded-xl bg-[#ff5722] px-6 font-semibold text-white shadow-[0_10px_22px_rgba(255,87,34,0.25)] hover:bg-[#e64a19]"
          >
            <Plus className="h-4 w-4" />
            {isAdding
              ? editingLanguageId === null
                ? "Adding..."
                : "Saving..."
              : editingLanguageId === null
                ? "Add language"
                : "Save language"}
          </Button>
        </div>

        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-[#082f49]">Your languages</h2>

          <div className="overflow-hidden rounded-xl border border-[#c8d6e2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Language</th>
                  <th className="px-4 py-3 font-semibold">Native speaker</th>
                  <th className="px-4 py-3 font-semibold">Spoken proficiency</th>
                  <th className="px-4 py-3 font-semibold">Written proficiency</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="bg-white">
                {languages.length === 0 ? (
                  <tr className="border-t border-[#e5edf5]">
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                      No languages entered.
                    </td>
                  </tr>
                ) : (
                  languages.map((language) => (
                    <tr key={language.languageId} className="border-t border-[#e5edf5]">
                      <td className="px-4 py-3 font-medium text-[#1c4966]">
                        <span className="inline-flex items-center gap-3">
                          <span className="text-lg" aria-hidden="true">
                            {getLanguageFlag(language.language)}
                          </span>
                          {language.language}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#1c4966]">{toNativeLabel(language.native)}</td>
                      <td className="px-4 py-3 text-[#1c4966]">{language.spokenProficiency}</td>
                      <td className="px-4 py-3 text-[#1c4966]">{language.writtenProficiency}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => onEditLanguageClick(language)}
                            disabled={deletingLanguageId === language.languageId}
                            className="h-9 px-2 text-[#0F9F8F] hover:bg-[#e6f4f1] hover:text-[#0b7f73]"
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => onDeleteLanguageClick(language.languageId)}
                            disabled={deletingLanguageId === language.languageId}
                            className="h-9 px-2 text-[#ff5722] hover:bg-[#fff0eb] hover:text-[#d94312]"
                          >
                            <Trash2 className="h-4 w-4" />
                            {deletingLanguageId === language.languageId ? "Deleting..." : "Delete"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#b7e3dc] bg-[#e6f4f1] px-5 py-4 text-[#1c4966]">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
          <p className="text-sm font-medium">
            Tip: The more languages you add, the easier it is for families to find and connect
            with you.
          </p>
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
