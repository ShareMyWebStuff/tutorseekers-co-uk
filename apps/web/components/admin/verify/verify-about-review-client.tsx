"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyAboutAction,
  rejectVerifyAboutAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyAboutItem } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyAboutReviewClientProps = {
  initialItems: AdminVerifyAboutItem[];
};

export function VerifyAboutReviewClient({ initialItems }: VerifyAboutReviewClientProps) {
  const queue = useVerifyQueue(initialItems);
  const [aboutYouError, setAboutYouError] = useState("");
  const [experienceError, setExperienceError] = useState("");
  const [methodsError, setMethodsError] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await acceptVerifyAboutAction({ userId: current.userId });
    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to accept item.");
      return;
    }

    setErrorMessage(null);
    setAboutYouError("");
    setExperienceError("");
    setMethodsError("");
    queue.removeCurrentItem();
  }

  async function runReject() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await rejectVerifyAboutAction({
      userId: current.userId,
      aboutYouError: aboutYouError.trim(),
      experienceError: experienceError.trim(),
      methodsError: methodsError.trim()
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to reject item.");
      return;
    }

    setErrorMessage(null);
    setAboutYouError("");
    setExperienceError("");
    setMethodsError("");
    queue.removeCurrentItem();
  }

  if (!queue.currentItem) {
    return (
      <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
        All items have been processed.
      </p>
    );
  }

  const current = queue.currentItem;
  const rejectDisabled =
    aboutYouError.trim().length === 0 &&
    experienceError.trim().length === 0 &&
    methodsError.trim().length === 0;

  return (
    <div className="space-y-5">
      <p className="text-sm font-medium text-[#1c4966]">User #{current.userId}</p>

      <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="font-semibold text-[#1c4966]">About You</p>
        <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{current.aboutYouNew}</p>
        <Label htmlFor="about-you-error">aboutYouError</Label>
        <Textarea
          id="about-you-error"
          value={aboutYouError}
          onChange={(event) => setAboutYouError(event.target.value)}
          maxLength={1000}
          rows={3}
        />
      </div>

      <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="font-semibold text-[#1c4966]">Experience</p>
        <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{current.experienceNew}</p>
        <Label htmlFor="experience-error">experienceError</Label>
        <Textarea
          id="experience-error"
          value={experienceError}
          onChange={(event) => setExperienceError(event.target.value)}
          maxLength={1000}
          rows={3}
        />
      </div>

      <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="font-semibold text-[#1c4966]">Methods</p>
        <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{current.methodsNew}</p>
        <Label htmlFor="methods-error">methodsError</Label>
        <Textarea
          id="methods-error"
          value={methodsError}
          onChange={(event) => setMethodsError(event.target.value)}
          maxLength={1000}
          rows={3}
        />
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <VerifyActionBar
        canGoPrevious={queue.canGoPrevious}
        canGoNext={queue.canGoNext}
        rejectDisabled={rejectDisabled}
        isPending={isPending}
        onGoPrevious={queue.goPrevious}
        onGoNext={queue.goNext}
        onReject={() => {
          startTransition(() => {
            void runReject();
          });
        }}
        onAccept={() => {
          startTransition(() => {
            void runAccept();
          });
        }}
      />
    </div>
  );
}

