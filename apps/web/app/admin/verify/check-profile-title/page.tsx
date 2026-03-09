export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { VerifyProfileTitleReviewClient } from "@/components/admin/verify/verify-profile-title-review-client";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyProfileTitleItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckProfileTitlePage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyProfileTitleItemsAction();

  return (
    <VerifyPageShell
      title="Verify Profile Title"
      description="Review pending profile title changes."
      backHref={activityCenterHref}
    >
      <VerifyProfileTitleReviewClient initialItems={items} />
    </VerifyPageShell>
  );
}

