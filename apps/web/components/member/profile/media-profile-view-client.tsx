/* eslint-disable @next/next/no-img-element -- uses signed preview URLs returned by the media service */
"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";
import {
  Camera,
  CheckCircle2,
  Clock3,
  MoreHorizontal,
  PlusCircle,
  ShieldCheck,
  Trash2
} from "lucide-react";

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
  returnTo?: string | null;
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
  successMessage,
  returnTo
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
  const mediaTypeTitle = isProfilePhoto ? "Photo" : "Video";
  const mediaTypeTitlePlural = isProfilePhoto ? "Photos" : "Videos";
  const backRoute = returnTo ?? memberProfileRoute(memberId);
  const addRoute = useMemo(() => {
    const baseRoute = membersProfileMediaProfileAddRoute(memberId, mediaCatSegment);
    if (!returnTo) {
      return baseRoute;
    }

    return `${baseRoute}?returnTo=${encodeURIComponent(returnTo)}`;
  }, [mediaCatSegment, memberId, returnTo]);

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

  function onSetActive(mediaId: number | null) {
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
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(backRoute)}
          className="border-[#c8d6e2] bg-white text-[#1c4966]"
        >
          <FaArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-4">
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            <div className="space-y-2 rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <p className="text-sm text-[#1c4966]">1. Upload a {mediaTypeLabel} of yourself.</p>
              <p className="text-sm text-[#1c4966]">
                2. Choose one {mediaTypeLabel} to show on your public profile.
              </p>
              <p className="text-sm text-[#1c4966]">
                3. You can add up to {slotLimit ?? "multiple"} {mediaTypeLabelPlural}, delete {mediaTypeLabelPlural}, and change which one is active at any time.
              </p>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {successMessage ? (
              <Alert variant="success">
                <AlertDescription>{successMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-1">
              <p className="text-base font-semibold text-[#102F45]">
                You have {rows.length} of {slotLimit ?? rows.length} {mediaTypeLabelPlural} uploaded.
              </p>
              <p className="text-sm text-[#52677A]">{activeHelperText}</p>
            </div>

            {rows.length === 0 && !canUpload ? (
              <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
                No {mediaTypeLabelPlural} uploaded yet.
              </p>
            ) : null}

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {rows.map((row) => {
                const isRejected = row.rejectedBy !== null;
                const isActive = activeId === row.mediaId;
                const isVerified = row.status === "V" && row.verifiedBy !== null;
                const isAwaitingVerification = !isRejected && !isVerified;
                const rejectionReason =
                  row.comment?.trim().length
                    ? row.comment.trim()
                    : `Please upload a clearer replacement ${mediaTypeLabel}.`;

                return (
                  <article
                    key={row.mediaId}
                    className={`overflow-hidden rounded-xl border bg-white p-3 shadow-sm ${
                      isRejected ? "border-error/40" : "border-[#D9E2EC]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewRow(row)}
                      className="relative block h-56 w-full overflow-hidden rounded-lg bg-[#EEF4FA]"
                    >
                      {isProfilePhoto ? (
                        <img
                          src={row.previewUrl ?? ""}
                          alt={`Profile photo ${row.slotNo}`}
                          className={`h-full w-full object-cover ${isRejected ? "opacity-75 grayscale-[0.35]" : ""}`}
                        />
                      ) : (
                        <video
                          src={row.previewUrl ?? undefined}
                          className={`h-full w-full object-cover ${isRejected ? "opacity-75 grayscale-[0.35]" : ""}`}
                          muted
                        />
                      )}

                      {isAwaitingVerification ? (
                        <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-md border border-[#F5C56F] bg-[#FFF6D8] px-3 py-2 text-sm font-semibold text-[#102F45] shadow-sm">
                          <Clock3 className="h-4 w-4 text-[#C98000]" aria-hidden="true" />
                          Awaiting admin verification
                        </span>
                      ) : null}

                      {isActive && isVerified ? (
                        <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-md border border-[#B7E3DC] bg-[#E6F4F1] px-3 py-2 text-sm font-semibold text-[#0F766E] shadow-sm">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Active {mediaTypeLabel}
                        </span>
                      ) : null}

                      <span className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#52677A] shadow-sm">
                        <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </button>

                    {isRejected ? (
                      <Alert variant="destructive" className="mt-3">
                        <AlertTitle>Rejected</AlertTitle>
                        <AlertDescription>
                          <p>Reason: {rejectionReason}</p>
                        </AlertDescription>
                      </Alert>
                    ) : null}

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDeleteTarget(row)}
                        disabled={isPending}
                        className="h-12 border-[#C8D6E2] bg-white text-[#0F9F8F]"
                      >
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                        Delete
                      </Button>

                      <Button
                        type="button"
                        onClick={() => onSetActive(isActive ? null : row.mediaId)}
                        disabled={isPending || isRejected || !isVerified}
                        className={
                          isVerified && !isRejected
                            ? "h-12"
                            : "h-12 border border-[#E3E8EE] bg-[#F1F3F5] text-[#9AAABB] shadow-none hover:bg-[#F1F3F5]"
                        }
                      >
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                        {isActive ? `Hide ${mediaTypeLabel}` : "Set as active"}
                      </Button>
                    </div>
                  </article>
                );
              })}

              {canUpload ? (
                <button
                  type="button"
                  onClick={() => router.push(addRoute)}
                  className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-[#C8D6E2] bg-white p-8 text-center transition hover:border-[#0F9F8F] hover:bg-[#F8FCFC]"
                >
                  <span className="relative flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-[#C8D6E2] text-[#8AA0B4]">
                    <Camera className="h-11 w-11" aria-hidden="true" />
                    <PlusCircle className="absolute right-5 top-5 h-6 w-6 fill-white text-[#F05A28]" aria-hidden="true" />
                  </span>
                  <span className="mt-8 text-2xl font-semibold text-[#102F45]">
                    Add another {mediaTypeLabel}
                  </span>
                  <span className="mt-3 text-lg leading-7 text-[#52677A]">
                    Upload more {mediaTypeLabelPlural}
                    <br />
                    (up to {slotLimit ?? "more"} total)
                  </span>
                </button>
              ) : null}
            </div>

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

            <div className="pt-4">
              <p className="flex items-center gap-3 text-sm text-[#52677A]">
                <ShieldCheck className="h-6 w-6 text-[#0F9F8F]" aria-hidden="true" />
                All profile {mediaTypeLabelPlural} are reviewed by our team to ensure they meet our guidelines.
              </p>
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
