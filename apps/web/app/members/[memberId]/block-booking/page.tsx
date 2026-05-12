export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { TutorBlockBookingForm } from "@/components/member/public-profile/tutor-block-booking-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildSignInRoute } from "@/lib/auth-routes";
import { getPublicTutorActionData } from "@/lib/member/public-tutor-profile-data";
import {
  memberProfileRoute,
  membersTutorBlockBookingRoute,
  membersTutorProfileRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type TutorBlockBookingPageProps = {
  params: Promise<{ memberId: string }>;
};

export default async function TutorBlockBookingPage({
  params
}: TutorBlockBookingPageProps) {
  const { memberId: rawMemberId } = await params;
  const tutorUserId = parseMemberUserIdParam(rawMemberId);
  if (!tutorUserId) {
    notFound();
  }

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(buildSignInRoute(membersTutorBlockBookingRoute(tutorUserId)));
  }

  if (sessionMember.userId === tutorUserId) {
    redirect(
      memberProfileRoute(sessionMember.userId)
    );
  }

  const actionData = await getPublicTutorActionData(tutorUserId);
  if (!actionData) {
    notFound();
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={membersTutorProfileRoute(tutorUserId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to tutor profile
          </Link>
        </Button>

        <Card className="border-[#d4dce4] bg-white shadow-sm">
          <CardHeader className="space-y-2">
            <CardTitle className="text-2xl text-[#1c4966]">Lesson series request</CardTitle>
            <p className="text-sm text-muted-foreground">
              Propose a recurring weekly schedule with {actionData.preferredName}.
            </p>
          </CardHeader>
          <CardContent>
            <TutorBlockBookingForm
              tutorUserId={tutorUserId}
              preferredName={actionData.preferredName}
              subjects={actionData.subjects}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
