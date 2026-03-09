export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyCertificateReviewClient } from "@/components/admin/verify/verify-certificate-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyCertificateItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckCertificatePage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyCertificateItemsAction();

  return (
    <VerifyPageShell
      title="Verify Certificate"
      description="Review certificate uploads and associated exam grades."
      backHref={activityCenterHref}
    >
      <VerifyCertificateReviewClient initialItems={items} />
    </VerifyPageShell>
  );
}

