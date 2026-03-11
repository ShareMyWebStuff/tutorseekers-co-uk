export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { VerifyReferenceReviewClient } from "@/components/admin/verify/verify-reference-review-client";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyReferenceItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckReferencesPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyReferenceItemsAction();

  return (
    <VerifyPageShell
      title="Verify References"
      description="Review completed referee responses before they count as verified references."
      backHref={activityCenterHref}
    >
      <VerifyReferenceReviewClient initialItems={items} />
    </VerifyPageShell>
  );
}
