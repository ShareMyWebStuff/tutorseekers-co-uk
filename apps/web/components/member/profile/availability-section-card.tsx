import { SectionCard } from "@/components/member/profile/section-card";
import { WeeklyAvailabilityGrid } from "@/components/member/weekly-availability-grid";
import type { TutorWeeklyAvailabilityView } from "@/lib/member/availability-models";
import { memberProfileRoute, memberProfileSectionRoute } from "@/lib/member/profile-routes";

type AvailabilitySectionCardProps = {
  userId: number;
  availability: TutorWeeklyAvailabilityView;
  currentWeekStartDate: string;
};

function buildWeekHref(userId: number, weekStartDate: string): string {
  const searchParams = new URLSearchParams({
    availabilityWeek: weekStartDate
  });

  return `${memberProfileRoute(userId)}?${searchParams.toString()}`;
}

export function AvailabilitySectionCard({
  userId,
  availability,
  currentWeekStartDate
}: AvailabilitySectionCardProps) {
  const canGoToPreviousWeek = availability.weekStartDate > currentWeekStartDate;
  const previousWeekStartDate = new Date(`${availability.weekStartDate}T00:00:00Z`);
  previousWeekStartDate.setUTCDate(previousWeekStartDate.getUTCDate() - 7);
  const nextWeekStartDate = new Date(`${availability.weekStartDate}T00:00:00Z`);
  nextWeekStartDate.setUTCDate(nextWeekStartDate.getUTCDate() + 7);
  const previousWeekHref = buildWeekHref(
    userId,
    previousWeekStartDate.toISOString().slice(0, 10)
  );
  const nextWeekHref = buildWeekHref(
    userId,
    nextWeekStartDate.toISOString().slice(0, 10)
  );

  return (
    <SectionCard
      title="Tutoring Availability"
      actionLabel="Manage"
      actionHref={memberProfileSectionRoute(userId, "availability")}
    >
      <WeeklyAvailabilityGrid
        availability={availability}
        emptyMessage="No tutoring availability has been set up for this week."
        navigation={{
          previousHref: previousWeekHref,
          nextHref: nextWeekHref,
          previousDisabled: !canGoToPreviousWeek
        }}
      />
    </SectionCard>
  );
}
