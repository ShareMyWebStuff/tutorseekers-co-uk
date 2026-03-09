"use client";

import { useState, useTransition } from "react";

import { submitPublicReferenceResponse } from "@/lib/member/reference-actions";
import type {
  PublicReferenceResponseResult,
  ReferenceResponseFieldErrors
} from "@/lib/member/reference-models";
import {
  referenceHowLongOptions,
  referenceRatingOptions,
  referenceRelationshipOptions,
  referenceTitleOptions,
  referenceYesNoOptions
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
const howLongOptions: SelectOption[] = referenceHowLongOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const ratingOptions: SelectOption[] = referenceRatingOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));
const yesNoOptions: SelectOption[] = referenceYesNoOptions.map((option) => ({
  value: String(option.value),
  label: option.label
}));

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
  onChange: (value: string) => void;
};

function TextField({ id, label, value, error, onChange }: TextFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(event) => onChange(event.target.value)} />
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
  onChange: (value: string) => void;
};

function SelectField({
  id,
  label,
  value,
  error,
  placeholder,
  options,
  onChange
}: SelectFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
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

export function PublicReferenceResponseForm({
  referenceId,
  token,
  tutorDisplayName
}: PublicReferenceResponseFormProps) {
  const [values, setValues] = useState<ReferenceResponseFormState>(getInitialState());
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
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-[#1c4966]">Reference form for {tutorDisplayName}</h2>
        <p className="text-sm text-muted-foreground">
          Please answer the questions below as accurately as you can. Your response will be sent directly to TutorSeekers.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="title"
          label="Title"
          value={values.title}
          error={fieldErrors.title}
          placeholder="Select a title"
          options={referenceTitleOptions.map((option) => ({ value: option, label: option }))}
          onChange={(value) => setFieldValue("title", value)}
        />
        <TextField
          id="phone"
          label="Phone number"
          value={values.phone}
          error={fieldErrors.phone}
          onChange={(value) => setFieldValue("phone", value)}
        />
        <TextField
          id="firstName"
          label="First name"
          value={values.firstName}
          error={fieldErrors.firstName}
          onChange={(value) => setFieldValue("firstName", value)}
        />
        <TextField
          id="lastName"
          label="Last name"
          value={values.lastName}
          error={fieldErrors.lastName}
          onChange={(value) => setFieldValue("lastName", value)}
        />
        <TextField
          id="address1"
          label="Address line 1"
          value={values.address1}
          error={fieldErrors.address1}
          onChange={(value) => setFieldValue("address1", value)}
        />
        <TextField
          id="address2"
          label="Address line 2"
          value={values.address2}
          error={fieldErrors.address2}
          onChange={(value) => setFieldValue("address2", value)}
        />
        <TextField
          id="town"
          label="Town or city"
          value={values.town}
          error={fieldErrors.town}
          onChange={(value) => setFieldValue("town", value)}
        />
        <TextField
          id="county"
          label="County"
          value={values.county}
          error={fieldErrors.county}
          onChange={(value) => setFieldValue("county", value)}
        />
        <TextField
          id="postcode"
          label="Postcode"
          value={values.postcode}
          error={fieldErrors.postcode}
          onChange={(value) => setFieldValue("postcode", value)}
        />
        <SelectField
          id="relationship"
          label="Relationship to the tutor"
          value={values.relationship}
          error={fieldErrors.relationship}
          placeholder="Select relationship"
          options={relationshipOptions}
          onChange={(value) => setFieldValue("relationship", value)}
        />
        <SelectField
          id="howLong"
          label="How long have you known the tutor?"
          value={values.howLong}
          error={fieldErrors.howLong}
          placeholder="Select duration"
          options={howLongOptions}
          onChange={(value) => setFieldValue("howLong", value)}
        />
        <SelectField
          id="trustworthy"
          label="Trustworthiness"
          value={values.trustworthy}
          error={fieldErrors.trustworthy}
          placeholder="Select rating"
          options={ratingOptions}
          onChange={(value) => setFieldValue("trustworthy", value)}
        />
        <SelectField
          id="reliable"
          label="Reliability"
          value={values.reliable}
          error={fieldErrors.reliable}
          placeholder="Select rating"
          options={ratingOptions}
          onChange={(value) => setFieldValue("reliable", value)}
        />
        <SelectField
          id="timekeeping"
          label="Timekeeping"
          value={values.timekeeping}
          error={fieldErrors.timekeeping}
          placeholder="Select rating"
          options={ratingOptions}
          onChange={(value) => setFieldValue("timekeeping", value)}
        />
        <SelectField
          id="taughtBefore"
          label="Have you seen them teach?"
          value={values.taughtBefore}
          error={fieldErrors.taughtBefore}
          placeholder="Select answer"
          options={yesNoOptions}
          onChange={(value) => setFieldValue("taughtBefore", value)}
        />
        <SelectField
          id="lessons"
          label="Would you recommend them for lessons?"
          value={values.lessons}
          error={fieldErrors.lessons}
          placeholder="Select answer"
          options={yesNoOptions}
          onChange={(value) => setFieldValue("lessons", value)}
        />
        <SelectField
          id="favourable"
          label="Overall recommendation"
          value={values.favourable}
          error={fieldErrors.favourable}
          placeholder="Select rating"
          options={ratingOptions}
          onChange={(value) => setFieldValue("favourable", value)}
        />
        <SelectField
          id="safeguarding"
          label="Safeguarding confidence"
          value={values.safeguarding}
          error={fieldErrors.safeguarding}
          placeholder="Select answer"
          options={yesNoOptions}
          onChange={(value) => setFieldValue("safeguarding", value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="comment">Comments</Label>
        <Textarea
          id="comment"
          value={values.comment}
          className="min-h-[180px]"
          onChange={(event) => setFieldValue("comment", event.target.value)}
        />
        {fieldErrors.comment ? <FieldErrorText message={fieldErrors.comment} /> : null}
      </div>

      {resultMessage ? (
        <Alert variant={resultTone === "success" ? "success" : "destructive"}>
          <AlertDescription>{resultMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Button type="button" onClick={onSubmitClick} disabled={isPending}>
        {isPending ? "Submitting..." : "Submit reference"}
      </Button>
    </div>
  );
}
