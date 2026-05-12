"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyDbsGroupAction,
  rejectVerifyDbsGroupAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyDbsGroup } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyDbsReviewClientProps = {
  initialGroups: AdminVerifyDbsGroup[];
};

export function VerifyDbsReviewClient({ initialGroups }: VerifyDbsReviewClientProps) {
  const queue = useVerifyQueue(initialGroups);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await acceptVerifyDbsGroupAction({
      certificateId: current.certificateId,
      tutorId: current.tutorId
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to accept group.");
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

    const result = await rejectVerifyDbsGroupAction({
      certificateId: current.certificateId,
      tutorId: current.tutorId,
      reason
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to reject group.");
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
  const rejectDisabled = rejectReason.trim().length === 0;

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
        <p>
          <span className="font-semibold">DBS Number:</span> {current.dbsNo || "Not set"}
        </p>
        <p>
          <span className="font-semibold">Issue Date:</span> {current.issueDate ?? "Not set"}
        </p>
        <p>
          <span className="font-semibold">Valid Until:</span> {current.expiryDate ?? "Not set"}
        </p>
        <p>
          <span className="font-semibold">Users:</span> {current.userIds.join(", ")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {current.items.map((item) => (
          <div key={item.fileId} className="rounded-md border border-[#d4dce4] bg-white p-3">
            <p className="mb-3 text-sm font-semibold text-[#1c4966]">
              {item.originalFilename}
            </p>
            {item.mimeType === "application/pdf" ? (
              <a
                href={item.previewUrl ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="block rounded-md border border-dashed border-[#c8d6e2] p-6 text-center text-sm text-[#0F7990]"
              >
                Open PDF document
              </a>
            ) : (
              <img
                src={item.previewUrl ?? ""}
                alt={`DBS file ${item.fileId}`}
                className="max-h-[55vh] w-full rounded-md border border-[#d4dce4] object-contain"
              />
            )}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="dbs-reject-reason">Reject reason</Label>
        <Textarea
          id="dbs-reject-reason"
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
