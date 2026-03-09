"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyProfileTitleAction,
  rejectVerifyProfileTitleAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyProfileTitleItem } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyProfileTitleReviewClientProps = {
  initialItems: AdminVerifyProfileTitleItem[];
};

export function VerifyProfileTitleReviewClient({
  initialItems
}: VerifyProfileTitleReviewClientProps) {
  const queue = useVerifyQueue(initialItems);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await acceptVerifyProfileTitleAction({ userId: current.userId });
    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to accept profile title.");
      return;
    }

    setErrorMessage(null);
    setRejectReason("");
    queue.removeCurrentItem();
  }

  async function runReject() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const reason = rejectReason.trim();
    if (reason.length === 0) {
      setErrorMessage("A reject reason is required.");
      return;
    }

    const result = await rejectVerifyProfileTitleAction({
      userId: current.userId,
      reason
    });
    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to reject profile title.");
      return;
    }

    setErrorMessage(null);
    setRejectReason("");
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

  return (
    <div className="space-y-5">
      <p className="text-sm font-medium text-[#1c4966]">User #{current.userId}</p>

      <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="text-sm font-semibold text-[#1c4966]">Current Profile Title</p>
        <p className="text-sm text-[#1c4966]">{current.currentProfileTitle ?? "Not set"}</p>
      </div>

      <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="text-sm font-semibold text-[#1c4966]">Pending Profile Title</p>
        <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{current.profileTitleNew}</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-title-reject-reason">Reject reason</Label>
        <Textarea
          id="profile-title-reject-reason"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          maxLength={1000}
          rows={4}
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
        rejectDisabled={rejectReason.trim().length === 0}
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

