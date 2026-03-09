export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyMediaReviewClient } from "@/components/admin/verify/verify-media-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyAuthPhotoItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckAuthPhotoPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyAuthPhotoItemsAction();

  return (
    <VerifyPageShell
      title="Verify Auth Photo"
      description="Review pending authentication photos."
      backHref={activityCenterHref}
    >
      <VerifyMediaReviewClient mode="auth-photo" initialItems={items} />
    </VerifyPageShell>
  );
}

