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
import { requireTutorMediaRouteAccess } from "@/lib/member/media-route-guard";
import { getMediaProfileRows } from "@/lib/member/media-service";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";

type MediaProfileAddPageProps = {
  params: Promise<{ memberId: string; mediaCat: string }>;
};

function getProfileAddCopy(mediaCatId: number): { title: string; description: string; dragDropText: string } {
  if (mediaCatId === mediaCategory.TUTOR_VIDEO) {
    return {
      title: "Video Upload",
      description:
        "A short video is an excellent way for you to introduce yourself to potential students.\nEither drag a video file to the drag and drop bar below, or click the bar to select an video for your profile.",
      dragDropText:
        "Drag and drop some files here, or click to select files (up to 1 images, max 100MB each)."
    };
  }

  return {
    title: "Profile Photo Upload",
    description:
      'To upload a profile photo. You can either click or drag a photo to the "Click or Drag and Drop" area. This will display the selected photo which you can clip to the required size.\nWhen you are happy with the photo in the "Photo Preview", press Upload which may take a few seconds to save the photo.',
    dragDropText:
      "Drag and drop some files here, or click to select files (up to 1 images, max 8MB each)"
  };
}

export default async function MediaProfileAddPage({ params }: MediaProfileAddPageProps) {
  const { memberId, mediaCat } = await params;
  const { userId } = await requireTutorMediaRouteAccess(memberId);

  const mediaCatSegment = mediaCat as keyof typeof PROFILE_MEDIA_CAT_SEGMENTS;
  const mediaCatId = PROFILE_MEDIA_CAT_SEGMENTS[mediaCatSegment];
  if (!mediaCatId) {
    notFound();
  }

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
      title={pageCopy.title}
      description={pageCopy.description}
      dragDropText={pageCopy.dragDropText}
    />
  );
}
