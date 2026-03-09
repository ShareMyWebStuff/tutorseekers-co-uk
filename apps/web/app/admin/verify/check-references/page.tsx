export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyPlaceholder } from "@/components/admin/verify/verify-placeholder";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";

export default async function CheckReferencesPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  return <VerifyPlaceholder title="Verify References" backHref={activityCenterHref} />;
}

