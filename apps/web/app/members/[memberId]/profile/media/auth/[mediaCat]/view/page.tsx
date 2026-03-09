export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { MediaAuthViewClient } from "@/components/member/profile/media-auth-view-client";
import { getAuthMediaPageCopy } from "@/lib/member/auth-media-page-copy";
import {
  AUTH_MEDIA_CAT_SEGMENTS,
  mediaCategory,
} from "@/lib/member/media-constants";
import { requireTutorMediaRouteAccess } from "@/lib/member/media-route-guard";
import type { MemberProfileMediaAuthSegment } from "@/lib/member/profile-routes";
import {
  memberProfileMediaOverviewRoute,
  memberVerificationReferencesRoute,
  membersProfileMediaAuthAddRoute
} from "@/lib/member/profile-routes";
import { getMediaAuthRows } from "@/lib/member/media-service";

type MediaAuthPageProps = {
  params: Promise<{ memberId: string; mediaCat: string }>;
};

export default async function MediaAuthPage({ params }: MediaAuthPageProps) {
  const { memberId, mediaCat } = await params;
  const { userId } = await requireTutorMediaRouteAccess(memberId);

  const mediaCatId = AUTH_MEDIA_CAT_SEGMENTS[mediaCat as keyof typeof AUTH_MEDIA_CAT_SEGMENTS];
  if (!mediaCatId) {
    notFound();
  }
  if (mediaCatId === mediaCategory.REFERENCES) {
    redirect(memberVerificationReferencesRoute(userId));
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
      addRoute={membersProfileMediaAuthAddRoute(userId, mediaCat as MemberProfileMediaAuthSegment)}
      backHref={memberProfileMediaOverviewRoute(userId)}
    />
  );
}
