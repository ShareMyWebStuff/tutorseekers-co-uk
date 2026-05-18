"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { EmptyState } from "@/components/member/profile/empty-state";
import { Button } from "@/components/ui/button";
import type {
  TutorWeeklyAvailabilityView,
  TutorWeeklyAvailabilityWindow
} from "@/lib/member/availability-models";
import { parseTimeLocal } from "@/lib/member/availability-time";
import { cn } from "@/lib/utils";

type PositionedAvailabilityWindow = TutorWeeklyAvailabilityWindow & {
  top: number;
  height: number;
};

type WeeklyAvailabilityGridProps = {
  availability: TutorWeeklyAvailabilityView;
  emptyMessage: string;
  maxVisibleHoursBeforeScroll?: number;
  navigation?: {
    previousHref?: string;
    nextHref?: string;
    previousDisabled?: boolean;
    nextDisabled?: boolean;
    onPrevious?: () => void;
    onNext?: () => void;
  };
};

const HOUR_ROW_HEIGHT = 48;
const MAX_VISIBLE_HOURS_BEFORE_SCROLL = 8;

function formatDateOnlyForRange(value: string, includeYear: boolean): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "UTC"
  }).format(new Date(`${value}T00:00:00Z`));
}

function formatWeekRangeLabel(weekStartDate: string, weekEndDate: string): string {
  const start = new Date(`${weekStartDate}T00:00:00Z`);
  const end = new Date(`${weekEndDate}T00:00:00Z`);
  const includeStartYear = start.getUTCFullYear() !== end.getUTCFullYear();

  return `${formatDateOnlyForRange(weekStartDate, includeStartYear)} - ${formatDateOnlyForRange(weekEndDate, true)}`;
}

function getWeekdayShortLabel(localDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC"
  }).format(new Date(`${localDate}T00:00:00Z`));
}

function toMinutes(time: string): number | null {
  const parsed = parseTimeLocal(time);
  if (!parsed) {
    return null;
  }

  return parsed.hour * 60 + parsed.minute;
}

function formatHourLabel(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  return `${String(hour).padStart(2, "0")}:00`;
}

function getGridRange(availability: TutorWeeklyAvailabilityView): {
  startMinutes: number;
  endMinutes: number;
} | null {
  const allWindows = availability.days.flatMap((day) => day.windows);
  if (allWindows.length === 0) {
    return null;
  }

  let minMinutes = Number.POSITIVE_INFINITY;
  let maxMinutes = Number.NEGATIVE_INFINITY;

  for (const window of allWindows) {
    const startMinutes = toMinutes(window.startTimeLocal);
    const endMinutes = toMinutes(window.endTimeLocal);
    if (startMinutes === null || endMinutes === null) {
      continue;
    }

    minMinutes = Math.min(minMinutes, startMinutes);
    maxMinutes = Math.max(maxMinutes, endMinutes);
  }

  if (!Number.isFinite(minMinutes) || !Number.isFinite(maxMinutes) || maxMinutes <= minMinutes) {
    return null;
  }

  const startMinutes = Math.floor(minMinutes / 60) * 60;
  const endMinutes = Math.ceil(maxMinutes / 60) * 60;

  return {
    startMinutes,
    endMinutes: endMinutes > startMinutes ? endMinutes : startMinutes + 60
  };
}

function getHourMarkers(startMinutes: number, endMinutes: number): number[] {
  const markers: number[] = [];

  for (let minutes = startMinutes; minutes <= endMinutes; minutes += 60) {
    markers.push(minutes);
  }

  return markers;
}

function getWindowClassName(window: TutorWeeklyAvailabilityWindow): string {
  if (window.displayState === "blocked") {
    return "bg-[#d94b5c]";
  }

  return "bg-[#0F9F8F]";
}

function getPositionedWindows(
  windows: TutorWeeklyAvailabilityWindow[],
  startMinutes: number
): PositionedAvailabilityWindow[] {
  return windows
    .map((window) => {
      const windowStartMinutes = toMinutes(window.startTimeLocal);
      const windowEndMinutes = toMinutes(window.endTimeLocal);
      if (windowStartMinutes === null || windowEndMinutes === null) {
        return null;
      }

      return {
        ...window,
        top: ((windowStartMinutes - startMinutes) / 60) * HOUR_ROW_HEIGHT,
        height: ((windowEndMinutes - windowStartMinutes) / 60) * HOUR_ROW_HEIGHT
      };
    })
    .filter((window): window is PositionedAvailabilityWindow => window !== null);
}

