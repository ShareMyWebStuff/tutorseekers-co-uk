"use client";

import { useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  createTutorStripeConnectOnboardingLinkForSession,
  refreshTutorStripeProviderForSession
} from "@/lib/business/actions";
import type { TutorPaymentProviderPageData } from "@/lib/business/service";

type TutorPaymentProviderClientProps = {
  data: TutorPaymentProviderPageData;
  initialMessage?: string | null;
};

function getConnectionBadge(data: TutorPaymentProviderPageData): {
  label: string;
  className: string;
} {
  if (data.onboardingComplete) {
    return {
      label: "Ready to receive payments",
      className: "bg-success/10 text-success"
    };
  }

  if (!data.setupEnabled) {
    return {
      label: "Site configuration needed",
      className: "bg-error/10 text-error"
    };
  }

  if (data.accountId) {
    return {
      label: "Finish Stripe onboarding",
      className: "bg-[#fff1d6] text-[#8a5a00]"
    };
  }

  return {
    label: "Not connected yet",
    className: "bg-primary/10 text-primary"
  };
}

function StatusPill({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
        enabled ? "bg-success/10 text-success" : "bg-[#edf2f7] text-[#5f7386]"
      }`}
    >
      {enabled ? "Yes" : "No"}
    </span>
  );
}

export function TutorPaymentProviderClient({
  data,
  initialMessage
}: TutorPaymentProviderClientProps) {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(initialMessage ?? null);
  const connectionBadge = getConnectionBadge(data);
  const actionLabel = data.accountId
    ? data.onboardingComplete
      ? "Review Stripe Setup"
      : "Continue Stripe Setup"
    : "Start Stripe Setup";

  function beginSetup() {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await createTutorStripeConnectOnboardingLinkForSession();
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        window.location.assign(result.url);
      })();
    });
  }

  function refreshStatus() {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await refreshTutorStripeProviderForSession();
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message);
      })();
    });
  }

  return (
    <div className="space-y-5">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="rounded-[28px] border border-[#d4dce4] bg-[linear-gradient(135deg,#f7fbff_0%,#eef5fa_58%,#ffffff_100%)] p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6b879b]">
              Tutor payouts
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#16364d]">
              Connect Stripe to receive online payments
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#5f7386]">
              {data.modeSummaryLabel} Once Stripe enables both charges and payouts, parents and
              students can pay you online from this site.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 lg:items-end">
            <span className="rounded-full border border-[#c7d8e6] bg-white px-4 py-2 text-sm font-semibold text-[#1c4966]">
              {data.stripeModeLabel}
            </span>
            <span className={`rounded-full px-4 py-2 text-xs font-semibold ${connectionBadge.className}`}>
              {connectionBadge.label}
            </span>
          </div>
        </div>
      </div>

      {data.configurationIssueMessage ? (
        <Alert variant={data.configurationIssueTone ?? undefined}>
          <AlertDescription>{data.configurationIssueMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.95fr)]">
        <div className="rounded-2xl border border-[#d4dce4] bg-white p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#1c4966]">Stripe connection</h3>
              <p className="mt-1 text-sm text-muted-foreground">{data.statusLabel}</p>
            </div>
            <span className="inline-flex rounded-full bg-[#edf4fb] px-3 py-1 text-xs font-medium text-[#1c4966]">
              Current site
            </span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#dce5ec] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b879b]">
                Stripe account
              </p>
              <p className="mt-2 text-sm font-medium text-[#1c4966]">
                {data.accountId ?? "No Stripe account created yet"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#dce5ec] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b879b]">
                Last checked
              </p>
              <p className="mt-2 text-sm font-medium text-[#1c4966]">
                {data.lastSyncedLabel ?? "Not synced yet"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#dce5ec] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b879b]">
                Details submitted
              </p>
              <div className="mt-2">
                <StatusPill enabled={data.detailsSubmitted} />
              </div>
            </div>

            <div className="rounded-2xl border border-[#dce5ec] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b879b]">
                Charges enabled
              </p>
              <div className="mt-2">
                <StatusPill enabled={data.chargesEnabled} />
              </div>
            </div>

            <div className="rounded-2xl border border-[#dce5ec] bg-[#f8fafc] p-4 sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b879b]">
                Payouts enabled
              </p>
              <div className="mt-2">
                <StatusPill enabled={data.payoutsEnabled} />
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button type="button" onClick={beginSetup} disabled={isPending || !data.setupEnabled}>
              {actionLabel}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={refreshStatus}
              disabled={isPending || !data.accountId}
            >
              Refresh Status
            </Button>
          </div>

          {!data.setupEnabled ? (
            <p className="mt-3 text-xs text-muted-foreground">
              An administrator needs to finish the Stripe configuration for this site before you can
              continue onboarding here.
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-5">
          <h3 className="text-lg font-semibold text-[#1c4966]">What to expect</h3>

          <div className="mt-4 space-y-4">
            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#1c4966]">
                1
              </span>
              <div className="text-sm text-[#1c4966]">
                <p className="font-medium">Open Stripe setup</p>
                <p className="mt-1 text-muted-foreground">
                  Start or continue the hosted Stripe onboarding flow for the account that should
                  receive your lesson payments.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#1c4966]">
                2
              </span>
              <div className="text-sm text-[#1c4966]">
                <p className="font-medium">Add the details Stripe needs</p>
                <p className="mt-1 text-muted-foreground">
                  Stripe may ask for identity details, business information, and a bank account for
                  payouts.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-[#1c4966]">
                3
              </span>
              <div className="text-sm text-[#1c4966]">
                <p className="font-medium">Return here and refresh</p>
                <p className="mt-1 text-muted-foreground">
                  When both charges and payouts show as enabled, your online payment options can go
                  live for parents and students.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-[#dce5ec] bg-white p-4">
            <p className="text-sm font-semibold text-[#1c4966]">One Stripe setup at a time</p>
            <p className="mt-2 text-sm text-muted-foreground">
              This page only shows the Stripe account wired into the Tutor Seekers site you are
              using right now, so tutors are not asked to manage local, dev, staging, and live
              setups separately.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
