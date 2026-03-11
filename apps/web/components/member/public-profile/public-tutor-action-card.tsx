import Link from "next/link";
import { ArrowRight, CalendarDays, MessageSquareText, PackageOpen } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import type { SessionMemberContext } from "@/lib/member/session-member";
import {
  memberProfileRoute,
  membersTutorBlockBookingRoute,
  membersTutorBookingRoute,
  membersTutorMessageRoute
} from "@/lib/member/profile-routes";

type PublicTutorActionCardProps = {
  tutorUserId: number;
  preferredName: string;
  sessionMember: SessionMemberContext | null;
};

export function PublicTutorActionCard({
  tutorUserId,
  preferredName,
  sessionMember
}: PublicTutorActionCardProps) {
  const isOwnProfile = sessionMember?.userId === tutorUserId;
  const roleFlags = getMemberRoleFlags(sessionMember?.accountType);

  return (
    <Card className="border-[#d4dce4] bg-white shadow-sm lg:sticky lg:top-6">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-xl text-[#1c4966]">Parent actions</CardTitle>
          {!sessionMember ? <Badge variant="secondary">Sign in required</Badge> : null}
        </div>
        <p className="text-sm text-muted-foreground">
          Contact {preferredName}, request a single lesson, or start a longer block-booking conversation.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isOwnProfile ? (
          <>
            <div className="rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
              This is your public tutor profile view. Use your member profile to manage content and availability.
            </div>
            <Button asChild className="w-full">
              <Link href={memberProfileRoute(tutorUserId)}>
                Manage your profile
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </>
        ) : roleFlags.isTutor ? (
          <div className="rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
            Tutor accounts can view this page, but lesson requests and tutor messaging are only available to parent and student accounts.
          </div>
        ) : (
          <>
            <Button asChild className="w-full justify-between">
              <Link href={membersTutorMessageRoute(tutorUserId)}>
                <span className="inline-flex items-center gap-2">
                  <MessageSquareText className="h-4 w-4" />
                  Send message
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <Button asChild variant="outline" className="w-full justify-between border-[#c8d6e2]">
              <Link href={membersTutorBookingRoute(tutorUserId)}>
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" />
                  Book lesson
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <Button asChild variant="outline" className="w-full justify-between border-[#c8d6e2]">
              <Link href={membersTutorBlockBookingRoute(tutorUserId)}>
                <span className="inline-flex items-center gap-2">
                  <PackageOpen className="h-4 w-4" />
                  Book block booking
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            {!sessionMember ? (
              <p className="text-xs text-muted-foreground">
                You can browse the profile publicly, but you&apos;ll need to sign in before sending a message or making a booking.
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
