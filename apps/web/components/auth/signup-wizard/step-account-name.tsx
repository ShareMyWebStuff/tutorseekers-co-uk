"use client";

import { Controller, useFormContext } from "react-hook-form";

import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { genderOptions, titleOptions } from "@/lib/constants/signup";
import type { SignupWizardValues } from "@/lib/auth/signup-schema";

export function StepAccountName() {
  const {
    control,
    register,
    watch,
    setValue,
    formState: { errors }
  } = useFormContext<SignupWizardValues>();

  const accountType = watch("accountType");
  const isTutor = accountType === "T";
  const description = isTutor
    ? "Tell us a bit about you so we can personalise your account."
    : "Tell us the name you would like to be known as.";

  return (
    <>
      <CardHeader className="p-0 pb-6">
        <CardTitle className="text-2xl font-semibold text-foreground">Account name</CardTitle>
        <CardDescription className="mt-2 text-sm leading-6">{description}</CardDescription>
      </CardHeader>

      <div className="grid gap-4">
        {isTutor ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="title">Title</Label>
              <Select value={watch("title")} onValueChange={(value) => setValue("title", value, { shouldDirty: true })}>
                <SelectTrigger id="title">
                  <SelectValue placeholder="Select title" />
                </SelectTrigger>
                <SelectContent>
                  {titleOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.title ? <p className="text-sm text-error">{errors.title.message}</p> : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="gender">Gender</Label>
              <Select value={watch("gender")} onValueChange={(value) => setValue("gender", value, { shouldDirty: true })}>
                <SelectTrigger id="gender">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  {genderOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.gender ? <p className="text-sm text-error">{errors.gender.message}</p> : null}
            </div>
          </>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="preferred-display-name">Preferred Name</Label>
          <Controller
            name="preferredName"
            control={control}
            render={({ field }) => (
              <Input
                id="preferred-display-name"
                name="profile_alias"
                autoComplete="off"
                autoCapitalize="words"
                inputMode="text"
                value={field.value ?? ""}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
          {errors.preferredName ? <p className="text-sm text-error">{errors.preferredName.message}</p> : null}
        </div>

        {isTutor ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="firstName">Firstname</Label>
              <Input
                id="firstName"
                autoComplete="given-name"
                autoCapitalize="words"
                {...register("firstName")}
              />
              {errors.firstName ? <p className="text-sm text-error">{errors.firstName.message}</p> : null}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                autoComplete="family-name"
                autoCapitalize="words"
                {...register("lastName")}
              />
              {errors.lastName ? <p className="text-sm text-error">{errors.lastName.message}</p> : null}
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
