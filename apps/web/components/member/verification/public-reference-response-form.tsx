"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, LockKeyhole, ShieldCheck } from "lucide-react";

import { submitPublicReferenceResponse } from "@/lib/member/reference-actions";
import type {
  PublicReferenceResponseResult,
  ReferenceResponseFieldErrors
} from "@/lib/member/reference-models";
import {
  referenceHowLongOptions,
  referenceLessonRecommendationOptions,
  referenceOverallRecommendationOptions,
  referenceReliabilityOptions,
  referenceRelationshipOptions,
  referenceResponseTitleOptions,
  referenceSafeguardingConfidenceOptions,
  referenceTeachingObservationOptions,
  referenceTimekeepingOptions,
  referenceTrustworthinessOptions
} from "@/lib/member/reference-schema";
import { FieldErrorText } from "@/components/member/profile/field-error-text";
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
import { Textarea } from "@/components/ui/textarea";

type PublicReferenceResponseFormProps = {
  referenceId: number;
  token: string;
  tutorDisplayName: string;
};

type ReferenceResponseFormState = {
  title: string;
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  town: string;
  county: string;
  postcode: string;
  phone: string;
  relationship: string;
  howLong: string;
  trustworthy: string;
  reliable: string;
  timekeeping: string;
  taughtBefore: string;
  lessons: string;
  favourable: string;
  safeguarding: string;
  comment: string;
};

type SelectOption = {
  value: string;
  label: string;
};

const relationshipOptions: SelectOption[] = referenceRelationshipOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const titleOptions: SelectOption[] = referenceResponseTitleOptions.map((option) => ({
  value: option,
  label: option
}));
const howLongOptions: SelectOption[] = referenceHowLongOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const taughtBeforeOptions: SelectOption[] = referenceTeachingObservationOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const trustworthyOptions: SelectOption[] = referenceTrustworthinessOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const reliabilityOptions: SelectOption[] = referenceReliabilityOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const timekeepingOptions: SelectOption[] = referenceTimekeepingOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const overallRecommendationOptions: SelectOption[] = referenceOverallRecommendationOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const lessonRecommendationOptions: SelectOption[] = referenceLessonRecommendationOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const safeguardingOptions: SelectOption[] = referenceSafeguardingConfidenceOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const countryOptions: SelectOption[] = [{ value: "United Kingdom", label: "United Kingdom" }];

function getInitialState(): ReferenceResponseFormState {
  return {
    title: "",
    firstName: "",
    lastName: "",
    address1: "",
    address2: "",
    town: "",
    county: "",
    postcode: "",
    phone: "",
    relationship: "",
    howLong: "",
    trustworthy: "",
    reliable: "",
    timekeeping: "",
    taughtBefore: "",
    lessons: "",
    favourable: "",
    safeguarding: "",
    comment: ""
  };
}

type TextFieldProps = {
  id: keyof ReferenceResponseFormState;
  label: string;
  value: string;
  error?: string;
  required?: boolean;
  className?: string;
  onChange: (value: string) => void;
};

function RequiredLabel({ htmlFor, children, required }: { htmlFor: string; children: string; required?: boolean }) {
  return (
    <Label htmlFor={htmlFor} className="text-xs font-semibold text-[#102F45]">
      {children}
      {required ? <span className="text-[#E33B1F]"> *</span> : null}
    </Label>
  );
}

function TextField({ id, label, value, error, required, className, onChange }: TextFieldProps) {
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <RequiredLabel htmlFor={id} required={required}>
        {label}
      </RequiredLabel>
      <Input
        id={id}
        value={value}
        className="h-10 rounded-lg border-[#B8C9D9] text-[#102F45] shadow-[inset_0_1px_2px_rgba(11,42,58,0.04)] focus-visible:ring-[#1FA7A0]"
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? <FieldErrorText message={error} /> : null}
    </div>
  );
}

type SelectFieldProps = {
  id: keyof ReferenceResponseFormState;
  label: string;
  value: string;
  error?: string;
  placeholder: string;
  options: SelectOption[];
  required?: boolean;
  className?: string;
  showValidIcon?: boolean;
  onChange: (value: string) => void;
};

function SelectField({
  id,
  label,
  value,
  error,
  placeholder,
  options,
  required,
  className,
  showValidIcon,
  onChange
}: SelectFieldProps) {
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <RequiredLabel htmlFor={id} required={required}>
        {label}
      </RequiredLabel>
      <Select value={value} onValueChange={onChange}>
        <div className="relative">
          <SelectTrigger
            id={id}
            className="h-10 rounded-lg border-[#B8C9D9] bg-white pr-12 text-[#102F45] shadow-[inset_0_1px_2px_rgba(11,42,58,0.04)] focus:ring-[#1FA7A0]"
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          {showValidIcon && value ? (
            <CheckCircle2 className="pointer-events-none absolute right-9 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1E9A46]" aria-hidden="true" />
          ) : null}
        </div>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={`${id}-${option.value}`} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? <FieldErrorText message={error} /> : null}
    </div>
  );
}

