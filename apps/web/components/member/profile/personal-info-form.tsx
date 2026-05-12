"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ComponentType,
  type ReactNode
} from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";
import { MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";

import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { CountrySearchSelect } from "@/components/member/profile/country-search-select";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { titleOptions } from "@/lib/constants/signup";
import { savePersonalInfoValues } from "@/lib/member/profile-overview-actions";
import type { ProfileOverviewCountryOption } from "@/lib/member/profile-overview-data";
import {
  personalInfoFormSchema,
  type PersonalInfoFormErrors,
  type PersonalInfoFormField,
  type PersonalInfoFormValues
} from "@/lib/member/profile-overview-schema";
import {
  memberActivityCenterRoute
} from "@/lib/member/profile-routes";

type PersonalInfoFormProps = {
  userId: number;
  initialValues: PersonalInfoFormValues;
  countryOptions: ProfileOverviewCountryOption[];
};

type UpdatePersonalInfoField = <K extends PersonalInfoFormField>(
  fieldName: K,
  value: PersonalInfoFormValues[K]
) => void;

const inputClassName = "h-11 rounded-lg border-[#c8d6e2] bg-white text-[#102F45]";
const selectTriggerClassName = "h-11 rounded-lg border-[#c8d6e2] bg-white text-[#102F45]";
const titleSelectItems = titleOptions.map((option) => (
  <SelectItem key={option.value} value={option.value}>
    {option.label}
  </SelectItem>
));

function haveValuesChanged(
  current: PersonalInfoFormValues,
  initial: PersonalInfoFormValues
): boolean {
  return (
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
    current.countryId !== initial.countryId
  );
}

function mapZodIssuesToFieldErrors(
  issues: { path: ReadonlyArray<PropertyKey>; message: string }[]
): PersonalInfoFormErrors {
  const fieldErrors: PersonalInfoFormErrors = {};

  for (const issue of issues) {
    const fieldName = issue.path[0];
    if (typeof fieldName !== "string" || fieldErrors[fieldName as PersonalInfoFormField]) {
      continue;
    }

    if (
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
      fieldName === "countryId"
    ) {
      fieldErrors[fieldName] = issue.message;
    }
  }

  return fieldErrors;
}

function PersonalInfoSection({
  icon: Icon,
  title,
  children
}: {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden />
        <h2 className="text-base font-semibold text-[#102F45]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

const NameSection = memo(function NameSection({
  values,
  errors,
  onFieldChange
}: {
  values: Pick<PersonalInfoFormValues, "preferredName" | "title" | "firstName" | "lastName">;
  errors: Pick<PersonalInfoFormErrors, "preferredName" | "title" | "firstName" | "lastName">;
  onFieldChange: UpdatePersonalInfoField;
}) {
  return (
    <PersonalInfoSection icon={UserRound} title="1. Name">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="preferred-name">Preferred Name</Label>
          <Input
            id="preferred-name"
            value={values.preferredName}
            onChange={(event) => onFieldChange("preferredName", event.target.value)}
            maxLength={50}
            className={inputClassName}
          />
          {errors.preferredName ? <FieldErrorText message={errors.preferredName} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Select value={values.title} onValueChange={(value) => onFieldChange("title", value)}>
            <SelectTrigger id="title" className={selectTriggerClassName}>
              <SelectValue placeholder="Select title" />
            </SelectTrigger>
            <SelectContent>{titleSelectItems}</SelectContent>
          </Select>
          {errors.title ? <FieldErrorText message={errors.title} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="first-name">First Name</Label>
          <Input
            id="first-name"
            value={values.firstName}
            onChange={(event) => onFieldChange("firstName", event.target.value)}
            maxLength={50}
            className={inputClassName}
          />
          {errors.firstName ? <FieldErrorText message={errors.firstName} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="last-name">Last Name</Label>
          <Input
            id="last-name"
            value={values.lastName}
            onChange={(event) => onFieldChange("lastName", event.target.value)}
            maxLength={50}
            className={inputClassName}
          />
          {errors.lastName ? <FieldErrorText message={errors.lastName} /> : null}
        </div>
      </div>
    </PersonalInfoSection>
  );
});

const ContactDetailsSection = memo(function ContactDetailsSection({
  values,
  errors,
  onFieldChange
}: {
  values: Pick<PersonalInfoFormValues, "phone" | "mobile">;
  errors: Pick<PersonalInfoFormErrors, "phone" | "mobile">;
  onFieldChange: UpdatePersonalInfoField;
}) {
  return (
    <PersonalInfoSection icon={Phone} title="2. Contact Details">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            value={values.phone}
            onChange={(event) => onFieldChange("phone", event.target.value)}
            maxLength={20}
            placeholder="e.g. 01234 567890"
            className={inputClassName}
          />
          {errors.phone ? <FieldErrorText message={errors.phone} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="mobile">Mobile</Label>
          <Input
            id="mobile"
            value={values.mobile}
            onChange={(event) => onFieldChange("mobile", event.target.value)}
            maxLength={20}
            placeholder="e.g. 07123 456789"
            className={inputClassName}
          />
          {errors.mobile ? <FieldErrorText message={errors.mobile} /> : null}
        </div>
      </div>
    </PersonalInfoSection>
  );
});

const LocationSection = memo(function LocationSection({
  values,
  errors,
  countryOptions,
  onFieldChange
}: {
  values: Pick<
    PersonalInfoFormValues,
    "address1" | "address2" | "town" | "county" | "postcode" | "countryId"
  >;
  errors: Pick<
    PersonalInfoFormErrors,
    "address1" | "address2" | "town" | "county" | "postcode" | "countryId"
  >;
  countryOptions: readonly ProfileOverviewCountryOption[];
  onFieldChange: UpdatePersonalInfoField;
}) {
  return (
    <PersonalInfoSection icon={MapPin} title="3. Location">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="address-line-1">Address Line 1</Label>
          <Input
            id="address-line-1"
            value={values.address1}
            onChange={(event) => onFieldChange("address1", event.target.value)}
            maxLength={80}
            className={inputClassName}
          />
          {errors.address1 ? <FieldErrorText message={errors.address1} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="address-line-2">Address Line 2 (Optional)</Label>
          <Input
            id="address-line-2"
            value={values.address2}
            onChange={(event) => onFieldChange("address2", event.target.value)}
            maxLength={80}
            className={inputClassName}
          />
          {errors.address2 ? <FieldErrorText message={errors.address2} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="town">Town</Label>
          <Input
            id="town"
            value={values.town}
            onChange={(event) => onFieldChange("town", event.target.value)}
            maxLength={80}
            className={inputClassName}
          />
          {errors.town ? <FieldErrorText message={errors.town} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="county">County</Label>
          <Input
            id="county"
            value={values.county}
            onChange={(event) => onFieldChange("county", event.target.value)}
            maxLength={80}
            className={inputClassName}
          />
          {errors.county ? <FieldErrorText message={errors.county} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="postcode">Postcode</Label>
          <Input
            id="postcode"
            value={values.postcode}
            onChange={(event) => onFieldChange("postcode", event.target.value)}
            maxLength={11}
            className={inputClassName}
          />
          {errors.postcode ? <FieldErrorText message={errors.postcode} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="countryId">Country</Label>
          <CountrySearchSelect
            id="countryId"
            countries={countryOptions}
            value={values.countryId}
            onValueChange={(value) => onFieldChange("countryId", value)}
          />
          {errors.countryId ? <FieldErrorText message={errors.countryId} /> : null}
        </div>
      </div>
    </PersonalInfoSection>
  );
});

export function PersonalInfoForm({
  userId,
  initialValues,
  countryOptions
}: PersonalInfoFormProps) {
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();
  const [values, setValues] = useState<PersonalInfoFormValues>(initialValues);
  const [initialSnapshot, setInitialSnapshot] = useState<PersonalInfoFormValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<PersonalInfoFormErrors>({});
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  const backRoute = useMemo(() => memberActivityCenterRoute(userId), [userId]);
  const isDirty = useMemo(
    () => haveValuesChanged(values, initialSnapshot),
    [initialSnapshot, values]
  );
  const isDirtyRef = useRef(isDirty);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  const sortedCountryOptions = useMemo(
    () => [...countryOptions].sort((a, b) => a.country.localeCompare(b.country)),
    [countryOptions]
  );

  const updateField = useCallback<UpdatePersonalInfoField>((fieldName, value) => {
    setFieldErrors((previous) => {
      if (!previous[fieldName]) {
        return previous;
      }

      return {
        ...previous,
        [fieldName]: undefined
      };
    });
    setSubmissionError(null);
    setSuccessMessage(null);
    setValues((previous) => ({
      ...previous,
      [fieldName]: value
    }));
  }, []);

  const onBackClick = useCallback(() => {
    if (isDirtyRef.current) {
      setShowUnsavedDialog(true);
      return;
    }

    router.push(backRoute);
  }, [backRoute, router]);

  function saveChanges(redirectAfterSave: boolean) {
    setSubmissionError(null);
    setSuccessMessage(null);

    const parsed = personalInfoFormSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(mapZodIssuesToFieldErrors(parsed.error.issues));
      setSubmissionError("Please correct the highlighted fields.");
      return;
    }

    setFieldErrors({});
    startTransition(() => {
      void (async () => {
        const result = await savePersonalInfoValues(parsed.data);
        if (!result.ok) {
          setFieldErrors(result.fieldErrors ?? {});
          setSubmissionError(result.message);
          return;
        }

        setValues(result.values);
        setInitialSnapshot(result.values);
        setFieldErrors({});
        setSubmissionError(null);
        setSuccessMessage("Personal info saved.");
        setShowUnsavedDialog(false);

        if (redirectAfterSave) {
          router.push(backRoute);
        }
      })();
    });
  }

  return (
    <>
      <main className="flex-1 py-8 md:py-10">
        <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
          <div className="mx-auto w-full max-w-[980px]">
            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={onBackClick}
              disabled={isSaving}
            >
              <FaArrowLeft className="h-4 w-4" />
              Back to Activity Center
            </Button>
          </div>

          <Card className="mx-auto w-full max-w-[980px] rounded-2xl border-[#d4dce4] bg-card shadow-sm">
            <CardContent className="space-y-6 p-6 md:p-8">
              <header className="space-y-2 text-center">
                <h1 className="text-2xl font-semibold text-[#102F45]">Personal Info</h1>
                <p className="text-sm text-[#52677A]">
                  Update your name, contact details and location.
                </p>
                <p className="inline-flex items-center gap-2 text-xs text-[#52677A]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Your full address and contact details are not shown publicly.
                </p>
              </header>

              <Separator />

              {successMessage ? (
                <Alert variant="success" className="border-[#B7E3DC] bg-[#E6F4F1] text-[#0F766E]">
                  <AlertDescription>{successMessage}</AlertDescription>
                </Alert>
              ) : null}

              {submissionError ? (
                <Alert variant="destructive">
                  <AlertDescription>{submissionError}</AlertDescription>
                </Alert>
              ) : null}

              <NameSection
                values={{
                  preferredName: values.preferredName,
                  title: values.title,
                  firstName: values.firstName,
                  lastName: values.lastName
                }}
                errors={{
                  preferredName: fieldErrors.preferredName,
                  title: fieldErrors.title,
                  firstName: fieldErrors.firstName,
                  lastName: fieldErrors.lastName
                }}
                onFieldChange={updateField}
              />

              <Separator />

              <ContactDetailsSection
                values={{
                  phone: values.phone,
                  mobile: values.mobile
                }}
                errors={{
                  phone: fieldErrors.phone,
                  mobile: fieldErrors.mobile
                }}
                onFieldChange={updateField}
              />

              <Separator />

              <LocationSection
                values={{
                  address1: values.address1,
                  address2: values.address2,
                  town: values.town,
                  county: values.county,
                  postcode: values.postcode,
                  countryId: values.countryId
                }}
                errors={{
                  address1: fieldErrors.address1,
                  address2: fieldErrors.address2,
                  town: fieldErrors.town,
                  county: fieldErrors.county,
                  postcode: fieldErrors.postcode,
                  countryId: fieldErrors.countryId
                }}
                countryOptions={sortedCountryOptions}
                onFieldChange={updateField}
              />

              <div className="flex items-center justify-end gap-3 border-t border-[#dfe7ef] pt-5">
                <Button
                  type="button"
                  onClick={() => saveChanges(false)}
                  disabled={isSaving || !isDirty}
                  className="bg-[#ff5722] text-white hover:bg-[#e64a19]"
                >
                  {isSaving ? "Saving..." : "Save Personal Info"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        isSaving={isSaving}
        onCancel={() => setShowUnsavedDialog(false)}
        onDiscard={() => {
          setShowUnsavedDialog(false);
          router.push(backRoute);
        }}
        onSave={() => saveChanges(true)}
      />
    </>
  );
}
