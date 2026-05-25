"use client";

import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { SectionCard } from "@/components/member/profile/section-card";
import { BookingRequestDialog } from "@/components/member/public-profile/booking-request-dialog";
import { WeeklyAvailabilityGrid } from "@/components/member/weekly-availability-grid";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  addDaysToDateOnly,
  compareDateOnly
} from "@/lib/member/availability-time";
import { getPublicTutorAvailabilityForWeek } from "@/lib/member/public-tutor-actions";
import type { PublicTutorAvailabilityPanel } from "@/lib/member/public-tutor-profile-data";
import type { UserSubject } from "@/lib/member/subject-shared";

type PublicTutorAvailabilityCardProps = {
  tutorUserId: number;
  preferredName: string;
  initialAvailability: PublicTutorAvailabilityPanel;
  minimumWeekStartDate: string;
  returnTo: string | null;
  showRequestBookingButton: boolean;
  subjects: UserSubject[];
};

function updateAvailabilityWeekUrl(
  pathname: string,
  weekStartDate: string,
  returnTo: string | null
): void {
  if (typeof window === "undefined") {
    return;
  }

  const searchParams = new URLSearchParams(window.location.search);
  searchParams.set("availabilityWeek", weekStartDate);

  if (returnTo && returnTo.length > 0) {
    searchParams.set("returnTo", returnTo);
  } else {
    searchParams.delete("returnTo");
  }

  const nextQueryString = searchParams.toString();
  const nextUrl = nextQueryString.length > 0 ? `${pathname}?${nextQueryString}` : pathname;
  window.history.replaceState(window.history.state, "", nextUrl);
}

export function PublicTutorAvailabilityCard({
  tutorUserId,
  preferredName,
  initialAvailability,
  minimumWeekStartDate,
  returnTo,
  showRequestBookingButton,
  subjects
}: PublicTutorAvailabilityCardProps) {
  const pathname = usePathname();
  const [availability, setAvailability] = useState(initialAvailability);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canGoToPreviousWeek =
    compareDateOnly(availability.weekStartDate, minimumWeekStartDate) > 0;

  function loadAvailabilityWeek(nextWeekStartDate: string): void {
    setErrorMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await getPublicTutorAvailabilityForWeek(tutorUserId, nextWeekStartDate);

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setAvailability(result.availability);
        updateAvailabilityWeekUrl(pathname, result.availability.weekStartDate, returnTo);
      })();
    });
  }

  return (
    <SectionCard
      title="Tutoring Availability"
      titleIcon={CalendarDays}
      titleAction={
        showRequestBookingButton ? (
          <BookingRequestDialog
            tutorUserId={tutorUserId}
            preferredName={preferredName}
            availability={availability}
            subjects={subjects}
          />
        ) : null
      }
    >
      <div className="space-y-4">
        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <WeeklyAvailabilityGrid
          availability={availability}
          emptyMessage="No tutoring availability is currently published for this week."
          navigation={{
            onPrevious: () => loadAvailabilityWeek(addDaysToDateOnly(availability.weekStartDate, -7)),
            onNext: () => loadAvailabilityWeek(addDaysToDateOnly(availability.weekStartDate, 7)),
            previousDisabled: isPending || !canGoToPreviousWeek,
            nextDisabled: isPending
          }}
        />
      </div>
    </SectionCard>
  );
}
