export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyAboutReviewClient } from "@/components/admin/verify/verify-about-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyAboutItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckAboutPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyAboutItemsAction();

  return (
    <VerifyPageShell
      title="Verify About Section"
      description="Review pending About You, Experience, and Methods content."
      backHref={activityCenterHref}
    >
      <VerifyAboutReviewClient initialItems={items} />
    </VerifyPageShell>
  );
}

