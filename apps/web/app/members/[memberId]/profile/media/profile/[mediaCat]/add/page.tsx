export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { MediaProfileAddClient } from "@/components/member/profile/media-profile-add-client";
import {
  MEDIA_CATEGORY_SLOT_LIMITS,
  PROFILE_MEDIA_CAT_SEGMENTS,
  mediaCategory,
  mediaType
} from "@/lib/member/media-constants";
import { requireProfileMediaRouteAccess } from "@/lib/member/media-route-guard";
import { getMediaProfileRows } from "@/lib/member/media-service";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";

type MediaProfileAddPageProps = {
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

function getProfileAddCopy(mediaCatId: number): { title: string; description: string; dragDropText: string } {
  if (mediaCatId === mediaCategory.TUTOR_VIDEO) {
    return {
      title: "Profile Video Upload",
      description: "Upload a short video to introduce yourself to potential students and parents.",
      dragDropText: "Drag and drop a video here, or click to choose a file"
    };
  }

  return {
    title: "Profile Photo Upload",
    description: "Upload a photo of yourself and adjust it before saving.",
    dragDropText: "Drag and drop a photo here, or click to choose a file"
  };
}

export default async function MediaProfileAddPage({ params, searchParams }: MediaProfileAddPageProps) {
  const { memberId, mediaCat } = await params;
  const resolvedSearchParams = await searchParams;

  const mediaCatSegment = mediaCat as keyof typeof PROFILE_MEDIA_CAT_SEGMENTS;
  const mediaCatId = PROFILE_MEDIA_CAT_SEGMENTS[mediaCatSegment];
  if (!mediaCatId) {
    notFound();
  }

  const { userId } = await requireProfileMediaRouteAccess(memberId, mediaCatId);

  const mediaTypeId =
    mediaCatId === mediaCategory.PROFILE_PHOTO ? mediaType.PROFILE_PHOTO : mediaType.PROFILE_VIDEO;
  const slotLimit = MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId];
  const rows = await getMediaProfileRows(userId, mediaTypeId, mediaCatId);

  if (slotLimit !== null && rows.length >= slotLimit) {
    redirect(memberActivityCenterRoute(userId));
  }

  const pageCopy = getProfileAddCopy(mediaCatId);

  return (
    <MediaProfileAddClient
      memberId={userId}
      mediaCatSegment={mediaCatSegment}
      mediaCatId={mediaCatId}
      mediaTypeId={mediaTypeId}
      slotLimit={slotLimit}
      title={pageCopy.title}
      description={pageCopy.description}
      dragDropText={pageCopy.dragDropText}
      returnTo={readSearchParamValue(resolvedSearchParams.returnTo)}
    />
  );
}
