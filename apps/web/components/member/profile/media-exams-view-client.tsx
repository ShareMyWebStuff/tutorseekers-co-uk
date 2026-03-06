"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FaCheckCircle, FaTrash } from "react-icons/fa";

import { mediaExamsDelete, mediaExamsGet } from "@/lib/member/media-actions";
import type { MediaCategoryId, MediaTypeId } from "@/lib/member/media-constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

type MediaExamsViewClientProps = {
  initialRows: MediaExamRecord[];
};

type MediaExamRecord = {
  userId: number;
  institute: string;
  level: string;
  certificateYear: number;
  valid: boolean;
  certificateVerifiedBy: number | null;
  subject: string;
  grade: string;
  mediaId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotNo: number;
  fileSuffix: string;
  mediaStatus: string;
  mediaVerifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
};

export function MediaExamsViewClient({ initialRows }: MediaExamsViewClientProps) {
  const router = useRouter();
  const [rows, setRows] = useState<MediaExamRecord[]>(initialRows);
  const [previewRow, setPreviewRow] = useState<MediaExamRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaExamRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function reloadRows(): Promise<void> {
    const latest = await mediaExamsGet();
    setRows(latest);
  }

  function onDeleteConfirm() {
    if (!deleteTarget) {
      return;
    }

    startTransition(() => {
      void (async () => {
        const result = await mediaExamsDelete(deleteTarget.mediaId, deleteTarget.mediaCatId);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setDeleteTarget(null);
        await reloadRows();
      })();
    });
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-2">
            <CardTitle className="text-2xl text-[#1c4966]">Exam Certificates</CardTitle>
            <p className="text-sm text-muted-foreground">
              View your uploaded certificates and associated exam entries.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            {rows.length === 0 ? (
              <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
                No exam certificates uploaded yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {rows.map((row) => (
                  <div
                    key={`${row.mediaId}-${row.subject}-${row.grade}`}
                    className="space-y-3 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-[#1c4966]">
                        {row.institute} - {row.level} ({row.certificateYear})
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {row.subject}: {row.grade}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="block h-44 w-full overflow-hidden rounded border border-[#d4dce4] bg-white"
                      onClick={() => setPreviewRow(row)}
                    >
                      <img
                        src={row.previewUrl ?? ""}
                        alt={`Exam certificate ${row.mediaId}`}
                        className="h-full w-full object-cover"
                      />
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        disabled={isPending || row.mediaVerifiedBy !== null}
                      >
                        <FaTrash className="mr-1 h-3 w-3" />
                        Delete
                      </Button>

                      {row.mediaVerifiedBy !== null ? (
                        <Badge variant="secondary">
                          <FaCheckCircle className="mr-1 h-3 w-3" />
                          Verified
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex justify-start">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <Dialog open={previewRow !== null} onOpenChange={(open) => (!open ? setPreviewRow(null) : null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Preview</DialogTitle>
            <DialogDescription>Uploaded certificate preview</DialogDescription>
          </DialogHeader>
          {previewRow ? (
            <img
              src={previewRow.previewUrl ?? ""}
              alt={`Preview ${previewRow.mediaId}`}
              className="max-h-[70vh] w-full object-contain"
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete exam certificate</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={onDeleteConfirm} disabled={isPending}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
