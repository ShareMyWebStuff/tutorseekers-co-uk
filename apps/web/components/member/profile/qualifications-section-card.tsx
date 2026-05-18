"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition } from "react";
import { AlertCircle, CheckCircle2, Clock3, GraduationCap, Pencil, Trash2 } from "lucide-react";

import { deleteQualificationForSession } from "@/lib/member/qualification-actions";
import type { ProfileQualificationRecord } from "@/lib/member/qualification-data";
import { memberProfileExamsRoute } from "@/lib/member/profile-routes";
import { EmptyState } from "@/components/member/profile/empty-state";
import { SectionCard } from "@/components/member/profile/section-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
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

function getQualificationStatus(qualification: ProfileQualificationRecord): {
  label: string;
  icon: typeof CheckCircle2;
  className: string;
} {
  const hasComment =
    typeof qualification.comment === "string" && qualification.comment.trim().length > 0;

  if (hasComment) {
    return {
      label: "Rejected",
      icon: AlertCircle,
      className: "border-[#f1b6b6] bg-[#fff1f1] text-[#b02020]"
    };
  }

  if (qualification.verifiedBy !== null) {
    return {
      label: "Verified",
      icon: CheckCircle2,
      className: "border-[#bfe8d2] bg-[#e6f7ef] text-[#0f8f61]"
    };
  }

  return {
    label: "Pending",
    icon: Clock3,
    className: "border-[#d4dce4] bg-[#eef4fa] text-[#1c4966]"
  };
}

function formatQualification(qualification: ProfileQualificationRecord): string {
  return `${qualification.level} \u00B7 ${qualification.certificateYear}`;
}

function formatExamResult(exam: { subject: string; grade: string }): string {
  return `${exam.subject}: ${exam.grade}`;
}

function QualificationStatusBadge({ qualification }: { qualification: ProfileQualificationRecord }) {
  const status = getQualificationStatus(qualification);
  const Icon = status.icon;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-semibold ${status.className}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {status.label}
    </span>
  );
}

function QualificationActions({
  userId,
  qualification,
  isPending,
  onDelete
}: {
  userId: number;
  qualification: ProfileQualificationRecord;
  isPending: boolean;
  onDelete: () => void;
}) {
  if (!qualification.certificateId) {
    return null;
  }

  return (
    <div className="flex flex-col items-start gap-2 text-sm font-semibold">
      <Button asChild variant="ghost" className="h-auto px-0 py-1 text-[#0F766E] hover:bg-transparent hover:text-[#0B5F59]">
        <Link href={memberProfileExamsRoute(userId, qualification.certificateId)}>
          <Pencil className="h-4 w-4" />
          Edit
        </Link>
      </Button>
      <Button
        type="button"
        variant="ghost"
        className="h-auto px-0 py-1 text-[#0F766E] hover:bg-transparent hover:text-[#0B5F59]"
        onClick={onDelete}
        disabled={isPending}
      >
        <Trash2 className="h-4 w-4" />
        Delete
      </Button>
    </div>
  );
}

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
    <SectionCard
      title="Qualifications"
      titleIcon={GraduationCap}
      actionLabel="Add"
      actionHref={memberProfileExamsRoute(userId)}
    >
      {qualifications.length === 0 ? (
        <EmptyState message="No qualifications entered." />
      ) : (
        <div>
          <div className="hidden overflow-hidden rounded-lg border border-[#d4dce4] xl:block">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
                <tr>
                  <th className="w-[35%] px-5 py-3 font-semibold">Qualification</th>
                  <th className="w-[27%] px-5 py-3 font-semibold">Results</th>
                  <th className="w-[23%] px-5 py-3 font-semibold">Verified</th>
                  <th className="w-[15%] px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {qualifications.map((qualification) => {
                  const comment = qualification.comment?.trim();
                  const rowKey = `${qualification.certificateId ?? "no-id"}-${qualification.institute}-${qualification.level}-${qualification.certificateYear}`;

                  return (
                    <Fragment key={rowKey}>
                      <tr
                        className="border-t border-[#d4dce4]"
                      >
                        <td className="break-words px-5 py-4 text-[#102F45]">
                          <p className="font-semibold">{qualification.institute}</p>
                          <p className="mt-2 text-[#52677A]">{formatQualification(qualification)}</p>
                        </td>
                        <td className="px-5 py-4 text-[#102F45]">
                          {qualification.exams.length > 0 ? (
                            <ul className="space-y-1">
                              {qualification.exams.map((exam) => (
                                <li key={`${exam.subject}-${exam.grade}`}>{formatExamResult(exam)}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <QualificationStatusBadge qualification={qualification} />
                        </td>
                        <td className="px-5 py-4">
                          <QualificationActions
                            userId={userId}
                            qualification={qualification}
                            isPending={isPending}
                            onDelete={() => setDeleteTarget(qualification)}
                          />
                        </td>
                      </tr>
                      {comment ? (
                        <tr className="border-t border-[#f1d2d2] bg-[#fff8f8]">
                          <td colSpan={4} className="px-5 py-3 text-sm text-[#b02020]">
                            {comment}
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 xl:hidden">
            {qualifications.map((qualification) => {
              const comment = qualification.comment?.trim();

              return (
                <div
                  key={`${qualification.certificateId ?? "no-id"}-${qualification.institute}-${qualification.level}-${qualification.certificateYear}`}
                  className="rounded-lg border border-[#d4dce4] bg-white p-4"
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-[#102F45]">{qualification.institute}</p>
                      <p className="text-sm text-[#1c4966]">{formatQualification(qualification)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <QualificationStatusBadge qualification={qualification} />
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                    <div className="grid gap-3 text-sm md:grid-cols-[120px_minmax(0,1fr)]">
                      <p className="hidden font-semibold text-[#52677A] md:block">Results</p>
                      <div className="text-[#102F45]">
                        {qualification.exams.length > 0 ? (
                          <ul className="space-y-1">
                            {qualification.exams.map((exam) => (
                              <li key={`${exam.subject}-${exam.grade}`}>{formatExamResult(exam)}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </div>
                    </div>

                    <div className="justify-self-end">
                      <QualificationActions
                        userId={userId}
                        qualification={qualification}
                        isPending={isPending}
                        onDelete={() => setDeleteTarget(qualification)}
                      />
                    </div>
                  </div>

                  {comment ? <p className="mt-3 text-sm text-[#b02020]">{comment}</p> : null}

                </div>
              );
            })}
          </div>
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
