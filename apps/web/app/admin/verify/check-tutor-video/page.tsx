export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyMediaReviewClient } from "@/components/admin/verify/verify-media-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyTutorVideoItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckTutorVideoPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyTutorVideoItemsAction();

  return (
    <VerifyPageShell
      title="Verify Tutor Video"
      description="Review pending tutor introduction videos and either accept or reject each submission."
      backHref={activityCenterHref}
    >
      <VerifyMediaReviewClient mode="tutor-video" initialItems={items} />
    </VerifyPageShell>
  );
}

