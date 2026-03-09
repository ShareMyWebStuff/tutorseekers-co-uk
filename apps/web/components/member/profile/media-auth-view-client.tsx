"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FaCheckCircle, FaTrash } from "react-icons/fa";

import { mediaAuthDelete, mediaAuthGet } from "@/lib/member/media-actions";
import {
  MEDIA_TYPE_LABELS,
  mediaCategory,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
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

type MediaAuthViewClientProps = {
  title: string;
  description: string;
  mediaCatId: MediaCategoryId;
  slotLimit: number | null;
  initialRows: MediaAuthRecord[];
  addRoute: string;
  backHref?: string;
};

type MediaAuthRecord = {
  mediaId: number;
  userId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotNo: number;
  fileSuffix: string;
  issCtryId: number | null;
  dbsNo: string | null;
  issueExpiryDt: string | null;
  status: string;
  verifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
};

export function MediaAuthViewClient({
  title,
  description,
  mediaCatId,
  slotLimit,
  initialRows,
  addRoute,
  backHref
}: MediaAuthViewClientProps) {
  const router = useRouter();
  const [rows, setRows] = useState<MediaAuthRecord[]>(initialRows);
  const [previewRow, setPreviewRow] = useState<MediaAuthRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAuthRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canAdd = slotLimit === null ? true : rows.length < slotLimit;

  const drivingLicenceRuleText = useMemo(() => {
    if (
      mediaCatId === mediaCategory.PROOF_OF_ID ||
      mediaCatId === mediaCategory.PROOF_OF_ADDRESS
    ) {
      return "Driving licence can only be uploaded once, either as proof of ID or proof of address.";
    }

    return null;
  }, [mediaCatId]);

  async function reloadRows(): Promise<void> {
    const latest = await mediaAuthGet(mediaCatId);
    setRows(latest.rows);
  }

  function onDeleteConfirm() {
    if (!deleteTarget) {
      return;
    }

    startTransition(() => {
      void (async () => {
        const result = await mediaAuthDelete(deleteTarget.mediaId, mediaCatId);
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
          <CardHeader className="space-y-4">
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            <p className="text-sm text-muted-foreground">{description}</p>
            {drivingLicenceRuleText ? (
              <p className="text-sm text-muted-foreground">{drivingLicenceRuleText}</p>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-5">
            {rows.length === 0 ? (
              <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
                No files uploaded for this category.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rows.map((row) => (
                  <div
                    key={row.mediaId}
                    className="space-y-3 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewRow(row)}
                      className="relative block h-44 w-full overflow-hidden rounded border border-[#d4dce4] bg-white"
                    >
                      <img
                        src={row.previewUrl ?? ""}
                        alt={`Media ${row.mediaId}`}
                        className="h-full w-full object-cover"
                      />
                    </button>

                    <div className="text-xs text-muted-foreground">
                      {MEDIA_TYPE_LABELS[row.mediaTypeId] ?? `Type ${row.mediaTypeId}`}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        disabled={isPending || row.verifiedBy !== null}
                      >
                        <FaTrash className="mr-1 h-3 w-3" />
                        Delete
                      </Button>

                      {row.verifiedBy !== null ? (
                        <Badge variant="secondary">
                          <FaCheckCircle className="mr-1 h-3 w-3" />
                          Verified
                        </Badge>
                      ) : null}

                      {row.comment ? <Badge variant="warning">Changes requested</Badge> : null}
                    </div>

                    {row.comment ? (
                      <div className="rounded-md border border-[#e6b25c] bg-[#fff6e2] px-3 py-2">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#ad6704]">
                          Review note
                        </p>
                        <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{row.comment}</p>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            {!canAdd ? (
              <p className="text-xs text-muted-foreground">
                Upload limit reached for this media category.
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => (backHref ? router.push(backHref) : router.back())}
                className="w-full sm:w-auto"
              >
                Back
              </Button>
              <Button
                type="button"
                className="w-full sm:ml-auto sm:w-auto"
                onClick={() => router.push(addRoute)}
                disabled={!canAdd}
              >
                Add document
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <Dialog open={previewRow !== null} onOpenChange={(open) => (!open ? setPreviewRow(null) : null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Preview</DialogTitle>
            <DialogDescription>Uploaded media preview</DialogDescription>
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
            <DialogTitle>Delete media</DialogTitle>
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
