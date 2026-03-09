"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyPhotoVsIdAction,
  rejectVerifyPhotoVsIdAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyPhotoVsIdItem } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyPhotoVsIdReviewClientProps = {
  initialItems: AdminVerifyPhotoVsIdItem[];
};

export function VerifyPhotoVsIdReviewClient({ initialItems }: VerifyPhotoVsIdReviewClientProps) {
  const queue = useVerifyQueue(initialItems);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await acceptVerifyPhotoVsIdAction({
      userId: current.userId,
      proofOfIdMediaId: current.proofOfId.mediaId,
      authPhotoMediaId: current.authPhoto.mediaId
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to accept item.");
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

    const result = await rejectVerifyPhotoVsIdAction({
      userId: current.userId,
      proofOfIdMediaId: current.proofOfId.mediaId,
      authPhotoMediaId: current.authPhoto.mediaId,
      reason
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to reject item.");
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#1c4966]">Proof of ID</p>
          <img
            src={current.proofOfId.previewUrl ?? ""}
            alt={`Proof of ID ${current.proofOfId.mediaId}`}
            className="max-h-[55vh] w-full rounded-md border border-[#d4dce4] object-contain"
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#1c4966]">Auth Photo</p>
          <img
            src={current.authPhoto.previewUrl ?? ""}
            alt={`Auth photo ${current.authPhoto.mediaId}`}
            className="max-h-[55vh] w-full rounded-md border border-[#d4dce4] object-contain"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="photo-vs-id-reject-reason">Reject reason</Label>
        <Textarea
          id="photo-vs-id-reject-reason"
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

