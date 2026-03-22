import { CalendarClock, Clock3 } from "lucide-react";

import { EmptyState } from "@/components/member/profile/empty-state";
import { SectionCard } from "@/components/member/profile/section-card";
import { Badge } from "@/components/ui/badge";
import type { PublicTutorAvailabilityPanel } from "@/lib/member/public-tutor-profile-data";
import { cn } from "@/lib/utils";

type PublicTutorAvailabilityCardProps = {
  availability: PublicTutorAvailabilityPanel;
};

function getStateCopy(availability: PublicTutorAvailabilityPanel): string {
  if (availability.bookingState === "direct") {
    return `${availability.directWindowCount} direct-book window${availability.directWindowCount === 1 ? "" : "s"} shown for this week.`;
  }

  if (availability.bookingState === "message-only") {
    return `${availability.messageWindowCount} message-only availability window${availability.messageWindowCount === 1 ? "" : "s"} shown for this week.`;
  }

  if (availability.bookingState === "mixed") {
    return `${availability.directWindowCount} direct-book and ${availability.messageWindowCount} message-only window${availability.totalWindowCount === 1 ? "" : "s"} shown for this week.`;
  }

  return "No tutoring availability is currently published for this week.";
}

function getDayCardClasses(windowCount: number) {
  if (windowCount >= 2) {
    return {
      border: "border-success/30",
      accent: "bg-success"
    };
  }

  if (windowCount === 1) {
    return {
      border: "border-[#e6b25c]/40",
      accent: "bg-[#e6b25c]"
    };
  }

  return {
    border: "border-[#d4dce4]",
    accent: "bg-[#d4dce4]"
  };
}

export function PublicTutorAvailabilityCard({ availability }: PublicTutorAvailabilityCardProps) {
  return (
    <SectionCard title="Tutoring Availability">
      <div className="space-y-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <div className="flex items-center gap-2 text-[#1c4966]">
              <CalendarClock className="h-4 w-4" />
              <p className="text-sm font-semibold">
                Week of {availability.weekStartDate} to {availability.weekEndDate}
              </p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{getStateCopy(availability)}</p>
          </div>

          <div className="rounded-2xl border border-[#d4dce4] bg-white p-4">
            <div className="flex items-center gap-2 text-[#1c4966]">
              <Clock3 className="h-4 w-4" />
              <p className="text-sm font-semibold">Booking mode</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{availability.timeZone}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {availability.hasDirectAvailability ? <Badge variant="success">Direct requests</Badge> : null}
              {availability.hasMessageAvailability ? <Badge variant="warning">Message first</Badge> : null}
            </div>
          </div>
        </div>

        {availability.totalWindowCount === 0 ? (
          <EmptyState message="No tutoring availability is currently published for this week." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
            {availability.days.map((day) => {
              const classes = getDayCardClasses(day.windows.length);
              const visibleWindows = day.windows.slice(0, 3);

              return (
                <div
                  key={day.localDate}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-white shadow-sm",
                    classes.border,
                    day.isSelectedDate ? "ring-1 ring-[#1c4966]/20" : undefined
                  )}
                >
                  <div className={cn("h-1.5 w-full", classes.accent)} />
                  <div className="space-y-3 p-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#1c4966]">{day.weekdayLabel}</p>
                        {day.isSelectedDate ? (
                          <span className="rounded-full bg-[#eef4fa] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1c4966]">
                            Selected
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm text-muted-foreground">{day.dateLabel}</p>
                    </div>

                    {day.windows.length > 0 ? (
                      <div className="space-y-2">
                        {visibleWindows.map((window) => (
                          <div key={`${day.localDate}-${window.startTimeLocal}-${window.endTimeLocal}-${window.bookingMode}`} className="rounded-xl border border-[#dfe7ef] bg-[#f8fafc] p-2.5">
                            <p className="text-sm font-medium text-[#1c4966]">
                              {window.startTimeLocal} - {window.endTimeLocal}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {window.bookingMode === "direct" ? "Direct request" : "Message for availability"}
                            </p>
                          </div>
                        ))}
                        {day.windows.length > visibleWindows.length ? (
                          <p className="text-xs text-muted-foreground">
                            +{day.windows.length - visibleWindows.length} more window{day.windows.length - visibleWindows.length === 1 ? "" : "s"}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No published times.</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
