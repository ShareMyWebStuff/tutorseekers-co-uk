export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { DbsCertificateViewClient } from "@/components/member/profile/dbs-certificate-view-client";
import { MediaAuthViewClient } from "@/components/member/profile/media-auth-view-client";
import { getAuthMediaPageCopy } from "@/lib/member/auth-media-page-copy";
import { getTutorDbsCertificates } from "@/lib/member/dbs-certificate-service";
import { AUTH_MEDIA_CAT_SEGMENTS, mediaCategory } from "@/lib/member/media-constants";
import { requireTutorVerificationRouteAccess } from "@/lib/member/media-route-guard";
import {
  memberAuthMediaAddRoute,
  memberVerificationReferencesRoute,
  memberVerificationRoute,
  type MemberProfileMediaAuthSegment
} from "@/lib/member/profile-routes";
import { getMediaAuthRows } from "@/lib/member/media-service";

type MemberAuthMediaViewPageProps = {
  params: Promise<{ userId: string; mediaCat: string }>;
};

export default async function MemberAuthMediaViewPage({
  params
}: MemberAuthMediaViewPageProps) {
  const { userId: rawUserId, mediaCat } = await params;
  const { userId } = await requireTutorVerificationRouteAccess(rawUserId);

  const mediaCatSegment = mediaCat as keyof typeof AUTH_MEDIA_CAT_SEGMENTS;
  const mediaCatId = AUTH_MEDIA_CAT_SEGMENTS[mediaCatSegment];
  if (!mediaCatId) {
    notFound();
  }

  if (mediaCatId === mediaCategory.REFERENCES) {
    redirect(memberVerificationReferencesRoute(userId));
  }

  if (mediaCatId === mediaCategory.DBS) {
    const certificates = await getTutorDbsCertificates(userId);
    return (
      <DbsCertificateViewClient
        certificates={certificates}
        addRoute={memberAuthMediaAddRoute(userId, "dbs")}
        backHref={memberVerificationRoute(userId)}
      />
    );
  }

  const pageCopy = getAuthMediaPageCopy(mediaCatId);
  const data = await getMediaAuthRows(userId, mediaCatId);

  return (
    <MediaAuthViewClient
      title={pageCopy.title}
      description={pageCopy.description}
      mediaCatId={mediaCatId}
      slotLimit={pageCopy.slotLimit}
      initialRows={data.rows}
      addRoute={memberAuthMediaAddRoute(userId, mediaCatSegment as MemberProfileMediaAuthSegment)}
      backHref={memberVerificationRoute(userId)}
    />
  );
}
