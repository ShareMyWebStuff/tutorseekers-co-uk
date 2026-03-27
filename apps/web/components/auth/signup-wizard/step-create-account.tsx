"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useFormContext } from "react-hook-form";

import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { SignupWizardValues } from "@/lib/auth/signup-schema";

type StepCreateAccountProps = {
  onGoogleSignup: () => void;
  isGooglePending: boolean;
  isCreatePending: boolean;
};

export function StepCreateAccount({ onGoogleSignup, isGooglePending, isCreatePending }: StepCreateAccountProps) {
  const {
    register,
    formState: { errors }
  } = useFormContext<SignupWizardValues>();

  const [showPassword, setShowPassword] = useState(false);
  const [showRepeatPassword, setShowRepeatPassword] = useState(false);

  return (
    <>
      <CardHeader className="p-0 pb-6">
        <CardTitle>Thank you for entering your account information</CardTitle>
        <CardDescription>Please choose how you want to sign up.</CardDescription>
      </CardHeader>

      <div className="grid gap-4">
        <Button type="button" onClick={onGoogleSignup} disabled={isGooglePending || isCreatePending}>
          {isGooglePending ? "Redirecting..." : "Signup with Google"}
        </Button>

        <div className="flex w-full items-center gap-3">
          <Separator className="flex-1" />
          <span className="shrink-0 text-xs text-muted-foreground">OR</span>
          <Separator className="flex-1" />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...register("email")} />
          {errors.email ? <p className="text-sm text-error">{errors.email.message}</p> : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? <p className="text-sm text-error">{errors.password.message}</p> : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="repeatPassword">Repeat password</Label>
          <div className="relative">
            <Input
              id="repeatPassword"
              type={showRepeatPassword ? "text" : "password"}
              autoComplete="new-password"
              {...register("repeatPassword")}
            />
            <button
              type="button"
              onClick={() => setShowRepeatPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              aria-label="Toggle repeat password visibility"
            >
              {showRepeatPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.repeatPassword ? <p className="text-sm text-error">{errors.repeatPassword.message}</p> : null}
        </div>

        <p className="text-xs text-muted-foreground">
          By creating an account, you agree to our{" "}
          <Link href="/company/legal/terms" className="text-primary hover:underline">Terms of Service</Link>,{" "}
          <Link href="/company/legal/privacy" className="text-primary hover:underline">Privacy policy</Link>, and{" "}
          <Link href="/company/legal/cookie" className="text-primary hover:underline">Cookie Use</Link>.
        </p>
      </div>
    </>
  );
}
