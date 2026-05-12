export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { ReferenceRequestsClient } from "@/components/member/verification/reference-requests-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireTutorVerificationRouteAccess } from "@/lib/member/media-route-guard";
import { memberVerificationRoute } from "@/lib/member/profile-routes";
import { getReferenceProgress } from "@/lib/member/reference-data";
import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa";

type MemberVerificationReferencesPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function MemberVerificationReferencesPage({
  params
}: MemberVerificationReferencesPageProps) {
  const { userId: rawUserId } = await params;
  const { userId } = await requireTutorVerificationRouteAccess(rawUserId);
  const progress = await getReferenceProgress(userId);

  return (
    <main className="flex-1 bg-[#F7FAFC] py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button
          asChild
          type="button"
          variant="outline"
          className="border-[#c8d6e2] bg-white text-[#1c4966]"
        >
          <Link href={memberVerificationRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardContent className="p-6 md:p-7">
            <ReferenceRequestsClient initialProgress={progress} />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
