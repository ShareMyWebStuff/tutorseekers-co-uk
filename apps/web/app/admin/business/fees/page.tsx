export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { BusinessPageShell } from "@/components/member/business/business-page-shell";
import { AdminStripeFeesClient } from "@/components/member/business/admin-stripe-fees-client";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getAdminStripeFeesPageData } from "@/lib/business/service";

export default async function AdminBusinessFeesPage() {
  const [{ activityCenterHref }, data] = await Promise.all([
    requireAdminRouteAccess(),
    getAdminStripeFeesPageData()
  ]);

  return (
    <BusinessPageShell
      title="Stripe Fees"
      description="Set the fixed Stripe fee rules applied to lesson and miscellaneous payments."
      backHref={activityCenterHref}
    >
      <AdminStripeFeesClient data={data} />
    </BusinessPageShell>
  );
}
