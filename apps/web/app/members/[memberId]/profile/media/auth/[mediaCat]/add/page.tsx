export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { MediaAuthAddClient } from "@/components/member/profile/media-auth-add-client";
import {
  AUTH_MEDIA_CAT_SEGMENTS,
  MEDIA_CATEGORY_SLOT_LIMITS,
  mediaCategory
} from "@/lib/member/media-constants";
import { requireTutorMediaRouteAccess } from "@/lib/member/media-route-guard";
import { getGeoCountryOptions, getMediaAuthRows } from "@/lib/member/media-service";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";

type MediaAuthAddPageProps = {
  params: Promise<{ memberId: string; mediaCat: string }>;
};

function getAuthAddCopy(mediaCatId: number): { title: string; description: string; dragDropText: string } {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return {
      title: "ID Upload",
      description:
        "To verify your identification you will need to upload one of the specified document types shown below on the dropdown. You can only use your driving licence once, either to verify your photo ID or proof of address.\nOne of the checks if to verify your photo id against a recent photo.\nTo upload your photo identification. Please select the type of document you want to upload, use the drag and drop to select the document, then press the upload button.",
      dragDropText:
        "Drag and drop some files here, or click to select files (up to 1 images, max 8MB each)"
    };
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return {
      title: "Address Upload",
      description:
        "To verify your proof of address you will need to upload one of the specified document types shown below on the dropdown. You can only use your driving licence once, either to verify your photo ID or proof of address.\nTo upload your proof of address. Please select the type of document you want to upload, use the drag and drop to select the document, then press the upload button.",
      dragDropText:
        "Drag and drop some files here, or click to select files (up to 1 images, max 8MB each)"
    };
  }

  if (mediaCatId === mediaCategory.DBS) {
    return {
      title: "DBS Upload",
      description:
        "To verify your enhanced DBS you will need to upload the document. Our team will check the DBS and set it to verified. Tutors with a verified DBS are more likely to be selected.\nEither drag a file to the drag and drop bar below, or click the bar to select an image of your DBS.",
      dragDropText:
        "Drag and drop some files here, or click to select files (up to 1 images, max 8MB each)"
    };
  }

  return {
    title: "Authentication Photo Upload",
    description:
      'To authenticate your profile we need to see a photo uploaded of you with following text below written on a piece of paper "Tutorseekers 22/05/2025" where the date is the current date. This will be compared to your photo ID.\nEither drag a file to the drag and drop bar below, or click the bar to select aa photo to upload.',
    dragDropText:
      "Drag and drop some files here, or click to select files (up to 1 images, max 8MB each)"
  };
}

export default async function MediaAuthAddPage({ params }: MediaAuthAddPageProps) {
  const { memberId, mediaCat } = await params;
  const { userId } = await requireTutorMediaRouteAccess(memberId);

  const mediaCatSegment = mediaCat as keyof typeof AUTH_MEDIA_CAT_SEGMENTS;
  const mediaCatId = AUTH_MEDIA_CAT_SEGMENTS[mediaCatSegment];
  if (!mediaCatId) {
    notFound();
  }

  const [mediaRows, countries] = await Promise.all([
    getMediaAuthRows(userId, mediaCatId),
    getGeoCountryOptions()
  ]);

  const slotLimit = MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId];
  if (slotLimit !== null && mediaRows.rows.length >= slotLimit) {
    redirect(memberActivityCenterRoute(userId));
  }

  const pageCopy = getAuthAddCopy(mediaCatId);

  return (
    <MediaAuthAddClient
      memberId={userId}
      mediaCatSegment={mediaCatSegment}
      mediaCatId={mediaCatId}
      title={pageCopy.title}
      description={pageCopy.description}
      dragDropText={pageCopy.dragDropText}
      blockedMediaTypeId={mediaRows.blockedMediaTypeId}
      countries={countries}
    />
  );
}
