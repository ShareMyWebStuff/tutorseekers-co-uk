"use client";

import { FormEvent, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type VerifyEmailClientProps = {
  token: string | null;
  initialError: string | null;
};

export function VerifyEmailClient({ token, initialError }: VerifyEmailClientProps) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [isWorking, setIsWorking] = useState(false);

  async function verifyTokenNow() {
    if (!token) {
      setError("Missing verification token.");
      return;
    }

    setIsWorking(true);
    setError(null);

    const { error: verifyError } = await authClient.verifyEmail({
      query: { token }
    });

    if (verifyError) {
      setError(verifyError.message || "Verification failed.");
      setIsWorking(false);
      return;
    }

    setStatus("Email verified successfully. You can now sign in.");
    setIsWorking(false);
  }

  async function resendVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsWorking(true);
    setError(null);
    setStatus(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "");

    const { error: resendError } = await authClient.sendVerificationEmail({
      email,
      callbackURL: `${window.location.origin}/auth/verify-email`
    });

    if (resendError) {
      setError(resendError.message || "Unable to send verification email.");
      setIsWorking(false);
      return;
    }

    setStatus("Verification email sent.");
    setIsWorking(false);
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-2xl font-semibold">Verify your email</h1>
      <p className="mt-1 text-sm text-muted-foreground">Confirm your address to complete account setup.</p>

      {status ? (
        <Alert variant="success" className="mt-4">
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>{status}</AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {token ? (
        <Button className="mt-6 w-full" onClick={verifyTokenNow} disabled={isWorking}>
          {isWorking ? "Verifying..." : "Verify email"}
        </Button>
      ) : (
        <form className="mt-6 space-y-3" onSubmit={resendVerification}>
          <Input name="email" type="email" placeholder="Email" required />
          <Button type="submit" className="w-full" disabled={isWorking}>
            {isWorking ? "Sending..." : "Resend verification email"}
          </Button>
        </form>
      )}
    </div>
  );
}