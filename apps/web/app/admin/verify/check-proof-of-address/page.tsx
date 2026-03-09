export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyMediaReviewClient } from "@/components/admin/verify/verify-media-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyProofOfAddressItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckProofOfAddressPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyProofOfAddressItemsAction();

  return (
    <VerifyPageShell
      title="Verify Proof Of Address"
      description="Review pending proof-of-address submissions."
      backHref={activityCenterHref}
    >
      <VerifyMediaReviewClient mode="proof-of-address" initialItems={items} />
    </VerifyPageShell>
  );
}

