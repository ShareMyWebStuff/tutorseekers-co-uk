"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Check, ClipboardList, Clock, Info, MailCheck } from "lucide-react";

import { buildSignInRoute } from "@/lib/auth-routes";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
    <div className="mx-auto w-full max-w-[560px] rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.12)] sm:p-7">
      <div className="flex gap-6">
        <span className="relative hidden h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#E4F6F1] text-[#00866E] sm:flex">
          <MailCheck className="h-9 w-9" aria-hidden="true" />
          <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-4 border-white bg-[#00866E] text-white">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#1FA7A0]">
            Email verification
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal text-[#102F45]">
            Check your inbox
          </h1>
          <p className="mt-4 text-base leading-6 text-[#31465A]">
            We've sent a verification link to{" "}
            {normalizedEmail ? (
              <span className="font-semibold text-[#102F45]">{normalizedEmail}</span>
            ) : (
              "your email address"
            )}
            .
          </p>
          <p className="mt-5 text-base leading-6 text-[#31465A]">
            Please open the email from TutorSeekers and click the verification link to complete
            your account setup.
          </p>
        </div>
      </div>

      <div className="mt-7 border-t border-[#D9E2EC] pt-6">
        <div className="flex gap-6">
          <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E4F6F1] text-[#00866E] sm:flex">
            <ClipboardList className="h-7 w-7" aria-hidden="true" />
          </span>

          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-[#102F45]">What to do next:</h2>
            <ol className="mt-4 space-y-3 text-sm text-[#102F45]">
              {[
                "Open your email inbox.",
                "Find the email from TutorSeekers.",
                "Click the verification link."
              ].map((item, index) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#00866E] text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive" className="mt-6">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {!status && initialSource === "signin" ? (
        <Alert className="mt-6">
          <AlertTitle>Email not verified</AlertTitle>
          <AlertDescription>
            Enter your email address below and we will send you a fresh verification link.
          </AlertDescription>
        </Alert>
      ) : null}

      {status && !initialSent ? (
        <Alert variant="success" className="mt-6">
          <AlertTitle>Email sent</AlertTitle>
          <AlertDescription>{status}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-7 border-t border-[#D9E2EC] pt-5">
        <div className="rounded-xl border border-[#B8D8F0] bg-[#F0F8FF] p-4">
          <div className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DFF1FF] text-[#1685D9]">
              <Info className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#102F45]">Can't find it?</h2>
              <p className="mt-1 text-sm leading-5 text-[#31465A]">
                Check your spam or junk folder. The email may take a minute to arrive.
              </p>
            </div>
          </div>
        </div>

        <form
          className="mt-4 rounded-xl border border-[#D9E2EC] bg-white p-4"
          onSubmit={resendVerification}
        >
          <div className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF0E8] text-[#F05A28]">
              <Clock className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              {normalizedEmail.length === 0 ? (
                <div className="space-y-3">
                  <h2 className="text-sm font-semibold text-[#102F45]">Resend verification email</h2>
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
                </div>
              ) : cooldownRemainingSeconds > 0 ? (
                <>
                  <h2 className="text-sm font-semibold text-[#102F45]">
                    Resend email available in{" "}
                    <span className="text-[#F05A28]">{cooldownRemainingSeconds}s</span>
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-[#31465A]">
                    For security, you can request another verification email once the cooldown ends.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-sm font-semibold text-[#102F45]">Need another email?</h2>
                  <p className="mt-1 text-sm leading-5 text-[#31465A]">
                    Request a fresh verification link for {normalizedEmail}.
                  </p>
                </>
              )}

              {cooldownRemainingSeconds === 0 ? (
                <Button
                  type="submit"
                  size="sm"
                  className="mt-3 rounded-lg px-4"
                  disabled={isWorking || normalizedEmail.length === 0}
                >
                  {isWorking ? "Sending..." : "Resend verification email"}
                </Button>
              ) : null}
            </div>
          </div>
        </form>
      </div>

      <div className="mt-5 border-t border-[#D9E2EC] pt-4">
        <p className="text-sm text-[#6B7C93]">
          Still having trouble?{" "}
          <Link href="/company/contact-us" className="font-semibold text-[#1685D9] hover:underline">
            Contact our support team.
          </Link>
        </p>
      </div>
    </div>
  );
}
