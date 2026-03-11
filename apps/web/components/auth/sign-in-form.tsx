"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { resolvePostLoginRedirectPath } from "@/lib/auth-routes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getReadableSignInErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    const message = String(error.message || "").trim();
    if (message.length > 0) {
      return message;
    }
  }

  return "Incorrect email or password.";
}

type SignInFormProps = {
  redirectTo?: string | null;
};

export function SignInForm({ redirectTo }: SignInFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const postLoginRedirectPath = resolvePostLoginRedirectPath(redirectTo);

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
        setError(signInError.message || "Incorrect email or password.");
        return;
      }

      router.push(postLoginRedirectPath);
      router.refresh();
    } catch (signInException) {
      setError(getReadableSignInErrorMessage(signInException));
    } finally {
      setIsLoading(false);
    }
  }

  async function onGoogleSignIn() {
    await authClient.signIn.social({ provider: "google", callbackURL: postLoginRedirectPath });
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">Access your TutorSeekers account.</p>

      {error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Sign in failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-6 space-y-3">
        <Button type="button" variant="outline" className="w-full" onClick={onGoogleSignIn}>
          Continue with Google
        </Button>

        <form className="space-y-3" onSubmit={onSubmit}>
          <Input name="email" type="email" placeholder="Email" required />
          <Input name="password" type="password" placeholder="Password" required minLength={8} />
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <Link href="/auth/forgot-password" className="text-primary hover:underline">
          Forgot password?
        </Link>
        <Link href="/auth/sign-up" className="text-primary hover:underline">
          Create account
        </Link>
      </div>
    </div>
  );
}
