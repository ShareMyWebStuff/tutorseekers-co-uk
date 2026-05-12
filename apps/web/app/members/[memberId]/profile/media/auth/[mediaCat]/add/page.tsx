export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { DbsCertificateUploadClient } from "@/components/member/profile/dbs-certificate-upload-client";
import { MediaAuthAddClient } from "@/components/member/profile/media-auth-add-client";
import { getAuthMediaAddCopy } from "@/lib/member/auth-media-page-copy";
import {
  AUTH_MEDIA_CAT_SEGMENTS,
  MEDIA_CATEGORY_SLOT_LIMITS,
  mediaCategory,
} from "@/lib/member/media-constants";
import { requireTutorMediaRouteAccess } from "@/lib/member/media-route-guard";
import { getGeoCountryOptions, getMediaAuthRows } from "@/lib/member/media-service";
import {
  membersProfileMediaAuthViewRoute,
  memberProfileMediaOverviewRoute,
  memberVerificationReferencesRoute
} from "@/lib/member/profile-routes";

type MediaAuthAddPageProps = {
  params: Promise<{ memberId: string; mediaCat: string }>;
};

export default async function MediaAuthAddPage({ params }: MediaAuthAddPageProps) {
  const { memberId, mediaCat } = await params;
  const { userId } = await requireTutorMediaRouteAccess(memberId);

  const mediaCatSegment = mediaCat as keyof typeof AUTH_MEDIA_CAT_SEGMENTS;
  const mediaCatId = AUTH_MEDIA_CAT_SEGMENTS[mediaCatSegment];
  if (!mediaCatId) {
    notFound();
  }
  if (mediaCatId === mediaCategory.REFERENCES) {
    redirect(memberVerificationReferencesRoute(userId));
  }

  if (mediaCatId === mediaCategory.DBS) {
    return (
      <DbsCertificateUploadClient
        viewRoute={membersProfileMediaAuthViewRoute(userId, mediaCatSegment)}
      />
    );
  }

  const [mediaRows, countries] = await Promise.all([
    getMediaAuthRows(userId, mediaCatId),
    getGeoCountryOptions()
  ]);

  const slotLimit = MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId];
  if (slotLimit !== null && mediaRows.rows.length >= slotLimit) {
    redirect(memberProfileMediaOverviewRoute(userId));
  }

  const pageCopy = getAuthMediaAddCopy(mediaCatId);

  return (
    <MediaAuthAddClient
      mediaCatId={mediaCatId}
      title={pageCopy.title}
      description={pageCopy.description}
      dragDropText={pageCopy.dragDropText}
      blockedMediaTypeId={mediaRows.blockedMediaTypeId}
      countries={countries}
      viewRoute={membersProfileMediaAuthViewRoute(userId, mediaCatSegment)}
    />
  );
}