function SectionHeader({ step, title }: { step: number; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1FA7A0] text-sm font-bold text-white">
        {step}
      </span>
      <h2 className="shrink-0 text-base font-semibold text-[#102F45]">{title}</h2>
      <span className="h-px flex-1 bg-[#C9D7E5]" aria-hidden="true" />
    </div>
  );
}

export function PublicReferenceResponseForm({
  referenceId,
  token,
  tutorDisplayName
}: PublicReferenceResponseFormProps) {
  const [values, setValues] = useState<ReferenceResponseFormState>(getInitialState());
  const [country, setCountry] = useState("United Kingdom");
  const [fieldErrors, setFieldErrors] = useState<ReferenceResponseFieldErrors>({});
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [resultTone, setResultTone] = useState<"success" | "destructive">("success");
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  function setFieldValue(field: keyof ReferenceResponseFormState, value: string) {
    setValues((current) => ({
      ...current,
      [field]: value
    }));
    setFieldErrors((current) => ({
      ...current,
      [field]: undefined
    }));
  }

  function applyResult(result: PublicReferenceResponseResult) {
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setResultMessage(result.message);
      setResultTone("destructive");
      return;
    }

    setResultMessage(result.message);
    setResultTone("success");
    setSubmitted(true);
  }

  function onSubmitClick() {
    startTransition(() => {
      void (async () => {
        const result = await submitPublicReferenceResponse({
          referenceId,
          token,
          ...values
        });
        applyResult(result);
      })();
    });
  }

  if (submitted) {
    return (
      <Alert variant="success">
        <AlertDescription>{resultMessage}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-7 text-[#102F45]">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-normal text-[#102F45]">
          Reference request for <span className="text-[#1FA7A0]">{tutorDisplayName}</span>
        </h1>
        <p className="text-sm leading-6 text-[#123B57]">
          {tutorDisplayName} has listed you as a referee as part of their TutorSeekers profile.
        </p>
        <p className="text-sm leading-6 text-[#123B57]">
          Please complete this short form to tell us how you know {tutorDisplayName} and whether you would recommend them as a tutor.
          <br />
          This should take around 3-5 minutes.
        </p>
      </div>

      <div className="flex items-start gap-4 rounded-lg border border-[#B8D8F0] bg-[#F0F8FF] px-5 py-4 text-sm leading-6 text-[#123B57]">
        <ShieldCheck className="mt-1 h-7 w-7 shrink-0 text-[#1FA7A0]" aria-hidden="true" />
        <p>
          Your response will be reviewed by TutorSeekers. Your contact details are used only to verify the reference if needed and will not be shown publicly.
        </p>
      </div>

      <p className="text-sm text-[#31536A]">All fields marked with * are required unless marked optional.</p>

      <section className="space-y-4">
        <SectionHeader step={1} title="About you" />
        <div className="grid gap-4 md:grid-cols-4">
          <SelectField
            id="title"
            label="Title"
            value={values.title}
            error={fieldErrors.title}
            required
            placeholder="Select a title"
            options={titleOptions}
            onChange={(value) => setFieldValue("title", value)}
          />
          <TextField
            id="firstName"
            label="First name"
            value={values.firstName}
            error={fieldErrors.firstName}
            required
            onChange={(value) => setFieldValue("firstName", value)}
          />
          <TextField
            id="lastName"
            label="Last name"
            value={values.lastName}
            error={fieldErrors.lastName}
            required
            onChange={(value) => setFieldValue("lastName", value)}
          />
          <TextField
            id="phone"
            label="Phone number"
            value={values.phone}
            error={fieldErrors.phone}
            required
            onChange={(value) => setFieldValue("phone", value)}
          />
          <TextField
            id="address1"
            label="Address line 1"
            value={values.address1}
            error={fieldErrors.address1}
            required
            className="md:col-span-2"
            onChange={(value) => setFieldValue("address1", value)}
          />
          <TextField
            id="address2"
            label="Address line 2"
            value={values.address2}
            error={fieldErrors.address2}
            className="md:col-span-2"
            onChange={(value) => setFieldValue("address2", value)}
          />
          <TextField
            id="town"
            label="Town or city"
            value={values.town}
            error={fieldErrors.town}
            required
            className="md:col-span-2"
            onChange={(value) => setFieldValue("town", value)}
          />
          <TextField
            id="county"
            label="County"
            value={values.county}
            error={fieldErrors.county}
            className="md:col-span-2"
            onChange={(value) => setFieldValue("county", value)}
          />
          <TextField
            id="postcode"
            label="Postcode"
            value={values.postcode}
            error={fieldErrors.postcode}
            required
            className="md:col-span-2"
            onChange={(value) => setFieldValue("postcode", value)}
          />
          <div className="space-y-2 md:col-span-2">
            <RequiredLabel htmlFor="country" required>
              Country
            </RequiredLabel>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger
                id="country"
                className="h-10 rounded-lg border-[#B8C9D9] bg-white text-[#102F45] shadow-[inset_0_1px_2px_rgba(11,42,58,0.04)] focus:ring-[#1FA7A0]"
              >
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent>
                {countryOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader step={2} title="Your relationship to the tutor" />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField
            id="relationship"
            label="Relationship to the tutor"
            value={values.relationship}
            error={fieldErrors.relationship}
            required
            placeholder="Select relationship"
            options={relationshipOptions}
            onChange={(value) => setFieldValue("relationship", value)}
          />
          <SelectField
            id="howLong"
            label="How long have you known the tutor?"
            value={values.howLong}
            error={fieldErrors.howLong}
            required
            placeholder="Select duration"
            options={howLongOptions}
            onChange={(value) => setFieldValue("howLong", value)}
          />
          <SelectField
            id="taughtBefore"
            label="Have you seen them teach?"
            value={values.taughtBefore}
            error={fieldErrors.taughtBefore}
            required
            placeholder="Select answer"
            options={taughtBeforeOptions}
            onChange={(value) => setFieldValue("taughtBefore", value)}
          />
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader step={3} title="Your assessment" />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField
            id="trustworthy"
            label="Trustworthiness"
            value={values.trustworthy}
            error={fieldErrors.trustworthy}
            required
            showValidIcon
            placeholder="Select rating"
            options={trustworthyOptions}
            onChange={(value) => setFieldValue("trustworthy", value)}
          />
          <SelectField
            id="reliable"
            label="Reliability"
            value={values.reliable}
            error={fieldErrors.reliable}
            required
            showValidIcon
            placeholder="Select rating"
            options={reliabilityOptions}
            onChange={(value) => setFieldValue("reliable", value)}
          />
          <SelectField
            id="timekeeping"
            label="Timekeeping"
            value={values.timekeeping}
            error={fieldErrors.timekeeping}
            required
            showValidIcon
            placeholder="Select rating"
            options={timekeepingOptions}
            onChange={(value) => setFieldValue("timekeeping", value)}
          />
          <SelectField
            id="favourable"
            label="Overall recommendation"
            value={values.favourable}
            error={fieldErrors.favourable}
            required
            showValidIcon
            placeholder="Select rating"
            options={overallRecommendationOptions}
            onChange={(value) => setFieldValue("favourable", value)}
          />
          <SelectField
            id="lessons"
            label="Would you recommend them for lessons?"
            value={values.lessons}
            error={fieldErrors.lessons}
            required
            showValidIcon
            placeholder="Select answer"
            options={lessonRecommendationOptions}
            onChange={(value) => setFieldValue("lessons", value)}
          />
          <SelectField
            id="safeguarding"
            label="How confident are you that this tutor is suitable to work with children or vulnerable learners?"
            value={values.safeguarding}
            error={fieldErrors.safeguarding}
            required
            showValidIcon
            placeholder="Select answer"
            options={safeguardingOptions}
            onChange={(value) => setFieldValue("safeguarding", value)}
          />
        </div>

        <div className="space-y-2">
          <RequiredLabel htmlFor="comment">Additional comments (optional)</RequiredLabel>
          <Textarea
            id="comment"
            value={values.comment}
            className="min-h-[88px] rounded-lg border-[#B8C9D9] text-[#102F45] shadow-[inset_0_1px_2px_rgba(11,42,58,0.04)] focus-visible:ring-[#1FA7A0]"
            onChange={(event) => setFieldValue("comment", event.target.value)}
          />
          {fieldErrors.comment ? <FieldErrorText message={fieldErrors.comment} /> : null}
          <p className="text-xs leading-5 text-[#31536A]">
            Please include anything else that would help us assess this tutor, such as their character, professionalism, teaching ability, or suitability to work with students.
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-4 rounded-lg border border-[#B8D8F0] bg-[#F0F8FF] p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-3 text-sm leading-6 text-[#123B57]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#B8D8F0] bg-white">
            <LockKeyhole className="h-5 w-5 text-[#1FA7A0]" aria-hidden="true" />
          </span>
          By submitting this form, you confirm that the information provided is accurate to the best of your knowledge.
        </p>
        <Button
          type="button"
          onClick={onSubmitClick}
          disabled={isPending}
          className="h-10 shrink-0 rounded-lg px-6"
        >
          {isPending ? "Submitting..." : "Submit reference securely"}
        </Button>
      </div>

      {resultMessage ? (
        <Alert variant={resultTone === "success" ? "success" : "destructive"}>
          <AlertDescription>{resultMessage}</AlertDescription>
        </Alert>
      ) : null}

    </div>
  );
}
