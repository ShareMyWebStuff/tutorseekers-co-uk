"use client";

import Link from "next/link";
import { useFormContext } from "react-hook-form";

import { GoogleLogo } from "@/components/auth/google-logo";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { SignupWizardValues } from "@/lib/auth/signup-schema";
import { marketingSecondaryCtaClass } from "@/lib/marketing/cta-styles";

type StepCreateAccountProps = {
  onGoogleSignup: () => void;
  isGooglePending: boolean;
  isCreatePending: boolean;
  googleSignupEmail?: string | null;
  requiresGoogleCompletion?: boolean;
};

export function StepCreateAccount({
  onGoogleSignup,
  isGooglePending,
  isCreatePending,
  googleSignupEmail = null,
  requiresGoogleCompletion = false
}: StepCreateAccountProps) {
  const {
    register,
    formState: { errors }
  } = useFormContext<SignupWizardValues>();

  return (
    <>
      <CardHeader className="p-0 pb-6">
        <CardTitle className="text-2xl font-semibold text-foreground">
          Thank you for entering your account information
        </CardTitle>
        <CardDescription className="mt-2 text-sm leading-6">
          {requiresGoogleCompletion
            ? "Finish creating your account with the verified Google account you used to start registration."
            : "Please choose how you want to sign up."}
        </CardDescription>
      </CardHeader>

      <div className="grid gap-4">
        <Button
          type="button"
          variant="outline"
          className={`w-full ${marketingSecondaryCtaClass}`}
          onClick={onGoogleSignup}
          disabled={isGooglePending || isCreatePending}
        >
          <GoogleLogo />
          <span>
            {isGooglePending
              ? requiresGoogleCompletion
                ? "Finishing with Google..."
                : "Redirecting to Google..."
              : requiresGoogleCompletion
                ? "Finish with Google"
                : "Create account with Google"}
          </span>
        </Button>

        {googleSignupEmail ? (
          <p className="text-sm text-muted-foreground">
            Google account: <span className="font-medium text-foreground">{googleSignupEmail}</span>
          </p>
        ) : null}

        {!requiresGoogleCompletion ? (
          <>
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
              <PasswordInput id="password" autoComplete="new-password" {...register("password")} />
              {errors.password ? <p className="text-sm text-error">{errors.password.message}</p> : null}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="repeatPassword">Repeat password</Label>
              <PasswordInput
                id="repeatPassword"
                autoComplete="new-password"
                showLabel="Show repeat password"
                hideLabel="Hide repeat password"
                {...register("repeatPassword")}
              />
              {errors.repeatPassword ? <p className="text-sm text-error">{errors.repeatPassword.message}</p> : null}
            </div>
          </>
        ) : null}

        <p className="text-xs text-muted-foreground">
          By creating an account, you agree to our{" "}
          <Link href="/company/legal/terms" className="font-medium text-[#1FA7A0] hover:underline">Terms of Service</Link>,{" "}
          <Link href="/company/legal/privacy" className="font-medium text-[#1FA7A0] hover:underline">Privacy policy</Link>, and{" "}
          <Link href="/company/legal/cookie" className="font-medium text-[#1FA7A0] hover:underline">Cookie Use</Link>.
        </p>
      </div>
    </>
  );
}
