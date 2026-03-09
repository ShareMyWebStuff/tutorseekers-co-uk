export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyDbsReviewClient } from "@/components/admin/verify/verify-dbs-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyDbsGroupsAction } from "@/lib/admin/verify-actions";

export default async function CheckDbsPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const groups = await getVerifyDbsGroupsAction();

  return (
    <VerifyPageShell
      title="Verify DBS"
      description="Review pending DBS document groups by DBS number."
      backHref={activityCenterHref}
    >
      <VerifyDbsReviewClient initialGroups={groups} />
    </VerifyPageShell>
  );
}

