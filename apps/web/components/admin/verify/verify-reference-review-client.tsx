"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyReferenceAction,
  rejectVerifyReferenceAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyReferenceItem } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyReferenceReviewClientProps = {
  initialItems: AdminVerifyReferenceItem[];
};

type DetailItemProps = {
  label: string;
  value: string;
};

function DetailItem({ label, value }: DetailItemProps) {
  return (
    <div className="rounded-md border border-[#d4dce4] bg-white p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#1c4966]">{label}</p>
      <p className="mt-1 text-sm text-[#1c4966]">{value}</p>
    </div>
  );
}

export function VerifyReferenceReviewClient({
  initialItems
}: VerifyReferenceReviewClientProps) {
  const queue = useVerifyQueue(initialItems);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await acceptVerifyReferenceAction({
      referenceId: current.referenceId,
      userId: current.userId
    });
    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to accept reference.");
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

    const result = await rejectVerifyReferenceAction({
      referenceId: current.referenceId,
      userId: current.userId,
      reason
    });
    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to reject reference.");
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
  const refereeName = `${current.refereeTitle} ${current.refereeFirstName} ${current.refereeLastName}`.trim();
  const responderName = `${current.responseTitle} ${current.responseFirstName} ${current.responseLastName}`.trim();
  const addressParts = [current.address1, current.address2, current.town, current.county, current.postcode].filter(
    (value) => value.trim().length > 0
  );

  return (
    <div className="space-y-5">
      <p className="text-sm font-medium text-[#1c4966]">
        User #{current.userId} - Reference #{current.referenceId}
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
          <p className="text-sm font-semibold text-[#1c4966]">Requested referee</p>
          <p className="text-sm text-[#1c4966]">{refereeName}</p>
          <p className="text-sm text-muted-foreground">{current.refereeEmail}</p>
        </div>

        <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
          <p className="text-sm font-semibold text-[#1c4966]">Submitted response</p>
          <p className="text-sm text-[#1c4966]">{responderName}</p>
          <p className="text-sm text-muted-foreground">
            {current.submittedDate ? `Submitted on ${current.submittedDate}` : "Submission date unavailable"}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <DetailItem label="Phone" value={current.phone} />
        <DetailItem label="Relationship" value={current.relationshipLabel} />
        <DetailItem label="Known for" value={current.howLongLabel} />
        <DetailItem label="Trustworthy" value={current.trustworthyLabel} />
        <DetailItem label="Reliable" value={current.reliableLabel} />
        <DetailItem label="Timekeeping" value={current.timekeepingLabel} />
        <DetailItem label="Seen them teach" value={current.taughtBeforeLabel} />
        <DetailItem label="Recommend lessons" value={current.lessonsLabel} />
        <DetailItem label="Overall recommendation" value={current.favourableLabel} />
        <DetailItem label="Safeguarding confidence" value={current.safeguardingLabel} />
        <DetailItem label="Address" value={addressParts.join(", ")} />
      </div>

      <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <p className="text-sm font-semibold text-[#1c4966]">Comments</p>
        <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{current.comment}</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reference-reject-reason">Reject reason</Label>
        <Textarea
          id="reference-reject-reason"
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
