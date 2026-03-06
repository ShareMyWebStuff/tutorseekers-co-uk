"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FaPencilAlt, FaTrash } from "react-icons/fa";

import { deleteQualificationForSession } from "@/lib/member/qualification-actions";
import type { ProfileQualificationRecord } from "@/lib/member/qualification-data";
import { memberProfileExamsRoute } from "@/lib/member/profile-routes";
import { EmptyState } from "@/components/member/profile/empty-state";
import { SectionCard } from "@/components/member/profile/section-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

type QualificationsSectionCardProps = {
  userId: number;
  qualifications: ProfileQualificationRecord[];
};

export function QualificationsSectionCard({
  userId,
  qualifications
}: QualificationsSectionCardProps) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<ProfileQualificationRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onDeleteConfirm(): void {
    if (!deleteTarget?.certificateId) {
      return;
    }

    startTransition(() => {
      void (async () => {
        const result = await deleteQualificationForSession(deleteTarget.certificateId!);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setDeleteTarget(null);
        setErrorMessage(null);
        router.refresh();
      })();
    });
  }

  return (
    <SectionCard title="Qualifications" actionLabel="Add" actionHref={memberProfileExamsRoute(userId)}>
      {qualifications.length === 0 ? (
        <EmptyState message="No qualifications entered." />
      ) : (
        <div className="space-y-3">
          {qualifications.map((qualification) => {
            const hasComment =
              typeof qualification.comment === "string" && qualification.comment.trim().length > 0;
            const showRejectedBadge = hasComment;
            const showVerifiedBadge = qualification.verifiedBy !== null && !hasComment;
            const showPendingBadge = qualification.verifiedBy === null && !hasComment;

            return (
              <div
                key={`${qualification.certificateId ?? "no-id"}-${qualification.institute}-${qualification.level}-${qualification.certificateYear}`}
                className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#1c4966]">{qualification.institute}</p>
                      {showRejectedBadge ? <Badge variant="destructive">Rejected</Badge> : null}
                      {showVerifiedBadge ? <Badge variant="success">Verified</Badge> : null}
                      {showPendingBadge ? <Badge variant="secondary">Pending verified</Badge> : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {qualification.level} - {qualification.certificateYear}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasComment && qualification.certificateId ? (
                      <Button asChild size="sm" variant="outline">
                        <Link href={memberProfileExamsRoute(userId, qualification.certificateId)}>
                          <FaPencilAlt className="mr-2 h-3 w-3" />
                          Edit
                        </Link>
                      </Button>
                    ) : null}

                    {qualification.certificateId ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteTarget(qualification)}
                        disabled={isPending}
                      >
                        <FaTrash className="mr-2 h-3 w-3" />
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>

                {hasComment ? (
                  <p className="mt-3 text-sm text-[#b02020]">{qualification.comment}</p>
                ) : null}

                {showVerifiedBadge && qualification.exams.length > 0 ? (
                  <div className="mt-3 space-y-1 rounded-md border border-[#d4dce4] bg-white p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#1c4966]">Exams</p>
                    <ul className="space-y-1">
                      {qualification.exams.map((exam) => (
                        <li
                          key={`${exam.subject}-${exam.grade}`}
                          className="text-sm text-[#1c4966]"
                        >
                          {exam.subject}: {exam.grade}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete certificate</DialogTitle>
            <DialogDescription>
              Do you want to delete the certificate and exams?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={onDeleteConfirm}
              disabled={isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SectionCard>
  );
}
