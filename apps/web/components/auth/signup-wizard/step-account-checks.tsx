"use client";

import { useFormContext } from "react-hook-form";

import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { SignupWizardValues } from "@/lib/auth/signup-schema";

function CheckRow({ id, label, checked, onCheckedChange, error }: {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  error?: string;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex items-start gap-3 rounded-xl border border-[#D9E2EC] bg-white p-3 transition-colors hover:bg-[#E6F6F5]/60">
        <Checkbox id={id} checked={checked} onCheckedChange={(state) => onCheckedChange(Boolean(state))} className="mt-1" />
        <Label htmlFor={id} className="leading-snug">{label}</Label>
      </label>
      {error ? <p className="text-sm text-error">{error}</p> : null}
    </div>
  );
}

export function StepAccountChecks() {
  const {
    watch,
    setValue,
    formState: { errors }
  } = useFormContext<SignupWizardValues>();

  const values = watch();
  const isTutor = values.accountType === "T";

  return (
    <>
      <CardHeader className="p-0 pb-6">
        <CardTitle className="text-2xl font-semibold text-foreground">Account checks</CardTitle>
        <CardDescription className="mt-2 text-sm leading-6">
          For everyone&apos;s safety, please confirm the following before continuing.
        </CardDescription>
      </CardHeader>

      <div className="grid gap-3">
        <CheckRow
          id="safeguardingConfirmed"
          label="I have read and understood the safeguarding policy."
          checked={values.safeguardingConfirmed}
          onCheckedChange={(value) => setValue("safeguardingConfirmed", value, { shouldDirty: true })}
          error={errors.safeguardingConfirmed?.message}
        />
        <CheckRow
          id="over18Confirmed"
          label="I confirm I am 18 years old or over."
          checked={values.over18Confirmed}
          onCheckedChange={(value) => setValue("over18Confirmed", value, { shouldDirty: true })}
          error={errors.over18Confirmed?.message}
        />

        {isTutor ? (
          <CheckRow
            id="rightToWorkConfirmed"
            label="I have the right to work in the UK."
            checked={values.rightToWorkConfirmed}
            onCheckedChange={(value) => setValue("rightToWorkConfirmed", value, { shouldDirty: true })}
            error={errors.rightToWorkConfirmed?.message}
          />
        ) : null}

        <CheckRow
          id="noOtherAccountsConfirmed"
          label="I have no other accounts with TutorSeekers."
          checked={values.noOtherAccountsConfirmed}
          onCheckedChange={(value) => setValue("noOtherAccountsConfirmed", value, { shouldDirty: true })}
          error={errors.noOtherAccountsConfirmed?.message}
        />

        <CheckRow
          id="termsConfirmed"
          label="I agree to TutorSeekers terms and conditions."
          checked={values.termsConfirmed}
          onCheckedChange={(value) => setValue("termsConfirmed", value, { shouldDirty: true })}
          error={errors.termsConfirmed?.message}
        />
      </div>
    </>
  );
}
