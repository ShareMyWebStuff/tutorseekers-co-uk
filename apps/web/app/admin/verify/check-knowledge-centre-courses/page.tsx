export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { VerifyKnowledgeCentreCourseReviewClient } from "@/components/admin/verify/verify-knowledge-centre-course-review-client";
import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";
import { requireAdminRouteAccess } from "@/lib/admin/admin-route-guard";
import { getVerifyKnowledgeCentreCourseItemsAction } from "@/lib/admin/verify-actions";

export default async function CheckKnowledgeCentreCoursesPage() {
  const { activityCenterHref } = await requireAdminRouteAccess();
  const items = await getVerifyKnowledgeCentreCourseItemsAction();

  return (
    <VerifyPageShell
      title="Verify Knowledge Centre Courses"
      description="Approve public courses when the structure, subject/level mapping, and content summary are ready for release."
      backHref={activityCenterHref}
    >
      <VerifyKnowledgeCentreCourseReviewClient initialItems={items} />
    </VerifyPageShell>
  );
}
