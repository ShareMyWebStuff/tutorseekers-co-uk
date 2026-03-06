export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";

import { MediaAuthViewClient } from "@/components/member/profile/media-auth-view-client";
import {
  AUTH_MEDIA_CAT_SEGMENTS,
  mediaCategory
} from "@/lib/member/media-constants";
import { requireTutorMediaRouteAccess } from "@/lib/member/media-route-guard";
import type { MemberProfileMediaAuthSegment } from "@/lib/member/profile-routes";
import { getMediaAuthRows } from "@/lib/member/media-service";

type MediaAuthPageProps = {
  params: Promise<{ memberId: string; mediaCat: string }>;
};

function getAuthPageCopy(mediaCatId: number): { title: string; description: string; slotLimit: number } {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return {
      title: "Proof of Identity",
      description:
        "Upload either a passport or driving licence so we can verify your identity.",
      slotLimit: 2
    };
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return {
      title: "Proof of Address",
      description:
        "Upload an accepted document to verify your address. Driving licence can only be used once across ID/address.",
      slotLimit: 2
    };
  }

  if (mediaCatId === mediaCategory.DBS) {
    return {
      title: "DBS",
      description: "Upload your DBS document for verification.",
      slotLimit: 3
    };
  }

  return {
    title: "Authentication Photo",
    description: "Upload an authentication photo for profile verification checks.",
    slotLimit: 1
  };
}

export default async function MediaAuthPage({ params }: MediaAuthPageProps) {
  const { memberId, mediaCat } = await params;
  const { userId } = await requireTutorMediaRouteAccess(memberId);

  const mediaCatId = AUTH_MEDIA_CAT_SEGMENTS[mediaCat as keyof typeof AUTH_MEDIA_CAT_SEGMENTS];
  if (!mediaCatId) {
    notFound();
  }

  const pageCopy = getAuthPageCopy(mediaCatId);
  const data = await getMediaAuthRows(userId, mediaCatId);

  return (
    <MediaAuthViewClient
      memberId={userId}
      mediaCatSegment={mediaCat as MemberProfileMediaAuthSegment}
      title={pageCopy.title}
      description={pageCopy.description}
      mediaCatId={mediaCatId}
      slotLimit={pageCopy.slotLimit}
      initialRows={data.rows}
    />
  );
}
