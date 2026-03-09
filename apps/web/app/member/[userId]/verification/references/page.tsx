export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa";

import { ReferenceRequestsClient } from "@/components/member/verification/reference-requests-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireTutorVerificationRouteAccess } from "@/lib/member/media-route-guard";
import { getReferenceProgress } from "@/lib/member/reference-data";
import { memberVerificationRoute } from "@/lib/member/profile-routes";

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
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberVerificationRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Verification
          </Link>
        </Button>

        <Alert className="border-[#d4dce4] bg-[#f8fafc] text-[#1c4966] [&>svg]:text-[#1c4966]">
          <AlertTitle>Request trusted references</AlertTitle>
          <AlertDescription>
            Add referee details here, then send each request by email. Referees receive a secure form and their replies are tracked automatically against your verification progress.
          </AlertDescription>
        </Alert>

        <ReferenceRequestsClient initialProgress={progress} />
      </section>
    </main>
  );
}
