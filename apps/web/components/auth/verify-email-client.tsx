"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

import { buildSignInRoute } from "@/lib/auth-routes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { marketingCompactPrimaryCtaClass } from "@/lib/marketing/cta-styles";

const RESEND_COOLDOWN_MS = 60_000;

type VerifyEmailClientProps = {
  initialError: string | null;
  initialEmail?: string | null;
  initialSource?: "signup" | "signin" | null;
  initialSent?: boolean;
};

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function buildVerificationSentMessage(email: string): string {
  return `We've sent a verification email to ${email}. Please check your inbox and junk folder.`;
}

function getStatusTitle(status: string): string {
  return status.startsWith("We've sent") ? "Email sent" : "Success";
}

function getCooldownStorageKey(email: string): string {
  return `verify-email:last-sent:${normalizeEmail(email)}`;
}

function readCooldownDeadline(email: string): number | null {
  if (typeof window === "undefined") {
    return null;
  }

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return null;
  }

  const rawValue = window.localStorage.getItem(getCooldownStorageKey(normalizedEmail));
  if (!rawValue) {
    return null;
  }

  const sentAt = Number(rawValue);
  if (!Number.isFinite(sentAt)) {
    window.localStorage.removeItem(getCooldownStorageKey(normalizedEmail));
    return null;
  }

  const deadline = sentAt + RESEND_COOLDOWN_MS;
  if (deadline <= Date.now()) {
    window.localStorage.removeItem(getCooldownStorageKey(normalizedEmail));
    return null;
  }

  return deadline;
}

function storeCooldown(email: string, sentAt: number): number | null {
  if (typeof window === "undefined") {
    return null;
  }

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return null;
  }

  window.localStorage.setItem(getCooldownStorageKey(normalizedEmail), String(sentAt));
  return sentAt + RESEND_COOLDOWN_MS;
}

export function VerifyEmailClient({
  initialError,
  initialEmail = null,
  initialSource = null,
  initialSent = false
}: VerifyEmailClientProps) {
  const router = useRouter();
  const [emailValue, setEmailValue] = useState(initialEmail ?? "");
  const [status, setStatus] = useState<string | null>(
    initialSent && initialEmail ? buildVerificationSentMessage(initialEmail) : null
  );
  const [error, setError] = useState<string | null>(initialError);
  const [isWorking, setIsWorking] = useState(false);
  const [cooldownDeadline, setCooldownDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const normalizedEmail = useMemo(() => normalizeEmail(emailValue), [emailValue]);
  const cooldownRemainingSeconds =
    cooldownDeadline && cooldownDeadline > now
      ? Math.ceil((cooldownDeadline - now) / 1000)
      : 0;

  useEffect(() => {
    if (!cooldownDeadline || cooldownDeadline <= Date.now()) {
      setNow(Date.now());
      return;
    }

    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [cooldownDeadline]);

  useEffect(() => {
    if (!normalizedEmail) {
      setCooldownDeadline(null);
      return;
    }

    const existingDeadline = readCooldownDeadline(normalizedEmail);

    if (initialSent && initialSource === "signup") {
      if (existingDeadline) {
        setCooldownDeadline(existingDeadline);
        return;
      }

      setCooldownDeadline(storeCooldown(normalizedEmail, Date.now()));
      return;
    }

    setCooldownDeadline(existingDeadline);
  }, [initialSent, initialSource, normalizedEmail]);

  async function resendVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cooldownRemainingSeconds > 0) {
      return;
    }

    setIsWorking(true);
    setError(null);
    setStatus(null);

    const email = normalizedEmail;

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          callbackURL: `${window.location.origin}${buildSignInRoute(null, { verified: true })}`
        })
      });

      const payload = (await response.json()) as
        | {
            status?: "sent" | "already-verified" | "error";
            message?: string;
            redirectTo?: string;
          }
        | null;

      if (payload?.status === "already-verified") {
        setIsWorking(false);
        router.replace(payload.redirectTo || buildSignInRoute(null, { alreadyVerified: true }));
        router.refresh();
        return;
      }

      if (!response.ok || payload?.status === "error") {
        setError(payload?.message || "Unable to send verification email.");
        setIsWorking(false);
        return;
      }

      setStatus(buildVerificationSentMessage(email));
      setCooldownDeadline(storeCooldown(email, Date.now()));
      setIsWorking(false);
    } catch {
      setError("Unable to send verification email.");
      setIsWorking(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.12)] sm:p-7">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">Email verification</p>
      <h1 className="mt-2 text-3xl font-semibold text-foreground">Verify your email</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Confirm your address to complete account setup.
      </p>

      {status ? (
        <Alert variant="success" className="mt-4">
          <AlertTitle>{getStatusTitle(status)}</AlertTitle>
          <AlertDescription>{status}</AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {!status && initialSource === "signin" ? (
        <Alert className="mt-4">
          <AlertTitle>Email not verified</AlertTitle>
          <AlertDescription>
            Enter your email address below and we will send you a fresh verification link.
          </AlertDescription>
        </Alert>
      ) : null}

      <form className="mt-6 space-y-3" onSubmit={resendVerification}>
        <Input
          name="email"
          type="email"
          placeholder="Email"
          value={emailValue}
          onChange={(event) => {
            setEmailValue(event.target.value);
            if (status) {
              setStatus(null);
            }
          }}
          required
        />
        <Button
          type="submit"
          className={`w-full ${marketingCompactPrimaryCtaClass}`}
          disabled={isWorking || cooldownRemainingSeconds > 0 || normalizedEmail.length === 0}
        >
          {isWorking
            ? "Sending..."
            : cooldownRemainingSeconds > 0
              ? `Resend available in ${cooldownRemainingSeconds}s`
              : "Resend verification email"}
        </Button>
        {cooldownRemainingSeconds > 0 ? (
          <p className="text-xs text-muted-foreground">
            To avoid repeat emails, you can request another verification email once the cooldown ends.
          </p>
        ) : null}
      </form>
    </div>
  );
}
