export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyMediaReviewClient } from "@/components/admin/verify/verify-media-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyProfilePhotoItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckProfilePhotoPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyProfilePhotoItemsAction();

  return (
    <VerifyPageShell
      title="Verify Profile Photo"
      description="Review pending profile photos and either accept or reject each submission."
      backHref={activityCenterHref}
    >
      <VerifyMediaReviewClient mode="profile-photo" initialItems={items} />
    </VerifyPageShell>
  );
}

