"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { discardAboutChanges, saveAboutValues } from "@/lib/member/about-actions";
import {
  ABOUT_YOU_MAX,
  EXPERIENCE_MAX,
  METHODS_MAX,
  aboutFormSchema,
  type AboutFormErrors,
  type AboutFormValues
} from "@/lib/member/about-schema";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type AboutEditFormProps = {
  userId: number;
  initialValues: AboutFormValues;
  adminErrors: AboutFormValues;
  showAdminErrors: boolean;
  showTeachingSections?: boolean;
  aboutYouPlaceholder?: string;
  onBackButtonStateChange?: (state: { onClick: () => void; disabled: boolean }) => void;
};

function toValidationErrorsFromResult(errors: AboutFormErrors | undefined): AboutFormErrors {
  if (!errors) {
    return {};
  }

  return {
    aboutYou: errors.aboutYou,
    experience: errors.experience,
    methods: errors.methods
  };
}

function toValidationErrorsFromZod(
  parseResult: ReturnType<typeof aboutFormSchema.safeParse>
): AboutFormErrors {
  if (parseResult.success) {
    return {};
  }

  const validationErrors: AboutFormErrors = {};
  for (const issue of parseResult.error.issues) {
    const fieldName = issue.path[0];
    if (
      (fieldName === "aboutYou" ||
        fieldName === "experience" ||
        fieldName === "methods") &&
      !validationErrors[fieldName]
    ) {
      validationErrors[fieldName] = issue.message;
    }
  }

  return validationErrors;
}

export function AboutEditForm({
  userId,
  initialValues,
  adminErrors,
  showAdminErrors,
  showTeachingSections = true,
  aboutYouPlaceholder,
  onBackButtonStateChange
}: AboutEditFormProps) {
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();

  const [values, setValues] = useState<AboutFormValues>(initialValues);
  const [initialSnapshot, setInitialSnapshot] = useState<AboutFormValues>(initialValues);
  const [validationErrors, setValidationErrors] = useState<AboutFormErrors>({});
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [hasFailedSaveAttempt, setHasFailedSaveAttempt] = useState(false);

  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);

  const normalizedValues = showTeachingSections
    ? values
    : { ...values, experience: "", methods: "" };
  const normalizedInitialSnapshot = showTeachingSections
    ? initialSnapshot
    : { ...initialSnapshot, experience: "", methods: "" };

  const isDirty =
    normalizedValues.aboutYou !== normalizedInitialSnapshot.aboutYou ||
    normalizedValues.experience !== normalizedInitialSnapshot.experience ||
    normalizedValues.methods !== normalizedInitialSnapshot.methods;

  function updateField(fieldName: keyof AboutFormValues, value: string) {
    setValidationErrors((previous) => {
      if (!previous[fieldName]) {
        return previous;
      }

      return {
        ...previous,
        [fieldName]: undefined
      };
    });
    setSubmissionError(null);
    setHasFailedSaveAttempt(false);
    setValues((previous) => ({
      ...previous,
      [fieldName]: value
    }));
  }

  async function persistChanges(redirectAfterSave: boolean) {
    setSubmissionError(null);

    const clientValidation = aboutFormSchema.safeParse(normalizedValues);
    if (!clientValidation.success) {
      setValidationErrors(toValidationErrorsFromZod(clientValidation));
      setHasFailedSaveAttempt(true);
      return;
    }

    setValidationErrors({});

    const result = await saveAboutValues(clientValidation.data);
    if (!result.ok) {
      setValidationErrors(toValidationErrorsFromResult(result.fieldErrors));
      setSubmissionError(result.message);
      setHasFailedSaveAttempt(true);
      return;
    }

    setValues(result.values);
    setInitialSnapshot(result.values);
    setValidationErrors({});
    setSubmissionError(null);
    setHasFailedSaveAttempt(false);
    setShowUnsavedDialog(false);

    if (redirectAfterSave) {
      router.push(profileRoute);
      return;
    }
  }

  function onSaveClick() {
    startTransition(() => {
      void persistChanges(true);
    });
  }

  const onBackClick = useCallback(() => {
    if (!isDirty) {
      router.push(profileRoute);
      return;
    }

    setShowUnsavedDialog(true);
  }, [isDirty, profileRoute, router]);

  function onDiscardChanges() {
    startTransition(() => {
      void (async () => {
        setSubmissionError(null);
        const discardResult = await discardAboutChanges();
        if (!discardResult.ok) {
          setSubmissionError(discardResult.message);
          return;
        }

        setShowUnsavedDialog(false);
        router.push(profileRoute);
      })();
    });
  }

  function onSaveFromDialog() {
    setShowUnsavedDialog(false);
    startTransition(() => {
      void persistChanges(true);
    });
  }

  useEffect(() => {
    onBackButtonStateChange?.({
      onClick: onBackClick,
      disabled: isSaving
    });
  }, [isSaving, onBackButtonStateChange, onBackClick]);

  return (
    <>
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="about-about-you">About You</Label>
          <Textarea
            id="about-about-you"
            value={values.aboutYou}
            onChange={(event) => updateField("aboutYou", event.target.value)}
            maxLength={ABOUT_YOU_MAX}
            className="min-h-[180px]"
            placeholder={aboutYouPlaceholder}
          />
          {validationErrors.aboutYou ? (
            <FieldErrorText message={validationErrors.aboutYou} />
          ) : null}
          {showAdminErrors && adminErrors.aboutYou ? (
            <FieldErrorText message={adminErrors.aboutYou} variant="rejection" />
          ) : null}
        </div>

        {showTeachingSections ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="about-teaching-experience">Teaching Experience</Label>
              <Textarea
                id="about-teaching-experience"
                value={values.experience}
                onChange={(event) => updateField("experience", event.target.value)}
                maxLength={EXPERIENCE_MAX}
                className="min-h-[180px]"
              />
              {validationErrors.experience ? (
                <FieldErrorText message={validationErrors.experience} />
              ) : null}
              {showAdminErrors && adminErrors.experience ? (
                <FieldErrorText message={adminErrors.experience} variant="rejection" />
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="about-teaching-methods">Teaching Methods</Label>
              <Textarea
                id="about-teaching-methods"
                value={values.methods}
                onChange={(event) => updateField("methods", event.target.value)}
                maxLength={METHODS_MAX}
                className="min-h-[180px]"
              />
              {validationErrors.methods ? (
                <FieldErrorText message={validationErrors.methods} />
              ) : null}
              {showAdminErrors && adminErrors.methods ? (
                <FieldErrorText message={adminErrors.methods} variant="rejection" />
              ) : null}
            </div>
          </>
        ) : null}

        {submissionError ? (
          <Alert variant="destructive">
            <AlertDescription>{submissionError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" onClick={onSaveClick} disabled={isSaving || !isDirty}>
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        isSaving={isSaving}
        onCancel={() => setShowUnsavedDialog(false)}
        onDiscard={onDiscardChanges}
        onSave={onSaveFromDialog}
        description={
          hasFailedSaveAttempt
            ? "Choose whether to discard your edits or stay on this page."
            : undefined
        }
        showSaveAction={!hasFailedSaveAttempt}
      />
    </>
  );
}
