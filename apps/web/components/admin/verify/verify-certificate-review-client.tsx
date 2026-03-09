"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyCertificateAction,
  rejectVerifyCertificateAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyCertificateItem } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyCertificateReviewClientProps = {
  initialItems: AdminVerifyCertificateItem[];
};

export function VerifyCertificateReviewClient({ initialItems }: VerifyCertificateReviewClientProps) {
  const queue = useVerifyQueue(initialItems);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await acceptVerifyCertificateAction({
      certificateId: current.certificateId,
      mediaId: current.mediaId,
      userId: current.userId
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to accept certificate.");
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

    const result = await rejectVerifyCertificateAction({
      certificateId: current.certificateId,
      mediaId: current.mediaId,
      userId: current.userId,
      reason
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to reject certificate.");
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
      <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
        <p>
          <span className="font-semibold">User:</span> #{current.userId}
        </p>
        <p>
          <span className="font-semibold">Institute:</span> {current.institute}
        </p>
        <p>
          <span className="font-semibold">Level:</span> {current.level}
        </p>
        <p>
          <span className="font-semibold">Certificate Year:</span> {current.certificateYear}
        </p>
      </div>

      <img
        src={current.previewUrl ?? ""}
        alt={`Certificate ${current.certificateId}`}
        className="max-h-[60vh] w-full rounded-md border border-[#d4dce4] object-contain"
      />

      <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="mb-2 text-sm font-semibold text-[#1c4966]">Exams</p>
        {current.exams.length === 0 ? (
          <p className="text-sm text-muted-foreground">No exam rows available.</p>
        ) : (
          <ul className="space-y-1 text-sm text-[#1c4966]">
            {current.exams.map((exam, index) => (
              <li key={`${current.certificateId}-${index}`}>
                {exam.subject} - {exam.grade}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="certificate-reject-reason">Reject reason</Label>
        <Textarea
          id="certificate-reject-reason"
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

