"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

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
import { Separator } from "@/components/ui/separator";
import {
  addUserLanguageForSession,
  deleteUserLanguageForSession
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
  }

  async function addLanguageAndOptionallyNavigate(shouldNavigateBack: boolean): Promise<boolean> {
    setIsAdding(true);
    setFormError(null);

    try {
      const result = await addUserLanguageForSession(draftValues);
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
        <p className="text-sm text-muted-foreground">
          List the languages you speak. It helps you stand out from the crowd.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="language-select">Language</Label>
            <Select
              value={draftValues.languageId}
              onValueChange={(value) => updateDraftField("languageId", value)}
            >
              <SelectTrigger id="language-select">
                <SelectValue placeholder="Not Selected" />
              </SelectTrigger>
              <SelectContent className="max-h-[calc(7*2.25rem+0.5rem)]">
                <SelectItem value={NOT_SELECTED_OPTION_VALUE} className="h-9">
                  Not Selected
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
            <Label htmlFor="native-language-select">Native Language</Label>
            <Select
              value={draftValues.native}
              onValueChange={(value) =>
                updateDraftField("native", value === "yes" ? "yes" : "no")
              }
            >
              <SelectTrigger id="native-language-select">
                <SelectValue placeholder="No" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="no">No</SelectItem>
                <SelectItem value="yes">Yes</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="spoken-proficiency-select">Spoken Proficiency</Label>
            <Select
              value={draftValues.spokenProficiencyId}
              onValueChange={(value) => updateDraftField("spokenProficiencyId", value)}
            >
              <SelectTrigger id="spoken-proficiency-select">
                <SelectValue placeholder="Not Selected" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOT_SELECTED_OPTION_VALUE}>Not Selected</SelectItem>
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
            <Label htmlFor="written-proficiency-select">Written Proficiency</Label>
            <Select
              value={draftValues.writtenProficiencyId}
              onValueChange={(value) => updateDraftField("writtenProficiencyId", value)}
            >
              <SelectTrigger id="written-proficiency-select">
                <SelectValue placeholder="Not Selected" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOT_SELECTED_OPTION_VALUE}>Not Selected</SelectItem>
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

        <div className="flex justify-end">
          <Button
            type="button"
            onClick={onAddLanguageClick}
            disabled={isAdding}
            className="min-w-[140px]"
          >
            <Plus className="h-4 w-4" />
            {isAdding ? "Adding..." : "Add Language"}
          </Button>
        </div>

        <Separator />

        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Language</th>
                  <th className="px-4 py-3 font-semibold">Written Proficiency</th>
                  <th className="px-4 py-3 font-semibold">Spoken Proficiency</th>
                  <th className="px-4 py-3 font-semibold">Native</th>
                  <th className="px-4 py-3 font-semibold">Delete</th>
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
                      <td className="px-4 py-3 text-[#1c4966]">{language.language}</td>
                      <td className="px-4 py-3 text-[#1c4966]">{language.writtenProficiency}</td>
                      <td className="px-4 py-3 text-[#1c4966]">{language.spokenProficiency}</td>
                      <td className="px-4 py-3 text-[#1c4966]">{toNativeLabel(language.native)}</td>
                      <td className="px-4 py-3">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => onDeleteLanguageClick(language.languageId)}
                          disabled={deletingLanguageId === language.languageId}
                        >
                          {deletingLanguageId === language.languageId ? "Deleting..." : "Delete"}
                        </Button>
                      </td>
                    </tr>
                  ))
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
