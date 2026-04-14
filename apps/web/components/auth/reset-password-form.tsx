"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { buildSignInRoute } from "@/lib/auth-routes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ResetPasswordFormProps = {
  token: string | null;
};

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setError("Missing or invalid reset token.");
      return;
    }

    setIsLoading(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password") || "");

    const { error: resetError } = await authClient.resetPassword({
      token,
      newPassword
    });

    if (resetError) {
      setError(resetError.message || "Unable to reset password.");
      setIsLoading(false);
      return;
    }

    router.push(buildSignInRoute(null, { resetSuccess: true }));
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Reset password</h1>
      <p className="mt-1 text-sm text-muted-foreground">Enter a new password for your account.</p>

      {!token ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Invalid token</AlertTitle>
          <AlertDescription>
            This reset link is invalid or expired. Request a new one from the forgot password page.
          </AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Reset failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form className="mt-6 space-y-3" onSubmit={onSubmit}>
        <Input name="password" type="password" placeholder="New password" required minLength={8} />
        <Button type="submit" className="w-full" disabled={isLoading || !token}>
          {isLoading ? "Updating..." : "Set new password"}
        </Button>
      </form>

      <p className="mt-4 text-sm">
        Back to{" "}
        <Link href="/auth/sign-in" className="text-primary hover:underline">
          sign in
        </Link>
      </p>
    </div>
  );
}
