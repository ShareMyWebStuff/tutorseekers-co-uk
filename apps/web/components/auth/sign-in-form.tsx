"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { LockKeyhole } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import {
  buildGoogleAuthStartRoute,
  buildSignUpRoute,
  buildVerifyEmailRoute,
  resolvePostLoginRedirectPath
} from "@/lib/auth-routes";
import { GoogleLogo } from "@/components/auth/google-logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Separator } from "@/components/ui/separator";
import {
  marketingCompactPrimaryCtaClass,
  marketingSecondaryCtaClass
} from "@/lib/marketing/cta-styles";

type SignInErrorState = {
  message: string;
  resendVerificationHref?: string;
};

function getReadableSignInErrorState(error: unknown, email: string): SignInErrorState {
  if (error && typeof error === "object" && "message" in error) {
    const message = String(error.message || "").trim();
    if (message.length > 0) {
      if (message.toLowerCase() === "email not verified") {
        return {
          message,
          resendVerificationHref: buildVerifyEmailRoute({
            email,
            source: "signin"
          })
        };
      }

      return { message };
    }
  }

  return { message: "Incorrect email or password." };
}

type SignInFormProps = {
  redirectTo?: string | null;
  verificationState?: "verified" | "already-verified" | null;
  googleError?: "linking" | "failed" | null;
  resetState?: "success" | null;
};

export function SignInForm({
  redirectTo,
  verificationState = null,
  googleError = null,
  resetState = null
}: SignInFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<SignInErrorState | null>(null);
  const postLoginRedirectPath = resolvePostLoginRedirectPath(redirectTo);
  const signUpHref = buildSignUpRoute({ redirectTo });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "");
    const password = String(form.get("password") || "");

    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
        callbackURL: postLoginRedirectPath
      });

      if (signInError) {
        setError(getReadableSignInErrorState(signInError, email));
        return;
      }

      router.push(postLoginRedirectPath);
      router.refresh();
    } catch (signInException) {
      setError(getReadableSignInErrorState(signInException, email));
    } finally {
      setIsLoading(false);
    }
  }

  async function onGoogleSignIn() {
    setIsGoogleLoading(true);
    window.location.assign(
      buildGoogleAuthStartRoute({
        mode: "signin",
        redirectTo: postLoginRedirectPath
      })
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.12)] sm:p-7">
      <h2 className="text-3xl font-semibold text-foreground">Sign in</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Access your TutorSeekers account.</p>

      {resetState === "success" ? (
        <Alert variant="success" className="mt-4">
          <AlertTitle>Password reset successful</AlertTitle>
          <AlertDescription>Your password has been updated. Please sign in with your new password.</AlertDescription>
        </Alert>
      ) : null}

      {verificationState === "verified" ? (
        <Alert variant="success" className="mt-4">
          <AlertTitle>Email verified</AlertTitle>
          <AlertDescription>Your email has been verified. Please sign in.</AlertDescription>
        </Alert>
      ) : null}

      {verificationState === "already-verified" ? (
        <Alert variant="success" className="mt-4">
          <AlertTitle>Account already verified</AlertTitle>
          <AlertDescription>Your account is already verified. Please sign in to continue.</AlertDescription>
        </Alert>
      ) : null}

      {googleError === "linking" ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Google sign in could not be completed</AlertTitle>
          <AlertDescription>
            We could not link this Google account to a TutorSeekers account. Please sign in with your
            existing method or complete registration first.
          </AlertDescription>
        </Alert>
      ) : null}

      {googleError === "failed" ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Google sign in failed</AlertTitle>
          <AlertDescription>Please try Google again or sign in with your email and password.</AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Sign in failed</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{error.message}</p>
            {error.resendVerificationHref ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="mt-1 border-error/25 bg-background text-foreground hover:bg-background/90"
              >
                <Link href={error.resendVerificationHref}>
                  Resend verification email
                </Link>
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-5 space-y-3">
        <Button
          type="button"
          variant="outline"
          className={`w-full ${marketingSecondaryCtaClass}`}
          onClick={onGoogleSignIn}
          disabled={isLoading || isGoogleLoading}
        >
          <GoogleLogo />
          <span>{isGoogleLoading ? "Redirecting to Google..." : "Continue with Google"}</span>
        </Button>

        <div className="flex w-full items-center gap-3">
          <Separator className="flex-1" />
          <span className="shrink-0 text-xs text-muted-foreground">OR</span>
          <Separator className="flex-1" />
        </div>

        <form className="space-y-3" onSubmit={onSubmit}>
          <Input name="email" type="email" placeholder="Email" required className="h-11 rounded-xl" />
          <PasswordInput
            name="password"
            placeholder="Password"
            autoComplete="current-password"
            required
            minLength={8}
            className="h-11 rounded-xl"
          />
          <div className="flex justify-end">
            <Link href="/auth/forgot-password" className="text-sm font-medium text-[#1FA7A0] hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className={`w-full ${marketingCompactPrimaryCtaClass}`} disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Don't have an account?</span>
        <Link href={signUpHref} className="font-medium text-[#1FA7A0] hover:underline">
          Create account
        </Link>
      </div>

      <div className="mt-5 border-t border-[#D9E2EC] pt-5">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <LockKeyhole className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <span className="font-semibold text-foreground">Secure login.</span> Your data is protected.
          </span>
        </div>
      </div>
    </div>
  );
}
