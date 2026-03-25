"use client";

import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type MemberResetPasswordRequestFormProps = {
  email: string;
};

function getResetPasswordErrorMessage(message: string | undefined): string {
  const normalized = (message ?? "").trim();

  if (normalized.toLowerCase() === "session is not fresh") {
    return "For security, sign out and sign back in before requesting another password reset link.";
  }

  return normalized || "Unable to send a password reset link right now.";
}

export function MemberResetPasswordRequestForm({
  email
}: MemberResetPasswordRequestFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function sendResetLink() {
    setIsLoading(true);
    setError(null);
    setStatus(null);

    const redirectTo = `${window.location.origin}/auth/reset-password`;
    const { error: resetError } = await authClient.requestPasswordReset({
      email,
      redirectTo
    });

    if (resetError) {
      setError(getResetPasswordErrorMessage(resetError.message));
      setIsLoading(false);
      return;
    }

    setStatus(`If this password account is active, we have sent a reset link to ${email}.`);
    setIsLoading(false);
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="member-reset-password-email">Current email</Label>
        <Input id="member-reset-password-email" value={email} readOnly />
      </div>

      {status ? (
        <Alert variant="success">
          <AlertTitle>Check your inbox</AlertTitle>
          <AlertDescription>{status}</AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button type="button" onClick={sendResetLink} disabled={isLoading}>
        {isLoading ? "Sending..." : "Send password reset link"}
      </Button>
    </div>
  );
}
