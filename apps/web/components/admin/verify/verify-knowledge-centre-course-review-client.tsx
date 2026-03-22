"use client";

import { useState, useTransition } from "react";

import {
  acceptVerifyKnowledgeCentreCourseAction,
  rejectVerifyKnowledgeCentreCourseAction
} from "@/lib/admin/verify-actions";
import type { AdminVerifyKnowledgeCentreCourseItem } from "@/lib/admin/verify-models";
import { VerifyActionBar } from "@/components/admin/verify/verify-action-bar";
import { useVerifyQueue } from "@/components/admin/verify/use-verify-queue";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type VerifyKnowledgeCentreCourseReviewClientProps = {
  initialItems: AdminVerifyKnowledgeCentreCourseItem[];
};

function getVisibilityLabel(value: string): string {
  return value === "S" ? "Subscriber only" : "Public / free";
}

export function VerifyKnowledgeCentreCourseReviewClient({
  initialItems
}: VerifyKnowledgeCentreCourseReviewClientProps) {
  const queue = useVerifyQueue(initialItems);
  const [rejectReason, setRejectReason] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function runAccept() {
    const current = queue.currentItem;
    if (!current) {
      return;
    }

    const result = await acceptVerifyKnowledgeCentreCourseAction({
      courseId: current.courseId
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to approve course.");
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

    const result = await rejectVerifyKnowledgeCentreCourseAction({
      courseId: current.courseId,
      reason
    });

    if (!result.ok) {
      setErrorMessage(result.message ?? "Unable to reject course.");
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
      <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#1c4966]">
              Course #{current.courseId} • Creator #{current.createdByUserId}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{current.subjectLabel}</Badge>
              <Badge variant={current.visibilityScope === "S" ? "warning" : "success"}>
                {getVisibilityLabel(current.visibilityScope)}
              </Badge>
              {current.submittedDate ? (
                <Badge variant="secondary">Submitted {current.submittedDate}</Badge>
              ) : null}
            </div>
          </div>

          <div className="text-right text-sm text-muted-foreground">
            <p>{current.numberOfBlogsContained} linked blog{current.numberOfBlogsContained === 1 ? "" : "s"}</p>
          </div>
        </div>
      </div>

      {current.headerImagePreviewUrl ? (
        <img
          src={current.headerImagePreviewUrl}
          alt={current.title}
          className="max-h-[55vh] w-full rounded-md border border-[#d4dce4] object-cover"
        />
      ) : (
        <div className="flex min-h-[220px] items-center justify-center rounded-md border border-dashed border-[#d4dce4] bg-[#f8fafc] text-sm text-muted-foreground">
          No header image selected.
        </div>
      )}

      <div className="space-y-4 rounded-md border border-[#d4dce4] bg-white p-5">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-[#1c4966]">{current.title}</h2>
          <p className="whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
            {current.shortDescription}
          </p>
        </div>

        {current.levelLabels.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Levels
            </p>
            <div className="flex flex-wrap gap-2">
              {current.levelLabels.map((label) => (
                <Badge key={`${current.courseId}-${label}`} variant="secondary">
                  {label}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}

        {current.tags.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Tags
            </p>
            <div className="flex flex-wrap gap-2">
              {current.tags.map((tag) => (
                <Badge key={`${current.courseId}-tag-${tag}`} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="knowledge-course-reject-reason">Reject reason</Label>
        <Textarea
          id="knowledge-course-reject-reason"
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          rows={4}
          maxLength={1000}
          placeholder="Explain what needs to change before this course can be approved."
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
