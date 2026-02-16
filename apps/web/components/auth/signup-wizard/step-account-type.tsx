"use client";

import { useFormContext } from "react-hook-form";

import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { accountTypeOptions } from "@/lib/constants/signup";
import type { SignupWizardValues } from "@/lib/auth/signup-schema";

export function StepAccountType() {
  const {
    setValue,
    watch,
    formState: { errors }
  } = useFormContext<SignupWizardValues>();

  const value = watch("accountType");

  return (
    <>
      <CardHeader className="p-0 pb-6">
        <CardTitle>Account Type</CardTitle>
        <CardDescription>Select the type of account you&apos;re looking for.</CardDescription>
      </CardHeader>

      <RadioGroup
        value={value}
        onValueChange={(next) => setValue("accountType", next as SignupWizardValues["accountType"], { shouldDirty: true })}
        className="space-y-3"
      >
        {accountTypeOptions.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 hover:bg-muted/40"
          >
            <RadioGroupItem value={option.value} className="mt-1" />
            <div>
              <p className="font-medium">{option.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{option.description}</p>
            </div>
          </label>
        ))}
      </RadioGroup>

      {errors.accountType ? (
        <p className="mt-2 text-sm text-error">{errors.accountType.message}</p>
      ) : null}
    </>
  );
}