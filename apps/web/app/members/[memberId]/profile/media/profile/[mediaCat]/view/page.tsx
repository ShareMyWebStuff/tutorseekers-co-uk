export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";

import { MediaProfileViewClient } from "@/components/member/profile/media-profile-view-client";
import {
  MEDIA_CATEGORY_SLOT_LIMITS,
  PROFILE_MEDIA_CAT_SEGMENTS,
  mediaCategory,
  mediaType
} from "@/lib/member/media-constants";
import { requireProfileMediaRouteAccess } from "@/lib/member/media-route-guard";
import type { MemberProfileMediaProfileSegment } from "@/lib/member/profile-routes";
import {
  getActiveProfileMediaIds,
  getMediaProfileRows
} from "@/lib/member/media-service";

type MediaProfilePageProps = {
  params: Promise<{ memberId: string; mediaCat: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParamValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "string" && item.trim().length > 0);
    return first ? first.trim() : null;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
}

export default async function MediaProfilePage({ params, searchParams }: MediaProfilePageProps) {
  const { memberId, mediaCat } = await params;
  const resolvedSearchParams = await searchParams;

  const mediaCatId = PROFILE_MEDIA_CAT_SEGMENTS[mediaCat as keyof typeof PROFILE_MEDIA_CAT_SEGMENTS];
  if (!mediaCatId) {
    notFound();
  }

  const { userId } = await requireProfileMediaRouteAccess(memberId, mediaCatId);

  const mediaTypeId =
    mediaCatId === mediaCategory.PROFILE_PHOTO ? mediaType.PROFILE_PHOTO : mediaType.PROFILE_VIDEO;
  const slotLimit = MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId];

  const [rows, active] = await Promise.all([
    getMediaProfileRows(userId, mediaTypeId, mediaCatId),
    getActiveProfileMediaIds(userId)
  ]);

  return (
    <MediaProfileViewClient
      memberId={userId}
      mediaCatSegment={mediaCat as MemberProfileMediaProfileSegment}
      title={mediaCatId === mediaCategory.PROFILE_PHOTO ? "Profile Photos" : "Profile Videos"}
      description={
        mediaCatId === mediaCategory.PROFILE_PHOTO
          ? "Uploaded photos can appear on your public profile and alongside comments."
          : "Uploaded videos help you introduce yourself to students and parents."
      }
      mediaCatId={mediaCatId}
      mediaTypeId={mediaTypeId}
      slotLimit={slotLimit}
      initialRows={rows}
      activeMediaId={
        mediaCatId === mediaCategory.PROFILE_PHOTO ? active.photoMediaId : active.videoMediaId
      }
      successMessage={
        readSearchParamValue(resolvedSearchParams.uploaded) === "1"
          ? mediaCatId === mediaCategory.PROFILE_PHOTO
            ? "Profile photo uploaded."
            : "Profile video uploaded."
          : null
      }
      returnTo={readSearchParamValue(resolvedSearchParams.returnTo)}
    />
  );
}
