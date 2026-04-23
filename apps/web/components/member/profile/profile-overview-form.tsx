"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  discardProfileOverviewChanges,
  saveProfileOverviewValues
} from "@/lib/member/profile-overview-actions";
import type { ProfileOverviewCountryOption } from "@/lib/member/profile-overview-data";
import {
  PROFILE_TITLE_MAX,
  MOBILE_MAX,
  PHONE_MAX,
  TUTORING_YES_NO_OPTIONS,
  TUTOR_TRAVEL_OPTIONS,
  profileOverviewFormSchema,
  profileOverviewParentStudentFormSchema,
  type ProfileOverviewFormErrors,
  type ProfileOverviewParentStudentFormValues,
  type ProfileOverviewFormValues
} from "@/lib/member/profile-overview-schema";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type ProfileOverviewFormProps = {
  userId: number;
  initialValues: ProfileOverviewFormValues;
  profileTitleError: string | null;
  countryOptions: ProfileOverviewCountryOption[];
  showParentStudentFieldsOnly?: boolean;
  onBackButtonStateChange?: (state: { onClick: () => void; disabled: boolean }) => void;
};

function toValidationErrorsFromResult(errors: ProfileOverviewFormErrors | undefined): ProfileOverviewFormErrors {
  if (!errors) {
    return {};
  }

  return {
    profileTitle: errors.profileTitle,
    preferredName: errors.preferredName,
    title: errors.title,
    firstName: errors.firstName,
    lastName: errors.lastName,
    phone: errors.phone,
    mobile: errors.mobile,
    address1: errors.address1,
    address2: errors.address2,
    town: errors.town,
    county: errors.county,
    postcode: errors.postcode,
    countryId: errors.countryId,
    tutorsHome: errors.tutorsHome,
    tutorTravels: errors.tutorTravels,
    tutorOnline: errors.tutorOnline,
    teacher: errors.teacher,
    student: errors.student,
    degree: errors.degree
  };
}

function toValidationErrorsFromZod(issues: { path: ReadonlyArray<PropertyKey>; message: string }[]): ProfileOverviewFormErrors {
  const fieldErrors: ProfileOverviewFormErrors = {};
  for (const issue of issues) {
    const fieldName = issue.path[0];
    if (typeof fieldName !== "string" || fieldErrors[fieldName as keyof ProfileOverviewFormErrors]) {
      continue;
    }

    if (
      fieldName === "profileTitle" ||
      fieldName === "preferredName" ||
      fieldName === "title" ||
      fieldName === "firstName" ||
      fieldName === "lastName" ||
      fieldName === "phone" ||
      fieldName === "mobile" ||
      fieldName === "address1" ||
      fieldName === "address2" ||
      fieldName === "town" ||
      fieldName === "county" ||
      fieldName === "postcode" ||
      fieldName === "countryId" ||
      fieldName === "tutorsHome" ||
      fieldName === "tutorTravels" ||
      fieldName === "tutorOnline" ||
      fieldName === "teacher" ||
      fieldName === "student" ||
      fieldName === "degree"
    ) {
      fieldErrors[fieldName] = issue.message;
    }
  }

  return fieldErrors;
}

function haveValuesChanged(current: ProfileOverviewFormValues, initial: ProfileOverviewFormValues): boolean {
  return (
    current.profileTitle !== initial.profileTitle ||
    current.preferredName !== initial.preferredName ||
    current.title !== initial.title ||
    current.firstName !== initial.firstName ||
    current.lastName !== initial.lastName ||
    current.phone !== initial.phone ||
    current.mobile !== initial.mobile ||
    current.address1 !== initial.address1 ||
    current.address2 !== initial.address2 ||
    current.town !== initial.town ||
    current.county !== initial.county ||
    current.postcode !== initial.postcode ||
    current.countryId !== initial.countryId ||
    current.tutorsHome !== initial.tutorsHome ||
    current.tutorTravels !== initial.tutorTravels ||
    current.tutorOnline !== initial.tutorOnline ||
    current.teacher !== initial.teacher ||
    current.student !== initial.student ||
    current.degree !== initial.degree
  );
}

function toParentStudentEditableValues(
  values: ProfileOverviewFormValues
): ProfileOverviewParentStudentFormValues {
  return {
    profileTitle: values.profileTitle,
    preferredName: values.preferredName,
    town: values.town,
    postcode: values.postcode,
    countryId: values.countryId
  };
}

function mergeParentStudentEditableValues(
  base: ProfileOverviewFormValues,
  values: ProfileOverviewParentStudentFormValues
): ProfileOverviewFormValues {
  return {
    ...base,
    ...values
  };
}

