import { CalendarClock, Clock3 } from "lucide-react";

import { EmptyState } from "@/components/member/profile/empty-state";
import { SectionCard } from "@/components/member/profile/section-card";
import type { PublicTutorAvailabilityPanel } from "@/lib/member/public-tutor-profile-data";
import { cn } from "@/lib/utils";

type PublicTutorAvailabilityCardProps = {
  availability: PublicTutorAvailabilityPanel;
};

function getDayCardClasses(slotCount: number) {
  if (slotCount >= 4) {
    return {
      border: "border-success/30",
      badge: "bg-success text-success-foreground",
      accent: "bg-success"
    };
  }

  if (slotCount >= 1) {
    return {
      border: "border-[#e6b25c]/40",
      badge: "bg-[#fff6e2] text-[#ad6704]",
      accent: "bg-[#e6b25c]"
    };
  }

  return {
    border: "border-[#d4dce4]",
    badge: "bg-muted text-muted-foreground",
    accent: "bg-[#d4dce4]"
  };
}

export function PublicTutorAvailabilityCard({
  availability
}: PublicTutorAvailabilityCardProps) {
  return (
    <SectionCard title="Tutoring Availability">
      <div className="space-y-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <div className="flex items-center gap-2 text-[#1c4966]">
              <CalendarClock className="h-4 w-4" />
              <p className="text-sm font-semibold">Next 14 days</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {availability.totalSlots > 0
                ? `${availability.totalSlots} open slot${availability.totalSlots === 1 ? "" : "s"} available to book.`
                : "No current bookable slots are published for the next 14 days."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#d4dce4] bg-white p-4">
            <div className="flex items-center gap-2 text-[#1c4966]">
              <Clock3 className="h-4 w-4" />
              <p className="text-sm font-semibold">Time zone and slot length</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {availability.timeZone} · {availability.slotDurationMinutes} minute lessons
            </p>
            <p className="mt-3 text-sm font-medium text-[#1c4966]">
              {availability.nextAvailableLabel
                ? `Next available: ${availability.nextAvailableLabel}`
                : "No upcoming slot is currently open"}
            </p>
          </div>
        </div>

        {availability.totalSlots === 0 ? (
          <EmptyState message="No tutoring availability is currently open for booking." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
            {availability.days.map((day) => {
              const classes = getDayCardClasses(day.slotCount);
              const visibleRanges = day.slotRanges.slice(0, 3);
              const remainingRangeCount = Math.max(0, day.slotRanges.length - visibleRanges.length);

              return (
                <div
                  key={day.localDate}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-white shadow-sm",
                    classes.border,
                    day.isToday ? "ring-1 ring-[#1c4966]/20" : undefined
                  )}
                >
                  <div className={cn("h-1.5 w-full", classes.accent)} />
                  <div className="space-y-3 p-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#1c4966]">{day.weekdayLabel}</p>
                        {day.isToday ? (
                          <span className="rounded-full bg-[#eef4fa] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1c4966]">
                            Today
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm text-muted-foreground">{day.dateLabel}</p>
                    </div>

                    <div
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                        classes.badge
                      )}
                    >
                      {day.slotCount > 0
                        ? `${day.slotCount} slot${day.slotCount === 1 ? "" : "s"}`
                        : "Unavailable"}
                    </div>

                    {day.slotCount > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {day.firstTime && day.lastTime
                            ? `${day.firstTime} - ${day.lastTime}`
                            : "Open times"}
                        </p>
                        <div className="space-y-1.5">
                          {visibleRanges.map((range) => (
                            <div
                              key={`${day.localDate}-${range}`}
                              className="rounded-lg bg-[#f8fafc] px-2.5 py-1.5 text-sm text-[#1c4966]"
                            >
                              {range}
                            </div>
                          ))}
                          {remainingRangeCount > 0 ? (
                            <p className="text-xs text-muted-foreground">
                              +{remainingRangeCount} more slot{remainingRangeCount === 1 ? "" : "s"}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No open lessons shown for this day.
                      </p>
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