export function WeeklyAvailabilityGrid({
  availability,
  emptyMessage,
  maxVisibleHoursBeforeScroll = MAX_VISIBLE_HOURS_BEFORE_SCROLL,
  navigation
}: WeeklyAvailabilityGridProps) {
  const gridRange = getGridRange(availability);
  const gridHeight = gridRange
    ? ((gridRange.endMinutes - gridRange.startMinutes) / 60) * HOUR_ROW_HEIGHT
    : 0;
  const maxScrollableHeight = maxVisibleHoursBeforeScroll * HOUR_ROW_HEIGHT;
  const shouldScrollAvailability = gridHeight > maxScrollableHeight;
  const availabilityBodyHeight = shouldScrollAvailability ? maxScrollableHeight : gridHeight;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-semibold text-[#1c4966]">
          {formatWeekRangeLabel(availability.weekStartDate, availability.weekEndDate)}
        </p>

        {navigation ? (
          <div className="flex items-center gap-2">
            {navigation.onPrevious ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={navigation.onPrevious}
                disabled={navigation.previousDisabled}
                aria-label="Show previous week"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            ) : navigation.previousHref && !navigation.previousDisabled ? (
              <Button asChild variant="outline" size="icon" className="border-[#c8d6e2] bg-white text-[#1c4966]">
                <Link href={navigation.previousHref} aria-label="Show previous week">
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                disabled
                aria-label="Previous week unavailable"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}

            {navigation.onNext ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={navigation.onNext}
                disabled={navigation.nextDisabled}
                aria-label="Show next week"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : navigation.nextHref ? (
              <Button asChild variant="outline" size="icon" className="border-[#c8d6e2] bg-white text-[#1c4966]">
                <Link href={navigation.nextHref} aria-label="Show next week">
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                disabled={navigation.nextDisabled ?? true}
                aria-label="Next week unavailable"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        ) : null}
      </div>

      {availability.blockedWindowCount > 0 ? (
        <p className="text-sm text-muted-foreground">
          Red time blocks are unavailable because of holidays or illness.
        </p>
      ) : null}

      {availability.totalWindowCount === 0 || !gridRange ? (
        <EmptyState message={emptyMessage} />
      ) : (
        <div className="overflow-x-auto overflow-y-hidden">
          <div className="min-w-[680px] space-y-3">
            <div className="grid grid-cols-[58px_repeat(7,minmax(70px,1fr))] gap-2">
              <div />
              {availability.days.map((day) => (
                <div
                  key={`header-${day.localDate}`}
                  className="rounded-xl bg-[#f3f5f7] px-2 py-3 text-center text-sm font-medium text-[#1c4966]"
                >
                  {getWeekdayShortLabel(day.localDate)}
                </div>
              ))}
            </div>

            <div
              className={cn(shouldScrollAvailability ? "overflow-x-hidden overflow-y-auto pr-1" : "")}
              style={
                shouldScrollAvailability
                  ? {
                      maxHeight: `${availabilityBodyHeight}px`,
                      scrollbarGutter: "stable"
                    }
                  : undefined
              }
            >
              <div className="grid grid-cols-[58px_repeat(7,minmax(70px,1fr))] gap-2">
                <div
                  className="relative pr-2 text-sm text-[#1c4966]"
                  style={{
                    height: `${gridHeight}px`
                  }}
                >
                  {getHourMarkers(gridRange.startMinutes, gridRange.endMinutes).map((minutes) => {
                    const isLastMarker = minutes === gridRange.endMinutes;

                    return (
                      <span
                        key={minutes}
                        className={cn(
                          "absolute left-0 leading-none",
                          isLastMarker ? "-translate-y-full" : "-translate-y-1/2"
                        )}
                        style={{
                          top: `${((minutes - gridRange.startMinutes) / 60) * HOUR_ROW_HEIGHT}px`
                        }}
                      >
                        {formatHourLabel(minutes)}
                      </span>
                    );
                  })}
                </div>

                {availability.days.map((day) => {
                  const positionedWindows = getPositionedWindows(day.windows, gridRange.startMinutes);

                  return (
                    <div
                      key={day.localDate}
                      className="relative rounded-xl bg-white"
                      style={{
                        height: `${gridHeight}px`,
                        backgroundImage:
                          "linear-gradient(to bottom, transparent calc(100% - 1px), #edf2f7 0)",
                        backgroundSize: `100% ${HOUR_ROW_HEIGHT}px`
                      }}
                    >
                      {positionedWindows.map((window, index) => (
                        <div
                          key={`${day.localDate}-${window.startTimeLocal}-${window.endTimeLocal}-${window.bookingMode}-${index}`}
                          className={cn(
                            "absolute inset-x-1.5 rounded-lg shadow-sm",
                            getWindowClassName(window)
                          )}
                          style={{
                            top: `${window.top}px`,
                            height: `${Math.max(window.height, 12)}px`
                          }}
                          aria-label={`${day.weekdayLabel} ${window.startTimeLocal} to ${window.endTimeLocal}${window.displayState === "blocked" ? " unavailable due to holidays or illness" : ""}`}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
