export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyMediaReviewClient } from "@/components/admin/verify/verify-media-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyKnowledgeCentreImageItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckKnowledgeCentreImagesPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyKnowledgeCentreImageItemsAction();

  return (
    <VerifyPageShell
      title="Verify Knowledge Centre Images"
      description="Review pending blog-image uploads and either approve or reject each asset."
      backHref={activityCenterHref}
    >
      <VerifyMediaReviewClient mode="knowledge-centre-image" initialItems={items} />
    </VerifyPageShell>
  );
}
