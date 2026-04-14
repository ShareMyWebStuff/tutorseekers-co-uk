"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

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
    <div className="mx-auto w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">Access your TutorSeekers account.</p>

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

      <div className="mt-6 space-y-3">
        <Button type="button" className="w-full" onClick={onGoogleSignIn} disabled={isLoading || isGoogleLoading}>
          <GoogleLogo />
          <span>{isGoogleLoading ? "Redirecting to Google..." : "Continue with Google"}</span>
        </Button>

        <div className="flex w-full items-center gap-3">
          <Separator className="flex-1" />
          <span className="shrink-0 text-xs text-muted-foreground">OR</span>
          <Separator className="flex-1" />
        </div>

        <form className="space-y-3" onSubmit={onSubmit}>
          <Input name="email" type="email" placeholder="Email" required />
          <PasswordInput
            name="password"
            placeholder="Password"
            autoComplete="current-password"
            required
            minLength={8}
          />
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <Link href="/auth/forgot-password" className="text-primary hover:underline">
          Forgot password?
        </Link>
        <Link href={signUpHref} className="text-primary hover:underline">
          Create account
        </Link>
      </div>
    </div>
  );
}
