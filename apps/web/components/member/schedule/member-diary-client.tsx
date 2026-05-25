"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { WEEKDAY_OPTIONS } from "@/lib/member/availability-models";
import { setMemberBookingLastLessonDateForSession } from "@/lib/member/bookings-actions";
import { memberScheduleRoute } from "@/lib/member/profile-routes";
import {
  cancelMemberDiaryLessonForSession,
  moveMemberDiaryBookingSeriesForSession,
  moveMemberDiaryLessonForSession
} from "@/lib/member/schedule-actions";
import type {
  MemberDiaryCalendarData,
  MemberDiaryCalendarDay,
  MemberDiaryCalendarEntry,
  MemberDiaryView
} from "@/lib/member/schedule-service";

type MemberDiaryClientProps = {
  data: MemberDiaryCalendarData;
};

type MoveStage =
  | "scope"
  | "lesson"
  | "lessonConfirm"
  | "seriesDay"
  | "seriesTime"
  | "seriesConfirm";

const HOUR_ROW_HEIGHT = 76;
const VIEW_OPTIONS: Array<{ value: MemberDiaryView; label: string }> = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" }
];

function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function dateToWeekday(localDate: string): number {
  return new Date(`${localDate}T00:00:00Z`).getUTCDay();
}

function shiftDiaryDate(selectedDate: string, view: MemberDiaryView, direction: -1 | 1): string {
  const base = new Date(`${selectedDate}T00:00:00Z`);

  if (view === "day") {
    base.setUTCDate(base.getUTCDate() + direction);
    return base.toISOString().slice(0, 10);
  }

  if (view === "week") {
    base.setUTCDate(base.getUTCDate() + direction * 7);
    return base.toISOString().slice(0, 10);
  }

  const currentDay = base.getUTCDate();
  const target = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + direction, 1));
  const daysInTargetMonth = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  target.setUTCDate(Math.min(currentDay, daysInTargetMonth));
  return target.toISOString().slice(0, 10);
}

function getHourSlots(startHour: number, endHour: number): number[] {
  const length = Math.max(1, endHour - startHour);
  return Array.from({ length }, (_, index) => startHour + index);
}

