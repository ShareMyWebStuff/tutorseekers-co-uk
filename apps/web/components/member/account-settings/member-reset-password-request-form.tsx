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
    <div className="space-y-7">
      <div className="space-y-2">
        <Label htmlFor="member-reset-password-email" className="font-semibold text-[#102F45]">
          Current email
        </Label>
        <Input
          id="member-reset-password-email"
          value={email}
          readOnly
          className="h-14 rounded-xl border-[#c8d6e2] bg-[#F8FAFC] px-5 text-base font-semibold text-[#102F45]"
        />
        <p className="text-sm font-medium text-[#52677A]">This email can't be changed here.</p>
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

      <Button
        type="button"
        onClick={sendResetLink}
        disabled={isLoading}
        className="h-14 rounded-xl bg-[#ff5722] px-8 text-base font-semibold text-white shadow-[0_12px_24px_rgba(255,87,34,0.25)] hover:bg-[#e64a19]"
      >
        {isLoading ? "Sending..." : "Send password reset link"}
      </Button>
    </div>
  );
}
