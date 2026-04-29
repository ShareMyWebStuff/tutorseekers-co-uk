"use client";

import { useFormContext } from "react-hook-form";

import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CountryTypes } from "@/lib/constants/countries";
import type { SignupWizardValues } from "@/lib/auth/signup-schema";

export function StepAccountAddress() {
  const {
    register,
    watch,
    setValue,
    formState: { errors }
  } = useFormContext<SignupWizardValues>();

  const isTutor = watch("accountType") === "T";

  return (
    <>
      <CardHeader className="p-0 pb-6">
        <CardTitle className="text-2xl font-semibold text-foreground">Account address</CardTitle>
        <CardDescription className="mt-2 text-sm leading-6">
          Please enter your location so we can connect you with people near you.
        </CardDescription>
      </CardHeader>

      <div className="grid gap-4">
        {isTutor ? (
          <>
            <div className="grid gap-2">
              <Label htmlFor="addressLine1">Address Line 1</Label>
              <Input id="addressLine1" {...register("addressLine1")} />
              {errors.addressLine1 ? <p className="text-sm text-error">{errors.addressLine1.message}</p> : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="addressLine2">Address Line 2 (Optional)</Label>
              <Input id="addressLine2" {...register("addressLine2")} />
              {errors.addressLine2 ? <p className="text-sm text-error">{errors.addressLine2.message}</p> : null}
            </div>
          </>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="town">Town</Label>
          <Input id="town" {...register("town")} />
          {errors.town ? <p className="text-sm text-error">{errors.town.message}</p> : null}
        </div>

        {isTutor ? (
          <div className="grid gap-2">
            <Label htmlFor="county">County</Label>
            <Input id="county" {...register("county")} />
            {errors.county ? <p className="text-sm text-error">{errors.county.message}</p> : null}
          </div>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="postcode">Postcode</Label>
          <Input id="postcode" {...register("postcode")} />
          {errors.postcode ? <p className="text-sm text-error">{errors.postcode.message}</p> : null}
        </div>

        {isTutor ? (
          <div className="grid gap-2">
            <Label htmlFor="country">Country</Label>
            <Select value={watch("country")} onValueChange={(value) => setValue("country", value, { shouldDirty: true })}>
              <SelectTrigger id="country">
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent>
                {CountryTypes.map((country) => (
                  <SelectItem key={country.value} value={country.value}>
                    {country.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.country ? <p className="text-sm text-error">{errors.country.message}</p> : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
