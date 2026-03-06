export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";

import { MediaProfileViewClient } from "@/components/member/profile/media-profile-view-client";
import {
  PROFILE_MEDIA_CAT_SEGMENTS,
  mediaCategory,
  mediaType
} from "@/lib/member/media-constants";
import { requireTutorMediaRouteAccess } from "@/lib/member/media-route-guard";
import type { MemberProfileMediaProfileSegment } from "@/lib/member/profile-routes";
import {
  getActiveProfileMediaIds,
  getMediaProfileRows
} from "@/lib/member/media-service";

type MediaProfilePageProps = {
  params: Promise<{ memberId: string; mediaCat: string }>;
};

export default async function MediaProfilePage({ params }: MediaProfilePageProps) {
  const { memberId, mediaCat } = await params;
  const { userId } = await requireTutorMediaRouteAccess(memberId);

  const mediaCatId = PROFILE_MEDIA_CAT_SEGMENTS[mediaCat as keyof typeof PROFILE_MEDIA_CAT_SEGMENTS];
  if (!mediaCatId) {
    notFound();
  }

  const mediaTypeId =
    mediaCatId === mediaCategory.PROFILE_PHOTO ? mediaType.PROFILE_PHOTO : mediaType.PROFILE_VIDEO;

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
      slotLimit={mediaCatId === mediaCategory.PROFILE_PHOTO ? 5 : 2}
      initialRows={rows}
      activeMediaId={
        mediaCatId === mediaCategory.PROFILE_PHOTO ? active.photoMediaId : active.videoMediaId
      }
    />
  );
}
