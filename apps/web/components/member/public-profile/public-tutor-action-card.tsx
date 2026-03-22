import Link from "next/link";
import { ArrowRight, CalendarDays, MessageSquareText, Sparkles } from "lucide-react";

import { TutorMessageForm } from "@/components/member/public-profile/tutor-message-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import {
  membersTutorBookingOptionsRoute
} from "@/lib/member/profile-routes";
import type { TutorAvailabilityModeSummary } from "@/lib/member/availability-models";

type PublicTutorActionCardProps = {
  tutorUserId: number;
  preferredName: string;
  availabilityModeSummary: TutorAvailabilityModeSummary;
};

export function PublicTutorActionCard({
  tutorUserId,
  preferredName,
  availabilityModeSummary
}: PublicTutorActionCardProps) {
  const showBookingCta = availabilityModeSummary.hasDirectAvailability;

  return (
    <Card className="border-[#d8c49a] bg-[linear-gradient(180deg,#fff8ec_0%,#ffffff_100%)] shadow-sm lg:sticky lg:top-6">
      <CardHeader className="space-y-3">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ead8b6] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#9a6c16]">
          <Sparkles className="h-3.5 w-3.5" />
          Contact and booking
        </div>
        <div className="space-y-2">
          <CardTitle className="text-2xl text-[#1c4966]">
            Start with {preferredName}
          </CardTitle>
          <p className="text-sm leading-6 text-muted-foreground">
            Send a message to introduce the student and their goals, then move straight into a single lesson or a longer lesson series.
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-2xl border border-[#ead8b6] bg-white/90 p-4">
          <p className="text-sm font-medium text-[#1c4966]">Message first</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Ask about subject fit, availability, learning goals, or lesson format before booking.
          </p>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button className="w-full justify-between">
              <span className="inline-flex items-center gap-2">
                <MessageSquareText className="h-4 w-4" />
                Message {preferredName}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl border-[#d4dce4] bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#1c4966]">Message {preferredName}</DialogTitle>
              <DialogDescription>
                Introduce the student, the subject and level, and what kind of help you want.
              </DialogDescription>
            </DialogHeader>
            <TutorMessageForm
              tutorUserId={tutorUserId}
              preferredName={preferredName}
              showIntroPanel={false}
            />
          </DialogContent>
        </Dialog>

        {showBookingCta ? (
          <>
            <Button asChild variant="outline" className="w-full justify-between border-[#c8d6e2] bg-white">
              <Link href={membersTutorBookingOptionsRoute(tutorUserId)}>
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" />
                  Make Booking
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <p className="text-xs leading-5 text-muted-foreground">
              The booking flow lets you choose between a single lesson and a longer series of lessons with the same tutor.
            </p>
          </>
        ) : (
          <p className="rounded-2xl border border-dashed border-[#ead8b6] px-4 py-3 text-xs leading-5 text-muted-foreground">
            This tutor is currently set to message-first availability, so direct booking is not shown here.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
