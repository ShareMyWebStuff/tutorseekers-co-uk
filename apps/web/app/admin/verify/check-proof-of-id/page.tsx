export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyMediaReviewClient } from "@/components/admin/verify/verify-media-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyProofOfIdItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckProofOfIdPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyProofOfIdItemsAction();

  return (
    <VerifyPageShell
      title="Verify Proof Of ID"
      description="Review pending proof-of-ID submissions."
      backHref={activityCenterHref}
    >
      <VerifyMediaReviewClient mode="proof-of-id" initialItems={items} />
    </VerifyPageShell>
  );
}