export function ProfileOverviewForm({
  userId,
  initialValues,
  profileTitleError,
  countryOptions,
  showParentStudentFieldsOnly = false,
  onBackButtonStateChange
}: ProfileOverviewFormProps) {
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();

  const [values, setValues] = useState<ProfileOverviewFormValues>(initialValues);
  const [initialSnapshot, setInitialSnapshot] = useState<ProfileOverviewFormValues>(initialValues);
  const [validationErrors, setValidationErrors] = useState<ProfileOverviewFormErrors>({});
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [hasFailedSaveAttempt, setHasFailedSaveAttempt] = useState(false);

  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const normalizedValues = showParentStudentFieldsOnly
    ? mergeParentStudentEditableValues(initialSnapshot, toParentStudentEditableValues(values))
    : values;
  const isDirty = haveValuesChanged(normalizedValues, initialSnapshot);
  const visibleProfileTitleError = validationErrors.profileTitle ?? profileTitleError;
  const visibleProfileTitleErrorVariant =
    validationErrors.profileTitle || !profileTitleError ? "validation" : "rejection";

  function updateField<K extends keyof ProfileOverviewFormValues>(
    fieldName: K,
    value: ProfileOverviewFormValues[K]
  ) {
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

    const result = (() => {
      if (showParentStudentFieldsOnly) {
        const parentStudentValidation = profileOverviewParentStudentFormSchema.safeParse(
          toParentStudentEditableValues(values)
        );

        if (!parentStudentValidation.success) {
          setValidationErrors(toValidationErrorsFromZod(parentStudentValidation.error.issues));
          setHasFailedSaveAttempt(true);
          return null;
        }

        setValidationErrors({});

        return saveProfileOverviewValues(
          mergeParentStudentEditableValues(initialSnapshot, parentStudentValidation.data)
        );
      }

      const clientValidation = profileOverviewFormSchema.safeParse(values);
      if (!clientValidation.success) {
        setValidationErrors(toValidationErrorsFromZod(clientValidation.error.issues));
        setHasFailedSaveAttempt(true);
        return null;
      }

      setValidationErrors({});

      return saveProfileOverviewValues(clientValidation.data);
    })();

    if (!result) {
      return;
    }

    const saveResult = await result;
    if (!saveResult.ok) {
      setValidationErrors(toValidationErrorsFromResult(saveResult.fieldErrors));
      setSubmissionError(saveResult.message);
      setHasFailedSaveAttempt(true);
      return;
    }

    setValues(saveResult.values);
    setInitialSnapshot(saveResult.values);
    setValidationErrors({});
    setSubmissionError(null);
    setHasFailedSaveAttempt(false);
    setShowUnsavedDialog(false);

    if (redirectAfterSave) {
      router.push(profileRoute);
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
        const discardResult = await discardProfileOverviewChanges();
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="profile-title">Profile Title</Label>
            <Input
              id="profile-title"
              name="tutor-profile-title"
              value={values.profileTitle}
              onChange={(event) => updateField("profileTitle", event.target.value)}
              maxLength={PROFILE_TITLE_MAX}
              placeholder="A short punchy sentence that describes you"
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
            />
            {visibleProfileTitleError ? (
              <FieldErrorText
                message={visibleProfileTitleError}
                variant={visibleProfileTitleErrorVariant}
              />
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="preferred-name">Preferred Name</Label>
            <Input
              id="preferred-name"
              value={values.preferredName}
              onChange={(event) => updateField("preferredName", event.target.value)}
              maxLength={50}
            />
            {validationErrors.preferredName ? (
              <FieldErrorText message={validationErrors.preferredName} />
            ) : null}
          </div>

          {showParentStudentFieldsOnly ? null : (
            <>
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Select value={values.title} onValueChange={(value) => updateField("title", value)}>
                  <SelectTrigger id="title">
                    <SelectValue placeholder="Select title" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Not Selected</SelectItem>
                    <SelectItem value="1">Miss</SelectItem>
                    <SelectItem value="2">Mrs</SelectItem>
                    <SelectItem value="3">Ms</SelectItem>
                    <SelectItem value="4">Mr</SelectItem>
                    <SelectItem value="5">Mx</SelectItem>
                    <SelectItem value="6">Dr</SelectItem>
                    <SelectItem value="7">Prof</SelectItem>
                  </SelectContent>
                </Select>
                {validationErrors.title ? <FieldErrorText message={validationErrors.title} /> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="first-name">First Name</Label>
                <Input
                  id="first-name"
                  value={values.firstName}
                  onChange={(event) => updateField("firstName", event.target.value)}
                  maxLength={50}
                />
                {validationErrors.firstName ? (
                  <FieldErrorText message={validationErrors.firstName} />
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="last-name">Last Name</Label>
                <Input
                  id="last-name"
                  value={values.lastName}
                  onChange={(event) => updateField("lastName", event.target.value)}
                  maxLength={50}
                />
                {validationErrors.lastName ? (
                  <FieldErrorText message={validationErrors.lastName} />
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={values.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  maxLength={PHONE_MAX}
                />
                {validationErrors.phone ? <FieldErrorText message={validationErrors.phone} /> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile</Label>
                <Input
                  id="mobile"
                  value={values.mobile}
                  onChange={(event) => updateField("mobile", event.target.value)}
                  maxLength={MOBILE_MAX}
                />
                {validationErrors.mobile ? <FieldErrorText message={validationErrors.mobile} /> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="address-line-1">Address Line 1</Label>
                <Input
                  id="address-line-1"
                  value={values.address1}
                  onChange={(event) => updateField("address1", event.target.value)}
                  maxLength={80}
                />
                {validationErrors.address1 ? <FieldErrorText message={validationErrors.address1} /> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="address-line-2">Address Line 2 (Optional)</Label>
                <Input
                  id="address-line-2"
                  value={values.address2}
                  onChange={(event) => updateField("address2", event.target.value)}
                  maxLength={80}
                />
                {validationErrors.address2 ? <FieldErrorText message={validationErrors.address2} /> : null}
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="town">Town</Label>
            <Input
              id="town"
              value={values.town}
              onChange={(event) => updateField("town", event.target.value)}
              maxLength={80}
            />
            {validationErrors.town ? <FieldErrorText message={validationErrors.town} /> : null}
          </div>

          {showParentStudentFieldsOnly ? null : (
            <div className="space-y-2">
              <Label htmlFor="county">County</Label>
              <Input
                id="county"
                value={values.county}
                onChange={(event) => updateField("county", event.target.value)}
                maxLength={80}
              />
              {validationErrors.county ? <FieldErrorText message={validationErrors.county} /> : null}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="postcode">Postcode</Label>
            <Input
              id="postcode"
              value={values.postcode}
              onChange={(event) => updateField("postcode", event.target.value)}
              maxLength={11}
            />
            {validationErrors.postcode ? <FieldErrorText message={validationErrors.postcode} /> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="countryId">Country</Label>
            <Select
              value={values.countryId}
              onValueChange={(value) => updateField("countryId", value)}
            >
              <SelectTrigger id="countryId">
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Not Selected</SelectItem>
                {countryOptions.map((country) => (
                  <SelectItem key={country.countryId} value={String(country.countryId)}>
                    {country.country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {validationErrors.countryId ? (
              <FieldErrorText message={validationErrors.countryId} />
            ) : null}
          </div>
        </div>

        {showParentStudentFieldsOnly ? null : (
          <>
            <Separator />

            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Select how or where you tutor. Do you only tutor from home, do you travel or only tutor
                online.
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="tutors-home">Home</Label>
                  <Select
                    value={values.tutorsHome}
                    onValueChange={(value) => updateField("tutorsHome", value)}
                  >
                    <SelectTrigger id="tutors-home">
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTORING_YES_NO_OPTIONS.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.tutorsHome ? (
                    <FieldErrorText message={validationErrors.tutorsHome} />
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tutor-travels">Travel</Label>
                  <Select
                    value={values.tutorTravels}
                    onValueChange={(value) => updateField("tutorTravels", value)}
                  >
                    <SelectTrigger id="tutor-travels">
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTOR_TRAVEL_OPTIONS.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.tutorTravels ? (
                    <FieldErrorText message={validationErrors.tutorTravels} />
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tutor-online">Online</Label>
                  <Select
                    value={values.tutorOnline}
                    onValueChange={(value) => updateField("tutorOnline", value)}
                  >
                    <SelectTrigger id="tutor-online">
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTORING_YES_NO_OPTIONS.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.tutorOnline ? (
                    <FieldErrorText message={validationErrors.tutorOnline} />
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teacher">Teacher</Label>
                  <Select value={values.teacher} onValueChange={(value) => updateField("teacher", value)}>
                    <SelectTrigger id="teacher">
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTORING_YES_NO_OPTIONS.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.teacher ? <FieldErrorText message={validationErrors.teacher} /> : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="student">In Education</Label>
                  <Select value={values.student} onValueChange={(value) => updateField("student", value)}>
                    <SelectTrigger id="student">
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTORING_YES_NO_OPTIONS.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.student ? <FieldErrorText message={validationErrors.student} /> : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="degree">Degree</Label>
                  <Select value={values.degree} onValueChange={(value) => updateField("degree", value)}>
                    <SelectTrigger id="degree">
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      {TUTORING_YES_NO_OPTIONS.map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.degree ? <FieldErrorText message={validationErrors.degree} /> : null}
                </div>
              </div>
            </div>
          </>
        )}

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