function ViewSwitcher(props: {
  currentView: MemberDiaryView;
  onChange: (view: MemberDiaryView) => void;
}) {
  return (
    <div className="inline-flex rounded-2xl border border-[#c8d6e2] bg-white p-1">
      {VIEW_OPTIONS.map((option) => (
        <Button
          key={option.value}
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "rounded-xl border border-transparent shadow-none",
            props.currentView === option.value
              ? "border-[#1c4966] bg-[#1c4966] text-white hover:bg-[#14384f] hover:text-white"
              : "text-[#1c4966] hover:bg-[#eef5fb]"
          )}
          onClick={() => props.onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

function MonthView(props: {
  days: MemberDiaryCalendarDay[];
  onEntryClick: (entry: MemberDiaryCalendarEntry) => void;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#d4dce4] bg-white shadow-sm">
      <div className="grid grid-cols-7 border-b border-[#d4dce4] bg-[#f8fafc]">
        {WEEKDAY_OPTIONS.map((weekday) => (
          <div
            key={weekday.value}
            className="px-3 py-3 text-center text-sm font-semibold text-[#1c4966]"
          >
            {weekday.label.slice(0, 3)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {props.days.map((day) => (
          <div
            key={day.localDate}
            className={cn(
              "min-h-[140px] border-b border-r border-[#eef3f8] p-3 align-top",
              !day.isInSelectedMonth && "bg-[#fbfcfe] text-muted-foreground",
              day.isCurrentDay && "bg-[#eef5fb]"
            )}
          >
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold",
                  day.isCurrentDay ? "bg-[#1c4966] text-white" : "text-[#1c4966]"
                )}
              >
                {day.dayOfMonthLabel}
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {day.entries.slice(0, 4).map((entry) => (
                <button
                  key={entry.entryId}
                  type="button"
                  className="block w-full rounded-xl bg-[#f2f7fb] px-2.5 py-2 text-left text-sm text-[#1c4966] transition hover:bg-[#e3eef7]"
                  onClick={() => props.onEntryClick(entry)}
                >
                  <span className="block text-xs font-semibold">{entry.startTimeLocal}</span>
                  <span className="block truncate">{entry.title}</span>
                </button>
              ))}

              {day.entries.length > 4 ? (
                <p className="text-xs text-muted-foreground">+{day.entries.length - 4} more</p>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimeGridView(props: {
  days: MemberDiaryCalendarDay[];
  startHour: number;
  endHour: number;
  onEntryClick: (entry: MemberDiaryCalendarEntry) => void;
}) {
  const hours = useMemo(() => getHourSlots(props.startHour, props.endHour), [props.endHour, props.startHour]);
  const gridHeight = hours.length * HOUR_ROW_HEIGHT;

  return (
    <div className="overflow-x-auto rounded-3xl border border-[#d4dce4] bg-white shadow-sm">
      <div
        className="grid min-w-[820px]"
        style={{
          gridTemplateColumns: `74px repeat(${props.days.length}, minmax(160px, 1fr))`
        }}
      >
        <div className="border-b border-r border-[#d4dce4] bg-[#f8fafc]" />

        {props.days.map((day) => (
          <div
            key={`header-${day.localDate}`}
            className={cn(
              "border-b border-[#d4dce4] px-3 py-3 text-center",
              day.isCurrentDay ? "bg-[#eef5fb]" : "bg-[#f8fafc]"
            )}
          >
            <p className="text-sm font-semibold text-[#1c4966]">{day.weekdayLabel}</p>
            <p className="text-xs text-muted-foreground">{day.dateLabel}</p>
          </div>
        ))}

        <div className="relative border-r border-[#d4dce4]" style={{ height: `${gridHeight}px` }}>
          {hours.map((hour, index) => (
            <div
              key={`hour-${hour}`}
              className="absolute inset-x-0 border-t border-[#eef3f8] px-2 pt-1 text-right text-xs text-muted-foreground"
              style={{ top: `${index * HOUR_ROW_HEIGHT}px` }}
            >
              {formatHourLabel(hour)}
            </div>
          ))}
        </div>

        {props.days.map((day) => (
          <div
            key={day.localDate}
            className={cn("relative border-l border-[#eef3f8]", day.isCurrentDay && "bg-[#fcfeff]")}
            style={{ height: `${gridHeight}px` }}
          >
            {hours.map((hour, index) => (
              <div
                key={`${day.localDate}-${hour}`}
                className="absolute inset-x-0 border-t border-[#eef3f8]"
                style={{ top: `${index * HOUR_ROW_HEIGHT}px` }}
              />
            ))}

            {day.entries.map((entry) => {
              const top = ((entry.startMinutes - props.startHour * 60) / 60) * HOUR_ROW_HEIGHT;
              const height = Math.max(
                42,
                ((entry.endMinutes - entry.startMinutes) / 60) * HOUR_ROW_HEIGHT
              );

              return (
                <button
                  key={entry.entryId}
                  type="button"
                  className="absolute left-1.5 right-1.5 overflow-hidden rounded-2xl border border-[#9ec3df] bg-[#dff0fb] px-3 py-2 text-left text-[#1c4966] shadow-sm transition hover:bg-[#d1e8f7]"
                  style={{ top: `${top}px`, height: `${height}px` }}
                  onClick={() => props.onEntryClick(entry)}
                >
                  <span className="block text-xs font-semibold">
                    {entry.startTimeLocal} - {entry.endTimeLocal}
                  </span>
                  <span className="mt-1 block text-sm font-semibold">{entry.title}</span>
                  <span className="block text-xs text-[#335d77]">{entry.counterpartName}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MemberDiaryClient({ data }: MemberDiaryClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<MemberDiaryCalendarEntry | null>(null);
  const [isActionDialogOpen, setIsActionDialogOpen] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isMoveDialogOpen, setIsMoveDialogOpen] = useState(false);
  const [moveStage, setMoveStage] = useState<MoveStage>("lesson");
  const [moveDate, setMoveDate] = useState(data.selectedDate);
  const [moveStartTime, setMoveStartTime] = useState("09:00");
  const [moveEndTime, setMoveEndTime] = useState("10:00");
  const [seriesWeekday, setSeriesWeekday] = useState<number>(1);
  const [seriesStartDate, setSeriesStartDate] = useState(data.selectedDate);
  const [seriesStartTime, setSeriesStartTime] = useState("09:00");
  const [seriesEndTime, setSeriesEndTime] = useState("10:00");
  const [isLastLessonDialogOpen, setIsLastLessonDialogOpen] = useState(false);
  const [lastLessonDateDraft, setLastLessonDateDraft] = useState(data.selectedDate);
  const [confirmLastLessonOpen, setConfirmLastLessonOpen] = useState(false);

  function resetLessonActionDrafts(entry: MemberDiaryCalendarEntry) {
    setCancelReason("");
    setMoveDate(entry.localDate);
    setMoveStartTime(entry.startTimeLocal);
    setMoveEndTime(entry.endTimeLocal);
    setSeriesWeekday(dateToWeekday(entry.localDate));
    setSeriesStartDate(entry.localDate);
    setSeriesStartTime(entry.startTimeLocal);
    setSeriesEndTime(entry.endTimeLocal);
    setLastLessonDateDraft(entry.localDate);
  }

  function navigate(nextView: MemberDiaryView, nextDate: string) {
    router.push(memberScheduleRoute({ view: nextView, date: nextDate }));
  }

  function openEntryActions(entry: MemberDiaryCalendarEntry) {
    setSelectedEntry(entry);
    resetLessonActionDrafts(entry);
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsActionDialogOpen(true);
  }

  function runAction(
    runner: () => Promise<{ ok: boolean; message: string }>,
    onSuccess?: () => void
  ) {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await runner();
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message);
        onSuccess?.();
        router.refresh();
      })();
    });
  }

  function openMoveDialog() {
    if (!selectedEntry) {
      return;
    }

    setIsActionDialogOpen(false);
    setMoveStage(selectedEntry.canMoveSeries ? "scope" : "lesson");
    setIsMoveDialogOpen(true);
  }

  const selectedViewDays = data.view === "day" ? data.days.slice(0, 1) : data.days;

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      <section className="rounded-3xl border border-[#d4dce4] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Diary</h1>
            <p className="text-sm text-muted-foreground">
              Switch between a day, week, or month view of your upcoming lessons.
            </p>
          </div>

          <ViewSwitcher
            currentView={data.view}
            onChange={(view) => navigate(view, data.selectedDate)}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-base font-semibold text-[#1c4966]">{data.headerLabel}</p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => navigate(data.view, shiftDiaryDate(data.selectedDate, data.view, -1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => navigate(data.view, shiftDiaryDate(data.selectedDate, data.view, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {data.totalEntryCount === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No lessons are scheduled in this range yet.</p>
        ) : null}
      </section>

      {data.view === "month" ? (
        <MonthView days={data.days} onEntryClick={openEntryActions} />
      ) : (
        <TimeGridView
          days={selectedViewDays}
          startHour={data.timeSlotStartHour}
          endHour={data.timeSlotEndHour}
          onEntryClick={openEntryActions}
        />
      )}

      <Dialog open={isActionDialogOpen} onOpenChange={setIsActionDialogOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">{selectedEntry?.title}</DialogTitle>
            <DialogDescription>
              {selectedEntry
                ? `${selectedEntry.weekdayLabel}, ${selectedEntry.dateLabel} at ${selectedEntry.startTimeLocal} - ${selectedEntry.endTimeLocal}`
                : "Lesson actions"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              onClick={() => {
                setIsActionDialogOpen(false);
                setIsCancelDialogOpen(true);
              }}
              disabled={!selectedEntry}
            >
              Cancel lesson
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              onClick={openMoveDialog}
              disabled={!selectedEntry}
            >
              Move
            </Button>
            {selectedEntry?.canConnect && selectedEntry.connectHref ? (
              <Button asChild type="button" variant="outline" className="justify-start">
                <Link href={selectedEntry.connectHref}>Connect - Teams</Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" className="justify-start" disabled>
                Connect - Teams
              </Button>
            )}
            {selectedEntry?.detailsHref ? (
              <Button asChild type="button" variant="outline" className="justify-start">
                <Link href={selectedEntry.detailsHref}>Details</Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" className="justify-start" disabled>
                Details
              </Button>
            )}
            {selectedEntry?.canSetLastLesson ? (
              <Button
                type="button"
                variant="outline"
                className="justify-start"
                onClick={() => {
                  setIsActionDialogOpen(false);
                  setIsLastLessonDialogOpen(true);
                }}
              >
                Set Last Lesson
              </Button>
            ) : null}
          </div>

          {selectedEntry && !selectedEntry.detailsHref ? (
            <p className="text-sm text-muted-foreground">
              Detailed lesson pages are currently available for confirmed booking series.
            </p>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Cancel Lesson</DialogTitle>
            <DialogDescription>
              Add a reason so the other person sees why this lesson was cancelled.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="cancel-reason">Reason</Label>
            <Textarea
              id="cancel-reason"
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              rows={5}
              disabled={isPending}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsCancelDialogOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isPending || !selectedEntry}
              onClick={() =>
                selectedEntry
                  ? runAction(
                      () =>
                        cancelMemberDiaryLessonForSession(selectedEntry.lessonBookingId, {
                          reason: cancelReason
                        }),
                      () => {
                        setIsCancelDialogOpen(false);
                        setSelectedEntry(null);
                      }
                    )
                  : undefined
              }
            >
              Cancel lesson
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isMoveDialogOpen} onOpenChange={setIsMoveDialogOpen}>
        <DialogContent className="max-w-2xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Move Lesson</DialogTitle>
            <DialogDescription>
              {selectedEntry ? `Change the schedule for ${selectedEntry.title}.` : "Change the lesson schedule."}
            </DialogDescription>
          </DialogHeader>

          {moveStage === "scope" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#1c4966]">What would you like to move?</p>
                <p className="text-sm text-muted-foreground">
                  Choose whether this is just one lesson or the series going forward.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  className="rounded-2xl border border-[#c8d6e2] bg-white px-4 py-4 text-left transition hover:border-[#1c4966] hover:bg-[#f8fafc]"
                  onClick={() => setMoveStage("lesson")}
                >
                  <p className="text-sm font-semibold text-[#1c4966]">This lesson</p>
                  <p className="mt-1 text-sm text-muted-foreground">Move only the selected lesson.</p>
                </button>
                <button
                  type="button"
                  className="rounded-2xl border border-[#c8d6e2] bg-white px-4 py-4 text-left transition hover:border-[#1c4966] hover:bg-[#f8fafc]"
                  onClick={() => setMoveStage("seriesDay")}
                >
                  <p className="text-sm font-semibold text-[#1c4966]">The series</p>
                  <p className="mt-1 text-sm text-muted-foreground">Move this booking series going forward.</p>
                </button>
              </div>
            </div>
          ) : null}

          {moveStage === "lesson" ? (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="move-date">New date</Label>
                <Input
                  id="move-date"
                  type="date"
                  value={moveDate}
                  onChange={(event) => setMoveDate(event.target.value)}
                  disabled={isPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="move-start-time">Lesson start</Label>
                <Input
                  id="move-start-time"
                  type="time"
                  value={moveStartTime}
                  onChange={(event) => setMoveStartTime(event.target.value)}
                  disabled={isPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="move-end-time">Lesson end</Label>
                <Input
                  id="move-end-time"
                  type="time"
                  value={moveEndTime}
                  onChange={(event) => setMoveEndTime(event.target.value)}
                  disabled={isPending}
                />
              </div>
            </div>
          ) : null}

          {moveStage === "lessonConfirm" ? (
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
              <p className="font-semibold">Move this lesson</p>
              <p className="mt-2 text-muted-foreground">
                {moveDate} at {moveStartTime} - {moveEndTime}
              </p>
            </div>
          ) : null}

          {moveStage === "seriesDay" ? (
            selectedEntry?.repeatUnit === "days" ? (
              <div className="space-y-2">
                <Label htmlFor="series-start-date">New series start date</Label>
                <Input
                  id="series-start-date"
                  type="date"
                  value={seriesStartDate}
                  onChange={(event) => setSeriesStartDate(event.target.value)}
                  disabled={isPending}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[#1c4966]">Which day should the series move to?</p>
                  <p className="text-sm text-muted-foreground">
                    The new lesson day will be used for this booking going forward.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {WEEKDAY_OPTIONS.map((weekday) => (
                    <button
                      key={weekday.value}
                      type="button"
                      className={cn(
                        "rounded-2xl border px-4 py-3 text-left transition",
                        seriesWeekday === weekday.value
                          ? "border-[#1c4966] bg-[#eef5fb] text-[#1c4966]"
                          : "border-[#c8d6e2] bg-white text-muted-foreground hover:border-[#1c4966] hover:bg-[#f8fafc]"
                      )}
                      onClick={() => setSeriesWeekday(weekday.value)}
                    >
                      {weekday.label}
                    </button>
                  ))}
                </div>
              </div>
            )
          ) : null}

          {moveStage === "seriesTime" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="series-start-time">Lesson start</Label>
                <Input
                  id="series-start-time"
                  type="time"
                  value={seriesStartTime}
                  onChange={(event) => setSeriesStartTime(event.target.value)}
                  disabled={isPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="series-end-time">Lesson end</Label>
                <Input
                  id="series-end-time"
                  type="time"
                  value={seriesEndTime}
                  onChange={(event) => setSeriesEndTime(event.target.value)}
                  disabled={isPending}
                />
              </div>
            </div>
          ) : null}

          {moveStage === "seriesConfirm" ? (
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
              <p className="font-semibold">Move the series</p>
              <p className="mt-2 text-muted-foreground">
                {selectedEntry?.repeatUnit === "days"
                  ? `New series start: ${seriesStartDate}`
                  : `New lesson day: ${WEEKDAY_OPTIONS.find((option) => option.value === seriesWeekday)?.label ?? "Not set"}`}
              </p>
              <p className="mt-1 text-muted-foreground">
                New time: {seriesStartTime} - {seriesEndTime}
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (moveStage === "scope") {
                  setIsMoveDialogOpen(false);
                  return;
                }

                if (moveStage === "lesson") {
                  setMoveStage(selectedEntry?.canMoveSeries ? "scope" : "lesson");
                  if (!selectedEntry?.canMoveSeries) {
                    setIsMoveDialogOpen(false);
                  }
                  return;
                }

                if (moveStage === "lessonConfirm") {
                  setMoveStage("lesson");
                  return;
                }

                if (moveStage === "seriesDay") {
                  setMoveStage("scope");
                  return;
                }

                if (moveStage === "seriesTime") {
                  setMoveStage("seriesDay");
                  return;
                }

                setMoveStage("seriesTime");
              }}
              disabled={isPending}
            >
              Back
            </Button>

            {moveStage === "lesson" ? (
              <Button type="button" onClick={() => setMoveStage("lessonConfirm")} disabled={isPending}>
                Continue
              </Button>
            ) : null}

            {moveStage === "lessonConfirm" ? (
              <Button
                type="button"
                disabled={isPending || !selectedEntry}
                onClick={() =>
                  selectedEntry
                    ? runAction(
                        () =>
                          moveMemberDiaryLessonForSession(selectedEntry.lessonBookingId, {
                            localDate: moveDate,
                            startTimeLocal: moveStartTime,
                            endTimeLocal: moveEndTime
                          }),
                        () => {
                          setIsMoveDialogOpen(false);
                          setSelectedEntry(null);
                        }
                      )
                    : undefined
                }
              >
                Move lesson
              </Button>
            ) : null}

            {moveStage === "seriesDay" ? (
              <Button type="button" onClick={() => setMoveStage("seriesTime")} disabled={isPending}>
                Continue
              </Button>
            ) : null}

            {moveStage === "seriesTime" ? (
              <Button type="button" onClick={() => setMoveStage("seriesConfirm")} disabled={isPending}>
                Continue
              </Button>
            ) : null}

            {moveStage === "seriesConfirm" ? (
              <Button
                type="button"
                disabled={isPending || !selectedEntry}
                onClick={() =>
                  selectedEntry
                    ? runAction(
                        () =>
                          moveMemberDiaryBookingSeriesForSession(selectedEntry.lessonBookingId, {
                            startTimeLocal: seriesStartTime,
                            endTimeLocal: seriesEndTime,
                            weekday: selectedEntry.repeatUnit === "weeks" ? seriesWeekday : null,
                            startDate: selectedEntry.repeatUnit === "days" ? seriesStartDate : null
                          }),
                        () => {
                          setIsMoveDialogOpen(false);
                          setSelectedEntry(null);
                        }
                      )
                    : undefined
                }
              >
                Move series
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isLastLessonDialogOpen} onOpenChange={setIsLastLessonDialogOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Set Last Lesson</DialogTitle>
            <DialogDescription>
              Choose the last lesson date for this open-ended booking.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="last-lesson-date">Last lesson date</Label>
            <Input
              id="last-lesson-date"
              type="date"
              value={lastLessonDateDraft}
              min={data.currentDate}
              onChange={(event) => setLastLessonDateDraft(event.target.value)}
              disabled={isPending}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsLastLessonDialogOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setIsLastLessonDialogOpen(false);
                setConfirmLastLessonOpen(true);
              }}
              disabled={isPending}
            >
              Set Date
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmLastLessonOpen} onOpenChange={setConfirmLastLessonOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Confirm Last Lesson Date</DialogTitle>
            <DialogDescription>
              Lessons after {lastLessonDateDraft} will be removed and any missing lessons up to that date will be created.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmLastLessonOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isPending || !selectedEntry?.bookingId}
              onClick={() =>
                selectedEntry?.bookingId
                  ? runAction(
                      () =>
                        setMemberBookingLastLessonDateForSession(selectedEntry.bookingId!, {
                          lastLessonDate: lastLessonDateDraft
                        }),
                      () => {
                        setConfirmLastLessonOpen(false);
                        setSelectedEntry(null);
                      }
                    )
                  : undefined
              }
            >
              Confirm Date
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
