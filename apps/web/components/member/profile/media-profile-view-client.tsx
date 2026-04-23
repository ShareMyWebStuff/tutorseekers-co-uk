/* eslint-disable @next/next/no-img-element -- uses signed preview URLs returned by the media service */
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  successMessage: string | null;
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
  activeMediaId,
  successMessage
}: MediaProfileViewClientProps) {
  const router = useRouter();
  const [rows, setRows] = useState<MediaProfileRecord[]>(initialRows);
  const [activeId, setActiveId] = useState<number | null>(activeMediaId);
  const [previewRow, setPreviewRow] = useState<MediaProfileRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaProfileRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const canUpload = slotLimit === null ? true : rows.length < slotLimit;
  const isProfilePhoto = mediaTypeId === mediaType.PROFILE_PHOTO;

  const mediaTypeLabel = isProfilePhoto ? "photo" : "video";
  const mediaTypeLabelPlural = isProfilePhoto ? "photos" : "videos";
  const backRoute = memberProfileRoute(memberId);
  const addRoute = membersProfileMediaProfileAddRoute(memberId, mediaCatSegment);

  const activeHelperText = useMemo(() => {
    if (!isProfilePhoto) {
      return "Only one profile video can be active at a time.";
    }

    return "Only one photo can be active on your profile at a time.";
  }, [isProfilePhoto]);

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

        setErrorMessage(null);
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

        setErrorMessage(null);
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
            {isProfilePhoto ? (
              <div className="space-y-3 rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                <p className="text-sm text-[#1c4966]">
                  Upload up to {slotLimit ?? 0} profile photos.
                </p>
                <p className="text-sm text-[#1c4966]">
                  Choose one photo to show on your public tutor profile.
                </p>
                <p className="text-sm text-[#1c4966]">
                  You can add more photos, delete photos, and change which one is active at any
                  time.
                </p>
              </div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{description}</p>
                <p className="text-sm text-muted-foreground">{activeHelperText}</p>
              </>
            )}
          </CardHeader>

          <CardContent className="space-y-5">
            {successMessage ? (
              <Alert variant="success">
                <AlertDescription>{successMessage}</AlertDescription>
              </Alert>
            ) : null}

            {rows.length === 0 ? (
              isProfilePhoto ? (
                <div className="rounded-2xl border border-dashed border-[#c8d6e2] bg-[#f8fafc] p-6 text-center">
                  <h2 className="text-lg font-semibold text-[#1c4966]">No profile photos yet</h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Add a clear photo of yourself so families and students can recognise you on your
                    tutor profile.
                  </p>
                </div>
              ) : (
                <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
                  No {mediaTypeLabelPlural} uploaded yet.
                </p>
              )
            ) : (
              <div className="space-y-4">
                {slotLimit !== null ? (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#1c4966]">
                      You have {rows.length} of {slotLimit} {mediaTypeLabelPlural} uploaded.
                    </p>
                    <p className="text-xs text-muted-foreground">{activeHelperText}</p>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">{activeHelperText}</p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {rows.map((row) => {
                    const isRejected = row.rejectedBy !== null;
                    const isActive = activeId === row.mediaId;
                    const rejectionReason =
                      row.comment?.trim().length
                        ? row.comment.trim()
                        : "Please upload a clearer replacement photo.";

                    return (
                      <div
                        key={row.mediaId}
                        className={`space-y-3 rounded-2xl border p-3 ${
                          isRejected
                            ? "border-error/40 bg-error/5"
                            : "border-[#d4dce4] bg-[#f8fafc]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewRow(row)}
                          className={`relative block h-44 w-full overflow-hidden rounded-xl border bg-white ${
                            isRejected ? "border-error/40" : "border-[#d4dce4]"
                          }`}
                        >
                          {mediaTypeId === mediaType.PROFILE_VIDEO ? (
                            <video
                              src={row.previewUrl ?? undefined}
                              className={`h-full w-full object-cover ${
                                isRejected ? "opacity-75 grayscale-[0.35]" : ""
                              }`}
                              muted
                            />
                          ) : (
                            <img
                              src={row.previewUrl ?? ""}
                              alt={isProfilePhoto ? `Profile photo ${row.slotNo}` : `Media ${row.mediaId}`}
                              className={`h-full w-full object-cover ${
                                isRejected ? "opacity-75 grayscale-[0.35]" : ""
                              }`}
                            />
                          )}
                        </button>

                        <div className="flex flex-wrap items-center gap-2">
                          {isActive ? (
                            <Badge variant="secondary">
                              {isProfilePhoto ? "Active photo" : "Active video"}
                            </Badge>
                          ) : null}
                          {isRejected ? <Badge variant="destructive">Rejected</Badge> : null}
                        </div>

                        {isRejected ? (
                          <Alert variant="destructive">
                            <AlertTitle>Rejected</AlertTitle>
                            <AlertDescription>
                              <p>Reason: {rejectionReason}</p>
                            </AlertDescription>
                          </Alert>
                        ) : null}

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

                          {!isRejected && !isActive ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onSetActive(row.mediaId)}
                              disabled={isPending}
                            >
                              <FaCheckCircle className="mr-1 h-3 w-3" />
                              Set active
                            </Button>
                          ) : null}
                        </div>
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

            {!canUpload ? (
              <p className="text-xs text-muted-foreground">
                {slotLimit !== null
                  ? `You have reached the limit of ${slotLimit} ${mediaTypeLabelPlural}.`
                  : "Upload limit reached for this media category."}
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
            <DialogTitle>Delete {mediaTypeLabel}</DialogTitle>
            <DialogDescription>
              {deleteTarget && activeId === deleteTarget.mediaId
                ? `This will remove your current active ${mediaTypeLabel} from your profile. This action cannot be undone.`
                : "This action cannot be undone."}
            </DialogDescription>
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
