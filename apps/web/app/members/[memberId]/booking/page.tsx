export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CalendarDays, ChevronRight, Layers3 } from "lucide-react";
import { FaArrowLeft } from "react-icons/fa";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildSignInRoute } from "@/lib/auth-routes";
import { getPublicTutorActionData } from "@/lib/member/public-tutor-profile-data";
import {
  memberProfileRoute,
  membersTutorBlockBookingRoute,
  membersTutorBookingOptionsRoute,
  membersTutorBookingRoute,
  membersTutorProfileRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type TutorBookingOptionsPageProps = {
  params: Promise<{ memberId: string }>;
};

export default async function TutorBookingOptionsPage({
  params
}: TutorBookingOptionsPageProps) {
  const { memberId: rawMemberId } = await params;
  const tutorUserId = parseMemberUserIdParam(rawMemberId);
  if (!tutorUserId) {
    notFound();
  }

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(buildSignInRoute(membersTutorBookingOptionsRoute(tutorUserId)));
  }

  if (sessionMember.userId === tutorUserId) {
    redirect(memberProfileRoute(sessionMember.userId));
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
            <CardTitle className="text-2xl text-[#1c4966]">
              {actionData.availabilityModeSummary.hasDirectAvailability ? "Make Booking" : "Message for Availability"}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {actionData.availabilityModeSummary.hasDirectAvailability
                ? `Choose how you want to work with ${actionData.preferredName}. You can book a single lesson now or plan a longer series.`
                : `${actionData.preferredName} currently uses message-first availability, so direct booking options are hidden until you get in touch.`}
            </p>
          </CardHeader>
          <CardContent className={actionData.availabilityModeSummary.hasDirectAvailability ? "grid gap-4 md:grid-cols-2" : "space-y-4"}>
            {actionData.availabilityModeSummary.hasDirectAvailability ? (
              <>
                <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-5">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1c4966] shadow-sm">
                    <CalendarDays className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-[#1c4966]">Single lesson</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Pick from the tutor&apos;s live availability and book one lesson straight away.
                  </p>
                  <Button asChild className="mt-5 w-full justify-between">
                    <Link href={membersTutorBookingRoute(tutorUserId)}>
                      Book single lesson
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>

                <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-5">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1c4966] shadow-sm">
                    <Layers3 className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-[#1c4966]">Series of lessons</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Ask for a block booking if you want a regular run of lessons or a longer study plan.
                  </p>
                  <Button asChild variant="outline" className="mt-5 w-full justify-between border-[#c8d6e2] bg-white">
                    <Link href={membersTutorBlockBookingRoute(tutorUserId)}>
                      Plan lesson series
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#d4dce4] bg-[#f8fafc] p-5">
                <h2 className="text-lg font-semibold text-[#1c4966]">Message the tutor first</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Direct booking has been turned off for this tutor&apos;s published availability. Please go back to the tutor profile and send a message to discuss available lesson times.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
