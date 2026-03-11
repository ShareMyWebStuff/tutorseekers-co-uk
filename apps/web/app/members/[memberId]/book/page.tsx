export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { TutorBookingClient } from "@/components/member/booking/tutor-booking-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildSignInRoute } from "@/lib/auth-routes";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getTutorBookingPageData } from "@/lib/member/availability-service";
import {
  memberProfileRoute,
  membersTutorBookingRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type TutorBookingPageProps = {
  params: Promise<{ memberId: string }>;
};

export default async function TutorBookingPage({ params }: TutorBookingPageProps) {
  const { memberId: rawMemberId } = await params;
  const tutorUserId = parseMemberUserIdParam(rawMemberId);
  if (!tutorUserId) {
    redirect("/");
  }

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(buildSignInRoute(membersTutorBookingRoute(tutorUserId)));
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (roleFlags.isTutor) {
    redirect(memberProfileRoute(sessionMember.userId));
  }

  const bookingData = await getTutorBookingPageData(tutorUserId);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl text-[#1c4966]">Book a lesson</CardTitle>
            <p className="text-sm text-muted-foreground">
              All times use the tutor&apos;s configured time zone: {bookingData.settings.timeZone}.
            </p>
          </CardHeader>
          <CardContent>
            <TutorBookingClient tutorUserId={tutorUserId} initialData={bookingData} />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
