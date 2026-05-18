"use client";

import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { SectionCard } from "@/components/member/profile/section-card";
import { WeeklyAvailabilityGrid } from "@/components/member/weekly-availability-grid";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getTutorAvailabilityForWeekForSession } from "@/lib/member/availability-actions";
import type { TutorWeeklyAvailabilityView } from "@/lib/member/availability-models";
import { addDaysToDateOnly, compareDateOnly } from "@/lib/member/availability-time";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";

type AvailabilitySectionCardProps = {
  userId: number;
  availability: TutorWeeklyAvailabilityView;
  currentWeekStartDate: string;
};

function updateAvailabilityWeekUrl(pathname: string, weekStartDate: string): void {
  if (typeof window === "undefined") {
    return;
  }

  const searchParams = new URLSearchParams(window.location.search);
  searchParams.set("availabilityWeek", weekStartDate);

  const nextQueryString = searchParams.toString();
  const nextUrl = nextQueryString.length > 0 ? `${pathname}?${nextQueryString}` : pathname;
  window.history.replaceState(window.history.state, "", nextUrl);
}

export function AvailabilitySectionCard({
  userId,
  availability,
  currentWeekStartDate
}: AvailabilitySectionCardProps) {
  const pathname = usePathname();
  const [currentAvailability, setCurrentAvailability] = useState(availability);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canGoToPreviousWeek =
    compareDateOnly(currentAvailability.weekStartDate, currentWeekStartDate) > 0;

  function loadAvailabilityWeek(nextWeekStartDate: string): void {
    setErrorMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await getTutorAvailabilityForWeekForSession(nextWeekStartDate);

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setCurrentAvailability(result.availability);
        updateAvailabilityWeekUrl(pathname, result.availability.weekStartDate);
      })();
    });
  }

  return (
    <SectionCard
      title="Tutoring Availability"
      titleIcon={CalendarDays}
      actionLabel="Manage"
      actionHref={memberProfileSectionRoute(userId, "availability")}
    >
      <div className="space-y-4">
        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <WeeklyAvailabilityGrid
          availability={currentAvailability}
          emptyMessage="No tutoring availability has been set up for this week."
          maxVisibleHoursBeforeScroll={5}
          navigation={{
            onPrevious: () => loadAvailabilityWeek(addDaysToDateOnly(currentAvailability.weekStartDate, -7)),
            onNext: () => loadAvailabilityWeek(addDaysToDateOnly(currentAvailability.weekStartDate, 7)),
            previousDisabled: isPending || !canGoToPreviousWeek,
            nextDisabled: isPending
          }}
        />
      </div>
    </SectionCard>
  );
}
