export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyPhotoVsIdReviewClient } from "@/components/admin/verify/verify-photo-vs-id-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyPhotoVsIdItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckPhotoVsIdPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyPhotoVsIdItemsAction();

  return (
    <VerifyPageShell
      title="Verify Profile Photo Verses ID"
      description="Review side-by-side proof-of-ID and auth-photo submissions."
      backHref={activityCenterHref}
    >
      <VerifyPhotoVsIdReviewClient initialItems={items} />
    </VerifyPageShell>
  );
}

