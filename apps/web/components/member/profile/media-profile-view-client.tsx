"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FaCheckCircle, FaTrash } from "react-icons/fa";

import {
  mediaPhotoDelete,
  mediaPhotoSetActive,
  mediaProfileGet
} from "@/lib/member/media-actions";
import {
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import {
  memberProfileRoute,
  membersProfileMediaProfileAddRoute,
  type MemberProfileMediaProfileSegment
} from "@/lib/member/profile-routes";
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

type MediaProfileViewClientProps = {
  memberId: number;
  mediaCatSegment: MemberProfileMediaProfileSegment;
  title: string;
  description: string;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotLimit: number | null;
  initialRows: MediaProfileRecord[];
  activeMediaId: number | null;
};

type MediaProfileRecord = {
  mediaId: number;
  userId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotNo: number;
  fileSuffix: string;
  status: string;
  verifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
};

export function MediaProfileViewClient({
  memberId,
  mediaCatSegment,
  title,
  description,
  mediaCatId,
  mediaTypeId,
  slotLimit,
  initialRows,
  activeMediaId
}: MediaProfileViewClientProps) {
  const router = useRouter();
  const [rows, setRows] = useState<MediaProfileRecord[]>(initialRows);
  const [activeId, setActiveId] = useState<number | null>(activeMediaId);
  const [previewRow, setPreviewRow] = useState<MediaProfileRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaProfileRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const canUpload = slotLimit === null ? true : rows.length < slotLimit;

  const mediaTypeLabel = mediaTypeId === mediaType.PROFILE_VIDEO ? "video" : "photo";
  const backRoute = memberProfileRoute(memberId);
  const addRoute = membersProfileMediaProfileAddRoute(memberId, mediaCatSegment);

  const activeHelperText = useMemo(() => {
    if (mediaTypeId === mediaType.PROFILE_VIDEO) {
      return "Only one profile video can be active at a time.";
    }

    return "Only one profile photo can be active at a time.";
  }, [mediaTypeId]);

  async function reloadRows(): Promise<void> {
    const latest = await mediaProfileGet(mediaTypeId, mediaCatId);
    setRows(latest);
  }

  function onDeleteConfirm() {
    if (!deleteTarget) {
      return;
    }

    startTransition(() => {
      void (async () => {
        const result = await mediaPhotoDelete(deleteTarget.mediaId, mediaCatId);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        if (activeId === deleteTarget.mediaId) {
          setActiveId(null);
        }

        setDeleteTarget(null);
        await reloadRows();
      })();
    });
  }

  function onSetActive(mediaId: number) {
    startTransition(() => {
      void (async () => {
        const result = await mediaPhotoSetActive(mediaId, mediaTypeId);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setActiveId(mediaId);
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
            <p className="text-sm text-muted-foreground">{activeHelperText}</p>
          </CardHeader>

          <CardContent className="space-y-5">
            {rows.length === 0 ? (
              <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
                No {mediaTypeLabel}s uploaded yet.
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
                      {mediaTypeId === mediaType.PROFILE_VIDEO ? (
                        <video
                          src={row.previewUrl ?? undefined}
                          className="h-full w-full object-cover"
                          muted
                        />
                      ) : (
                        <img
                          src={row.previewUrl ?? ""}
                          alt={`Media ${row.mediaId}`}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        disabled={isPending}
                      >
                        <FaTrash className="mr-1 h-3 w-3" />
                        Delete
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onSetActive(row.mediaId)}
                        disabled={isPending}
                      >
                        <FaCheckCircle className="mr-1 h-3 w-3" />
                        Set active
                      </Button>

                      {row.verifiedBy !== null ? <Badge variant="secondary">Verified</Badge> : null}

                      {row.comment ? <Badge variant="warning">Changes requested</Badge> : null}

                      {activeId === row.mediaId ? (
                        <Badge variant="secondary">Active</Badge>
                      ) : null}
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

            {!canUpload ? (
              <p className="text-xs text-muted-foreground">
                Upload limit reached for this media category.
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(backRoute)}
                className="w-full sm:w-auto"
              >
                Back
              </Button>
              <Button
                type="button"
                className="w-full sm:ml-auto sm:w-auto"
                onClick={() => router.push(addRoute)}
                disabled={!canUpload}
              >
                Add {mediaTypeLabel}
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
            mediaTypeId === mediaType.PROFILE_VIDEO ? (
              <video src={previewRow.previewUrl ?? undefined} controls className="max-h-[70vh] w-full" />
            ) : (
              <img
                src={previewRow.previewUrl ?? ""}
                alt={`Preview ${previewRow.mediaId}`}
                className="max-h-[70vh] w-full object-contain"
              />
            )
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
