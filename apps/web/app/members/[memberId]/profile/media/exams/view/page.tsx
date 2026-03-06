export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { MediaExamsViewClient } from "@/components/member/profile/media-exams-view-client";
import { requireTutorMediaRouteAccess } from "@/lib/member/media-route-guard";
import { getMediaExamRows } from "@/lib/member/media-service";

type MediaExamsPageProps = {
  params: Promise<{ memberId: string }>;
};

export default async function MediaExamsPage({ params }: MediaExamsPageProps) {
  const { memberId } = await params;
  const { userId } = await requireTutorMediaRouteAccess(memberId);

  const rows = await getMediaExamRows(userId);
  return <MediaExamsViewClient initialRows={rows} />;
}
