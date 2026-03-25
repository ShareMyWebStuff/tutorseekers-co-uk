"use client";

import { FormEvent, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

type MemberChangeEmailFormProps = {
  currentEmail: string;
  currentEmailVerified: boolean;
};

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getChangeEmailErrorMessage(message: string | undefined): string {
  const normalized = (message ?? "").trim();
  const lowered = normalized.toLowerCase();

  if (lowered === "session is not fresh") {
    return "For security, sign out and sign back in before changing your email address.";
  }

  if (lowered === "email is the same") {
    return "Enter a different email address to continue.";
  }

  if (lowered.includes("user already exists")) {
    return "That email address is already in use on another TutorSeekers account.";
  }

  return normalized || "Unable to start the email change process right now.";
}

export function MemberChangeEmailForm({
  currentEmail,
  currentEmailVerified
}: MemberChangeEmailFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setStatus(null);

    const form = new FormData(event.currentTarget);
    const newEmail = normalizeEmail(String(form.get("newEmail") || ""));

    if (!newEmail) {
      setError("Enter a valid email address.");
      setIsLoading(false);
      return;
    }

    if (newEmail === normalizeEmail(currentEmail)) {
      setError("Enter a different email address to continue.");
      setIsLoading(false);
      return;
    }

    const callbackURL = new URL("/member/change-email", window.location.origin);
    callbackURL.searchParams.set("emailChange", "1");
    callbackURL.searchParams.set("email", newEmail);

    const { error: changeError } = await authClient.changeEmail({
      newEmail,
      callbackURL: callbackURL.toString()
    });

    if (changeError) {
      setError(getChangeEmailErrorMessage(changeError.message));
      setIsLoading(false);
      return;
    }

    setStatus(
      currentEmailVerified
        ? `We sent a confirmation link to ${currentEmail}. After that is approved, we will send a verification email to ${newEmail}.`
        : `We sent a verification link to ${newEmail}. Open that email to finish changing your address.`
    );

    event.currentTarget.reset();
    setIsLoading(false);
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      {status ? (
        <Alert variant="success">
          <AlertTitle>Check your email</AlertTitle>
          <AlertDescription>{status}</AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Change email failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="member-change-email-new-email">New email address</Label>
        <Input
          id="member-change-email-new-email"
          name="newEmail"
          type="email"
          placeholder="name@example.com"
          required
          disabled={isLoading}
          autoComplete="email"
        />
      </div>

      <Button type="submit" disabled={isLoading}>
        {isLoading ? "Starting..." : "Change email"}
      </Button>
    </form>
  );
}
