"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyAuthPhotoAction,
  acceptVerifyKnowledgeCentreImageAction,
  acceptVerifyProfilePhotoAction,
  acceptVerifyProofOfAddressAction,
  acceptVerifyProofOfIdAction,
  acceptVerifyTutorVideoAction,
  rejectVerifyAuthPhotoAction,
  rejectVerifyKnowledgeCentreImageAction,
  rejectVerifyProfilePhotoAction,
  rejectVerifyProofOfAddressAction,
  rejectVerifyProofOfIdAction,
  rejectVerifyTutorVideoAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyMediaItem } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyMediaMode =
  | "profile-photo"
  | "tutor-video"
  | "proof-of-id"
  | "auth-photo"
  | "proof-of-address"
  | "knowledge-centre-image";

type VerifyMediaReviewClientProps = {
  mode: VerifyMediaMode;
  initialItems: AdminVerifyMediaItem[];
};

function hasCountryDetails(mode: VerifyMediaMode): boolean {
  return mode === "proof-of-id" || mode === "proof-of-address";
}

function hasExpiryDate(mode: VerifyMediaMode): boolean {
  return mode === "proof-of-id" || mode === "proof-of-address";
}

export function VerifyMediaReviewClient({ mode, initialItems }: VerifyMediaReviewClientProps) {
  const queue = useVerifyQueue(initialItems);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    let result;
    if (mode === "profile-photo") {
      result = await acceptVerifyProfilePhotoAction({
        mediaId: current.mediaId,
        userId: current.userId
      });
    } else if (mode === "tutor-video") {
      result = await acceptVerifyTutorVideoAction({
        mediaId: current.mediaId,
        userId: current.userId
      });
    } else if (mode === "proof-of-id") {
      result = await acceptVerifyProofOfIdAction({
        mediaId: current.mediaId,
        userId: current.userId
      });
    } else if (mode === "proof-of-address") {
      result = await acceptVerifyProofOfAddressAction({
        mediaId: current.mediaId,
        userId: current.userId
      });
    } else if (mode === "knowledge-centre-image") {
      result = await acceptVerifyKnowledgeCentreImageAction({
        mediaId: current.mediaId,
        userId: current.userId
      });
    } else {
      result = await acceptVerifyAuthPhotoAction({
        mediaId: current.mediaId,
        userId: current.userId
      });
    }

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

    let result;
    if (mode === "profile-photo") {
      result = await rejectVerifyProfilePhotoAction({
        mediaId: current.mediaId,
        userId: current.userId,
        reason
      });
    } else if (mode === "tutor-video") {
      result = await rejectVerifyTutorVideoAction({
        mediaId: current.mediaId,
        userId: current.userId,
        reason
      });
    } else if (mode === "proof-of-id") {
      result = await rejectVerifyProofOfIdAction({
        mediaId: current.mediaId,
        userId: current.userId,
        reason
      });
    } else if (mode === "proof-of-address") {
      result = await rejectVerifyProofOfAddressAction({
        mediaId: current.mediaId,
        userId: current.userId,
        reason
      });
    } else if (mode === "knowledge-centre-image") {
      result = await rejectVerifyKnowledgeCentreImageAction({
        mediaId: current.mediaId,
        userId: current.userId,
        reason
      });
    } else {
      result = await rejectVerifyAuthPhotoAction({
        mediaId: current.mediaId,
        userId: current.userId,
        reason
      });
    }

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
  const showCountry = hasCountryDetails(mode);
  const showExpiry = hasExpiryDate(mode);
  const rejectDisabled = rejectReason.trim().length === 0;

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="text-sm font-medium text-[#1c4966]">
          User #{current.userId} • Media #{current.mediaId}
        </p>
        <p className="text-xs text-muted-foreground">Slot #{current.slotNo}</p>
      </div>

      {mode === "tutor-video" ? (
        <video src={current.previewUrl ?? undefined} controls className="max-h-[65vh] w-full rounded-md border border-[#d4dce4]" />
      ) : (
        <img
          src={current.previewUrl ?? ""}
          alt={`Media ${current.mediaId}`}
          className="max-h-[65vh] w-full rounded-md border border-[#d4dce4] object-contain"
        />
      )}

      {(showCountry || showExpiry) && (
        <div className="grid gap-2 text-sm text-[#1c4966] md:grid-cols-2">
          {showCountry ? (
            <p>
              <span className="font-semibold">Issuing Country:</span>{" "}
              {current.issCountry ?? current.issCtryId ?? "Not set"}
            </p>
          ) : null}
          {showExpiry ? (
            <p>
              <span className="font-semibold">Expiry Date:</span>{" "}
              {current.issueExpiryDt ?? "Not set"}
            </p>
          ) : null}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="reject-reason">Reject reason</Label>
        <Textarea
          id="reject-reason"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="Enter reason for rejection"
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
