"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { createPublicBookingRequestForSession } from "@/lib/member/booking-request-actions";
import type {
  TutorWeeklyAvailabilityDay,
  TutorWeeklyAvailabilityWindow
} from "@/lib/member/availability-models";
import {
  formatDateOnlyForCompactDisplay,
  formatDateOnlyForWeekdayDisplay,
  formatTimeLocalForDisplay
} from "@/lib/member/availability-rules";
import type { BookingRequestLessonLocation } from "@/lib/member/booking-request-shared";
import { formatBookingRequestLessonLocationLabel } from "@/lib/member/booking-request-shared";
import type { PublicTutorAvailabilityPanel } from "@/lib/member/public-tutor-profile-data";
import type { UserSubject } from "@/lib/member/subject-shared";
import { parseTimeLocal } from "@/lib/member/availability-time";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

type BookingRequestDialogProps = {
  tutorUserId: number;
  preferredName: string;
  availability: PublicTutorAvailabilityPanel;
  subjects: UserSubject[];
};

type SubjectGroup = {
  subjectId: number;
  subject: string;
  levels: Array<{ subLevelId: number; levelItem: string }>;
};

type RepeatMode = "one-off" | "repeat";
type RepeatUnit = "days" | "weeks";
type RepeatEndMode = "open-ended" | "last-day";

const TOTAL_STEPS = 6;
const LESSON_LOCATION_OPTIONS: Array<{
  value: BookingRequestLessonLocation;
  title: string;
  description: string;
}> = [
  {
    value: "tutorOffice",
    title: "Tutor's office",
    description: "The lessons will take place at the tutor's office."
  },
  {
    value: "studentHome",
    title: "Student's home",
    description: "The tutor will travel to the student's home for the lessons."
  },
  {
    value: "online",
    title: "Online",
    description: "The tutor will provide the online lesson details after accepting."
  }
];

function padTime(value: number): string {
  return String(value).padStart(2, "0");
}

function toMinutes(time: string): number | null {
  const parsed = parseTimeLocal(time);
  if (!parsed) {
    return null;
  }

  return parsed.hour * 60 + parsed.minute;
}

function toTimeLabel(minutes: number): string {
  return `${padTime(Math.floor(minutes / 60))}:${padTime(minutes % 60)}`;
}

function addMinutesToTimeLocal(time: string, minutesToAdd: number): string | null {
  const minutes = toMinutes(time);
  if (minutes === null) {
    return null;
  }

  const nextMinutes = minutes + minutesToAdd;
  if (nextMinutes < 0 || nextMinutes > 23 * 60 + 59) {
    return null;
  }

  return toTimeLabel(nextMinutes);
}

function formatLongDateLabel(localDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC"
  }).format(new Date(`${localDate}T00:00:00Z`));
}

function getWindowKey(window: TutorWeeklyAvailabilityWindow, index: number): string {
  return `${window.startTimeLocal}-${window.endTimeLocal}-${window.bookingMode}-${index}`;
}

function getDefaultEndTime(window: TutorWeeklyAvailabilityWindow): string {
  const startMinutes = toMinutes(window.startTimeLocal);
  const endMinutes = toMinutes(window.endTimeLocal);

  if (startMinutes === null || endMinutes === null) {
    return window.endTimeLocal;
  }

  const preferredEndMinutes = Math.min(startMinutes + 60, endMinutes);
  return toTimeLabel(preferredEndMinutes);
}

function getLatestStartTimeLocal(window: TutorWeeklyAvailabilityWindow): string {
  return addMinutesToTimeLocal(window.endTimeLocal, -1) ?? window.endTimeLocal;
}

function getEarliestEndTimeLocal(startTimeLocal: string): string {
  return addMinutesToTimeLocal(startTimeLocal, 1) ?? startTimeLocal;
}

function getAdjustedEndTimeForStart(
  window: TutorWeeklyAvailabilityWindow,
  nextStartTimeLocal: string,
  currentEndTimeLocal: string
): string {
  const nextStartMinutes = toMinutes(nextStartTimeLocal);
  const currentEndMinutes = toMinutes(currentEndTimeLocal);
  const windowEndMinutes = toMinutes(window.endTimeLocal);

  if (nextStartMinutes === null || windowEndMinutes === null) {
    return currentEndTimeLocal;
  }

  if (
    currentEndMinutes !== null &&
    currentEndMinutes > nextStartMinutes &&
    currentEndMinutes <= windowEndMinutes
  ) {
    return currentEndTimeLocal;
  }

  const adjustedEndMinutes = Math.min(nextStartMinutes + 60, windowEndMinutes);
  return adjustedEndMinutes > nextStartMinutes ? toTimeLabel(adjustedEndMinutes) : window.endTimeLocal;
}

function buildInitialDialogState(availability: PublicTutorAvailabilityPanel) {
  const initialDay = availability.days.find((day) => day.windows.length > 0) ?? null;
  const initialWindow = initialDay?.windows[0] ?? null;

  return {
    selectedDate: initialDay?.localDate ?? "",
    selectedWindowKey: initialWindow ? getWindowKey(initialWindow, 0) : null,
    preferredStartTimeLocal: initialWindow?.startTimeLocal ?? "",
    preferredEndTimeLocal: initialWindow ? getDefaultEndTime(initialWindow) : "",
    repeatMode: "one-off" as RepeatMode,
    repeatEvery: "1",
    repeatUnit: "weeks" as RepeatUnit,
    repeatEndMode: "open-ended" as RepeatEndMode,
    repeatEndDate: initialDay?.localDate ?? "",
    subjectId: "",
    subLevelId: "",
    lessonLocation: null as BookingRequestLessonLocation | null,
    message: ""
  };
}

function groupSubjects(subjects: UserSubject[]): SubjectGroup[] {
  const grouped = new Map<number, SubjectGroup>();

  for (const row of subjects) {
    const existing = grouped.get(row.subjectId);
    if (existing) {
      if (!existing.levels.some((level) => level.subLevelId === row.subLevelId)) {
        existing.levels.push({ subLevelId: row.subLevelId, levelItem: row.levelItem });
      }
      continue;
    }

    grouped.set(row.subjectId, {
      subjectId: row.subjectId,
      subject: row.subject,
      levels: [{ subLevelId: row.subLevelId, levelItem: row.levelItem }]
    });
  }

  return Array.from(grouped.values())
    .map((group) => ({
      ...group,
      levels: [...group.levels].sort((left, right) => left.levelItem.localeCompare(right.levelItem))
    }))
    .sort((left, right) => left.subject.localeCompare(right.subject));
}

function isSelectedTimeRangeInsideWindow(
  window: TutorWeeklyAvailabilityWindow | null,
  preferredStartTimeLocal: string,
  preferredEndTimeLocal: string
): boolean {
  if (!window) {
    return false;
  }

  const windowStartMinutes = toMinutes(window.startTimeLocal);
  const windowEndMinutes = toMinutes(window.endTimeLocal);
  const preferredStartMinutes = toMinutes(preferredStartTimeLocal);
  const preferredEndMinutes = toMinutes(preferredEndTimeLocal);

  return (
    windowStartMinutes !== null &&
    windowEndMinutes !== null &&
    preferredStartMinutes !== null &&
    preferredEndMinutes !== null &&
    preferredStartMinutes >= windowStartMinutes &&
    preferredEndMinutes <= windowEndMinutes &&
    preferredStartMinutes < preferredEndMinutes
  );
}

function getBookingModeHint(window: TutorWeeklyAvailabilityWindow): string {
  return window.bookingMode === "direct"
    ? "You can request a lesson within this time block."
    : "Tutor is available during this window.";
}

function formatLevelLabel(levelItem: string): string {
  const normalized = levelItem.trim().toLowerCase().replace(/\s+/g, "");

  if (
    normalized === "gcse/nats3-5" ||
    normalized === "gcse/nat3-5" ||
    normalized === "gcse/national3-5"
  ) {
    return "GCSE / National 3-5";
  }

  return levelItem;
}

function getRepeatSummary(repeatMode: RepeatMode, repeatEvery: string, repeatUnit: RepeatUnit): string {
  if (repeatMode === "one-off") {
    return "One-off lesson";
  }

  const repeatValue = Number.parseInt(repeatEvery, 10);
  if (!Number.isInteger(repeatValue) || repeatValue <= 1) {
    return repeatUnit === "days" ? "Every day" : "Every week";
  }

  return `Every ${repeatValue} ${repeatUnit}`;
}

function getRepeatPatternLabel(repeatEvery: string, repeatUnit: RepeatUnit): string {
  const repeatValue = Number.parseInt(repeatEvery, 10);
  const safeRepeatValue = Number.isInteger(repeatValue) && repeatValue > 0 ? repeatValue : 1;
  const unitLabel =
    repeatUnit === "days"
      ? safeRepeatValue === 1 ? "day" : "days"
      : safeRepeatValue === 1 ? "week" : "weeks";

  return `Every ${safeRepeatValue} ${unitLabel}`;
}

function getRepeatEndLabel(repeatMode: RepeatMode, repeatEndMode: RepeatEndMode, repeatEndDate: string): string {
  if (repeatMode !== "repeat") {
    return "One-off only";
  }

  if (repeatEndMode === "open-ended") {
    return "Open ended";
  }

  return repeatEndDate ? `Last day ${formatLongDateLabel(repeatEndDate)}` : "Last day not set";
}

export function BookingRequestDialog({
  tutorUserId,
  preferredName,
  availability,
  subjects
}: BookingRequestDialogProps) {
  const router = useRouter();
  const subjectGroups = groupSubjects(subjects);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => buildInitialDialogState(availability).selectedDate);
  const [selectedWindowKey, setSelectedWindowKey] = useState<string | null>(
    () => buildInitialDialogState(availability).selectedWindowKey
  );
  const [preferredStartTimeLocal, setPreferredStartTimeLocal] = useState(
    () => buildInitialDialogState(availability).preferredStartTimeLocal
  );
  const [preferredEndTimeLocal, setPreferredEndTimeLocal] = useState(
    () => buildInitialDialogState(availability).preferredEndTimeLocal
  );
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(() => buildInitialDialogState(availability).repeatMode);
  const [repeatEvery, setRepeatEvery] = useState(() => buildInitialDialogState(availability).repeatEvery);
  const [repeatUnit, setRepeatUnit] = useState<RepeatUnit>(() => buildInitialDialogState(availability).repeatUnit);
  const [repeatEndMode, setRepeatEndMode] = useState<RepeatEndMode>(
    () => buildInitialDialogState(availability).repeatEndMode
  );
  const [repeatEndDate, setRepeatEndDate] = useState(() => buildInitialDialogState(availability).repeatEndDate);
  const [subjectId, setSubjectId] = useState(() => buildInitialDialogState(availability).subjectId);
  const [subLevelId, setSubLevelId] = useState(() => buildInitialDialogState(availability).subLevelId);
  const [lessonLocation, setLessonLocation] = useState<BookingRequestLessonLocation | null>(
    () => buildInitialDialogState(availability).lessonLocation
  );
  const [message, setMessage] = useState(() => buildInitialDialogState(availability).message);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [requestSent, setRequestSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  const availableDays = availability.days.filter((day) => day.windows.length > 0);
  const selectedDay =
    availability.days.find((day) => day.localDate === selectedDate) ?? availableDays[0] ?? null;
  const selectedWindows = selectedDay?.windows ?? [];
  const selectedWindow =
    selectedWindows.find((window, index) => getWindowKey(window, index) === selectedWindowKey) ??
    selectedWindows[0] ??
    null;
  const selectedSubjectGroup =
    subjectId.length > 0
      ? subjectGroups.find((group) => String(group.subjectId) === subjectId) ?? null
      : null;
  const selectedLevel =
    selectedSubjectGroup && subLevelId.length > 0
      ? selectedSubjectGroup.levels.find((level) => String(level.subLevelId) === subLevelId) ?? null
      : null;
  const timeStep = 2;
  const subjectStep = 3;
  const locationStep = 4;
  const messageStep = 5;

  function resetForm() {
    const initialState = buildInitialDialogState(availability);
    setStep(0);
    setSelectedDate(initialState.selectedDate);
    setSelectedWindowKey(initialState.selectedWindowKey);
    setPreferredStartTimeLocal(initialState.preferredStartTimeLocal);
    setPreferredEndTimeLocal(initialState.preferredEndTimeLocal);
    setRepeatMode(initialState.repeatMode);
    setRepeatEvery(initialState.repeatEvery);
    setRepeatUnit(initialState.repeatUnit);
    setRepeatEndMode(initialState.repeatEndMode);
    setRepeatEndDate(initialState.repeatEndDate);
    setSubjectId(initialState.subjectId);
    setSubLevelId(initialState.subLevelId);
    setLessonLocation(initialState.lessonLocation);
    setMessage(initialState.message);
    setErrorMessage(null);
    setRequestSent(false);
  }

  function closeDialog() {
    setOpen(false);
    resetForm();
  }

  function handleDaySelection(day: TutorWeeklyAvailabilityDay) {
    if (day.windows.length === 0) {
      return;
    }

    const firstWindow = day.windows[0];
    setSelectedDate(day.localDate);
    setSelectedWindowKey(getWindowKey(firstWindow, 0));
    setPreferredStartTimeLocal(firstWindow.startTimeLocal);
    setPreferredEndTimeLocal(getDefaultEndTime(firstWindow));
    setRepeatEndDate((currentValue) =>
      currentValue.length === 0 || currentValue < day.localDate ? day.localDate : currentValue
    );
    setErrorMessage(null);
  }

  function handleWindowSelection(window: TutorWeeklyAvailabilityWindow, index: number) {
    setSelectedWindowKey(getWindowKey(window, index));
    setPreferredStartTimeLocal(window.startTimeLocal);
    setPreferredEndTimeLocal(getDefaultEndTime(window));
    setErrorMessage(null);
  }

  function handlePreferredStartTimeChange(nextStartTimeLocal: string) {
    setPreferredStartTimeLocal(nextStartTimeLocal);
    setPreferredEndTimeLocal((currentEndTimeLocal) =>
      selectedWindow
        ? getAdjustedEndTimeForStart(selectedWindow, nextStartTimeLocal, currentEndTimeLocal)
        : currentEndTimeLocal
    );
    setErrorMessage(null);
  }

  function handleRepeatSelection(nextMode: RepeatMode) {
    setRepeatMode(nextMode);
    setErrorMessage(null);

    if (nextMode === "one-off") {
      setRepeatEvery("1");
      setRepeatUnit("weeks");
      setRepeatEndMode("open-ended");
    }
  }

  function handleTimeStepContinue() {
    if (!isSelectedTimeRangeInsideWindow(selectedWindow, preferredStartTimeLocal, preferredEndTimeLocal)) {
      setErrorMessage("Choose a start and end time within the tutor's available window.");
      return;
    }

    setErrorMessage(null);
    setStep(subjectStep);
  }

  function handleSubmit() {
    if (!selectedDay || !selectedWindow) {
      setErrorMessage("Choose an available lesson day and time before sending the request.");
      return;
    }

    if (!isSelectedTimeRangeInsideWindow(selectedWindow, preferredStartTimeLocal, preferredEndTimeLocal)) {
      setErrorMessage("Choose a start and end time within the tutor's available window.");
      return;
    }

    if (!selectedSubjectGroup) {
      setErrorMessage("Choose the subject you would like help with.");
      return;
    }

    if (!selectedLevel) {
      setErrorMessage("Choose the level you would like help with.");
      return;
    }

    if (!lessonLocation) {
      setErrorMessage("Choose where the lesson should be held before sending the request.");
      return;
    }

    setErrorMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await createPublicBookingRequestForSession(tutorUserId, {
          selectedDate: selectedDay.localDate,
          repeatMode,
          repeatEvery,
          repeatUnit: repeatMode === "repeat" ? repeatUnit : null,
          repeatEndMode,
          repeatEndDate: repeatMode === "repeat" && repeatEndMode === "last-day" ? repeatEndDate : null,
          preferredStartTimeLocal,
          preferredEndTimeLocal,
          subjectId,
          subLevelId,
          lessonLocation,
          message
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setRequestSent(true);
        router.refresh();
      })();
    });
  }

  function renderQuestionBody() {
    if (step === 0) {
      return (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">Which day would you like the lesson on?</p>
            <p className="text-sm text-muted-foreground">
              Pick from the days that already show tutoring availability in this week.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Greyed-out days are not available for this tutor.
            </p>
          </div>

          {availableDays.length === 0 ? (
            <Alert>
              <AlertDescription>
                No lesson days are available in this week yet. Move the availability week on the profile and try again.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {availability.days.map((day) => {
                const isAvailable = day.windows.length > 0;
                const isSelected = day.localDate === selectedDate;
                let dayStatusLabel = "available";
                if (!isAvailable) {
                  dayStatusLabel = "unavailable for this tutor";
                } else if (isSelected) {
                  dayStatusLabel = "selected";
                }

                return (
                  <button
                    key={day.localDate}
                    type="button"
                    aria-disabled={!isAvailable}
                    aria-pressed={isSelected && isAvailable}
                    aria-label={`${formatDateOnlyForWeekdayDisplay(day.localDate)} ${formatDateOnlyForCompactDisplay(
                      day.localDate
                    )}: ${dayStatusLabel}`}
                    className={cn(
                      "rounded-2xl border px-4 py-4 text-left transition",
                      isAvailable
                        ? "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
                        : "cursor-not-allowed border-[#e5edf5] bg-[#f8fafc] text-muted-foreground opacity-65",
                      isSelected && isAvailable && "border-[#008f83] bg-[#ecfbfa] shadow-sm ring-2 ring-[#008f83]/15"
                    )}
                    onClick={() => {
                      if (!isAvailable) {
                        return;
                      }

                      handleDaySelection(day);
                    }}
                    disabled={isPending}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="text-sm font-semibold text-[#1c4966]">
                        {formatDateOnlyForWeekdayDisplay(day.localDate)}
                      </span>
                      {isSelected && isAvailable ? (
                        <Check className="h-4 w-4 flex-shrink-0 text-[#008f83]" aria-hidden="true" />
                      ) : null}
                    </span>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDateOnlyForCompactDisplay(day.localDate)}
                    </p>
                    {!isAvailable ? (
                      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Unavailable
                      </p>
                    ) : isSelected ? (
                      <p className="mt-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#008f83]">
                        Selected
                      </p>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (step === 1) {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">Is this a one-off or repeat lesson?</p>
            <p className="text-sm text-muted-foreground">
              Choose whether this is a single lesson or the start of a regular arrangement. Repeat lesson requests can
              be adjusted with the tutor before anything is confirmed.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={repeatMode === "one-off"}
              className={cn(
                "rounded-2xl border px-4 py-4 text-left transition",
                repeatMode === "one-off"
                  ? "border-[#008f83] bg-[#ecfbfa] shadow-sm ring-2 ring-[#008f83]/15"
                  : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
              )}
              onClick={() => handleRepeatSelection("one-off")}
              disabled={isPending}
            >
              <span className="flex items-start justify-between gap-3">
                <span>
                  <span className="block text-sm font-semibold text-[#1c4966]">One-off lesson</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    Request a single lesson on the selected day.
                  </span>
                </span>
                {repeatMode === "one-off" ? <Check className="h-5 w-5 flex-shrink-0 text-[#008f83]" /> : null}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={repeatMode === "repeat"}
              className={cn(
                "rounded-2xl border px-4 py-4 text-left transition",
                repeatMode === "repeat"
                  ? "border-[#008f83] bg-[#ecfbfa] shadow-sm ring-2 ring-[#008f83]/15"
                  : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
              )}
              onClick={() => handleRepeatSelection("repeat")}
              disabled={isPending}
            >
              <span className="flex items-start justify-between gap-3">
                <span>
                  <span className="block text-sm font-semibold text-[#1c4966]">Repeat lesson</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    Ask for an ongoing lesson pattern from this starting day.
                  </span>
                </span>
                {repeatMode === "repeat" ? <Check className="h-5 w-5 flex-shrink-0 text-[#008f83]" /> : null}
              </span>
            </button>
          </div>

        </div>
      );
    }

    if (step === 2 && repeatMode === "repeat") {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">How should the lesson repeat?</p>
            <p className="text-sm text-muted-foreground">
              Set the repeat interval and choose whether the request is open ended or finishes on a last day.
            </p>
          </div>

          <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <div className="grid gap-4 md:grid-cols-[140px_minmax(0,1fr)] md:items-end">
              <div className="space-y-2">
                <Label htmlFor="request-repeat-every">Repeat every</Label>
                <Input
                  id="request-repeat-every"
                  type="number"
                  min={1}
                  max={52}
                  value={repeatEvery}
                  onChange={(event) => setRepeatEvery(event.target.value)}
                  disabled={isPending}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={repeatUnit === "days"}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left text-sm transition",
                    repeatUnit === "days"
                      ? "border-[#1c4966] bg-[#eef5fb] text-[#1c4966] shadow-sm"
                      : "border-[#c8d6e2] bg-white text-muted-foreground hover:border-[#1c4966] hover:bg-[#f8fafc]"
                  )}
                  onClick={() => setRepeatUnit("days")}
                  disabled={isPending}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span>Every n days</span>
                    {repeatUnit === "days" ? <Check className="h-4 w-4" /> : null}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={repeatUnit === "weeks"}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left text-sm transition",
                    repeatUnit === "weeks"
                      ? "border-[#1c4966] bg-[#eef5fb] text-[#1c4966] shadow-sm"
                      : "border-[#c8d6e2] bg-white text-muted-foreground hover:border-[#1c4966] hover:bg-[#f8fafc]"
                  )}
                  onClick={() => setRepeatUnit("weeks")}
                  disabled={isPending}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span>Every n weeks</span>
                    {repeatUnit === "weeks" ? <Check className="h-4 w-4" /> : null}
                  </span>
                </button>
              </div>
            </div>

            <p className="text-sm font-medium text-[#1c4966]">
              Selected pattern: {getRepeatPatternLabel(repeatEvery, repeatUnit)}
            </p>

            <div className="space-y-3 rounded-2xl border border-[#d4dce4] bg-white p-4">
              <div>
                <p className="text-sm font-semibold text-[#1c4966]">Repeat ends</p>
                <p className="text-sm text-muted-foreground">
                  Choose whether the repeating request is open ended or finishes on a last day.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={repeatEndMode === "open-ended"}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left text-sm transition",
                    repeatEndMode === "open-ended"
                      ? "border-[#1c4966] bg-[#eef5fb] text-[#1c4966] shadow-sm"
                      : "border-[#c8d6e2] bg-white text-muted-foreground hover:border-[#1c4966] hover:bg-[#f8fafc]"
                  )}
                  onClick={() => setRepeatEndMode("open-ended")}
                  disabled={isPending}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span>Open ended</span>
                    {repeatEndMode === "open-ended" ? <Check className="h-4 w-4" /> : null}
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={repeatEndMode === "last-day"}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left text-sm transition",
                    repeatEndMode === "last-day"
                      ? "border-[#1c4966] bg-[#eef5fb] text-[#1c4966] shadow-sm"
                      : "border-[#c8d6e2] bg-white text-muted-foreground hover:border-[#1c4966] hover:bg-[#f8fafc]"
                  )}
                  onClick={() => setRepeatEndMode("last-day")}
                  disabled={isPending}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span>Last day</span>
                    {repeatEndMode === "last-day" ? <Check className="h-4 w-4" /> : null}
                  </span>
                </button>
              </div>

              {repeatEndMode === "last-day" ? (
                <div className="space-y-2">
                  <Label htmlFor="request-repeat-last-day">Last day</Label>
                  <Input
                    id="request-repeat-last-day"
                    type="date"
                    min={selectedDay?.localDate || undefined}
                    value={repeatEndDate}
                    onChange={(event) => setRepeatEndDate(event.target.value)}
                    disabled={isPending}
                  />
                </div>
              ) : null}

              <p className="text-sm text-muted-foreground">
                The request will start on {selectedDay ? formatLongDateLabel(selectedDay.localDate) : "the selected day"} and end {repeatEndMode === "open-ended" ? "when you and the tutor decide to stop." : repeatEndDate ? `on ${formatLongDateLabel(repeatEndDate)}.` : "on the last day you choose."}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-sm font-semibold text-[#1c4966]">What time would you like the lesson?</p>
              <p className="text-sm text-muted-foreground">
                Choose a start and end time within the tutor&apos;s available window.
              </p>
            </div>

            {selectedDay ? (
              <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] px-4 py-3 text-sm text-[#1c4966]">
                {formatLongDateLabel(selectedDay.localDate)}
              </div>
            ) : null}

            <div className="grid gap-3">
              {selectedWindows.map((window, index) => {
                const windowKey = getWindowKey(window, index);
                const isSelected = windowKey === selectedWindowKey;

                return (
                  <button
                    key={windowKey}
                    type="button"
                    aria-pressed={isSelected}
                    className={cn(
                      "rounded-2xl border px-4 py-4 text-left transition",
                      isSelected
                        ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                        : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
                    )}
                    onClick={() => handleWindowSelection(window, index)}
                    disabled={isPending}
                  >
                    <p className="text-sm font-semibold text-[#1c4966]">
                      {formatTimeLocalForDisplay(window.startTimeLocal)} - {formatTimeLocalForDisplay(window.endTimeLocal)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{getBookingModeHint(window)}</p>
                  </button>
                );
              })}
            </div>

            {selectedWindow ? (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="request-repeat-lesson-start-time">Lesson start</Label>
                  <Input
                    id="request-repeat-lesson-start-time"
                    type="time"
                    min={selectedWindow.startTimeLocal}
                    max={getLatestStartTimeLocal(selectedWindow)}
                    step={60}
                    value={preferredStartTimeLocal}
                    onChange={(event) => handlePreferredStartTimeChange(event.target.value)}
                    disabled={isPending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="request-repeat-lesson-end-time">Lesson end</Label>
                  <Input
                    id="request-repeat-lesson-end-time"
                    type="time"
                    min={getEarliestEndTimeLocal(preferredStartTimeLocal)}
                    max={selectedWindow.endTimeLocal}
                    step={60}
                    value={preferredEndTimeLocal}
                    onChange={(event) => {
                      setPreferredEndTimeLocal(event.target.value);
                      setErrorMessage(null);
                    }}
                    disabled={isPending}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    if (step === timeStep) {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">What time would you like the lesson?</p>
            <p className="text-sm text-muted-foreground">
              Choose a start and end time within the tutor&apos;s available window.
            </p>
          </div>

          {selectedDay ? (
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] px-4 py-3 text-sm text-[#1c4966]">
              {formatLongDateLabel(selectedDay.localDate)}
            </div>
          ) : null}

          <div className="grid gap-3">
            {selectedWindows.map((window, index) => {
              const windowKey = getWindowKey(window, index);
              const isSelected = windowKey === selectedWindowKey;

              return (
                <button
                  key={windowKey}
                  type="button"
                  aria-pressed={isSelected}
                  className={cn(
                    "rounded-2xl border px-4 py-4 text-left transition",
                    isSelected
                      ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                      : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
                  )}
                  onClick={() => handleWindowSelection(window, index)}
                  disabled={isPending}
                >
                  <p className="text-sm font-semibold text-[#1c4966]">
                    {formatTimeLocalForDisplay(window.startTimeLocal)} - {formatTimeLocalForDisplay(window.endTimeLocal)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{getBookingModeHint(window)}</p>
                </button>
              );
            })}
          </div>

          {selectedWindow ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="request-lesson-start-time">Lesson start</Label>
                <Input
                  id="request-lesson-start-time"
                  type="time"
                  min={selectedWindow.startTimeLocal}
                  max={getLatestStartTimeLocal(selectedWindow)}
                  step={60}
                  value={preferredStartTimeLocal}
                  onChange={(event) => handlePreferredStartTimeChange(event.target.value)}
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="request-lesson-end-time">Lesson end</Label>
                <Input
                  id="request-lesson-end-time"
                  type="time"
                  min={getEarliestEndTimeLocal(preferredStartTimeLocal)}
                  max={selectedWindow.endTimeLocal}
                  step={60}
                  value={preferredEndTimeLocal}
                  onChange={(event) => {
                    setPreferredEndTimeLocal(event.target.value);
                    setErrorMessage(null);
                  }}
                  disabled={isPending}
                />
              </div>
            </div>
          ) : null}
        </div>
      );
    }

    if (step === subjectStep) {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">What subject and level do you need?</p>
            <p className="text-sm text-muted-foreground">
              Choose one of the subjects {preferredName} teaches, then pick the level for this request.
            </p>
          </div>

          {subjectGroups.length === 0 ? (
            <Alert variant="destructive">
              <AlertDescription>
                This tutor does not have any subjects available for booking requests yet.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <div className="space-y-2">
                <Label htmlFor="request-booking-subject">Subject</Label>
                <Select
                  value={subjectId}
                  onValueChange={(value) => {
                    setSubjectId(value);
                    setSubLevelId("");
                    setErrorMessage(null);
                  }}
                  disabled={isPending}
                >
                  <SelectTrigger id="request-booking-subject" className="bg-white">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjectGroups.map((group) => (
                      <SelectItem key={group.subjectId} value={String(group.subjectId)}>
                        {group.subject}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="request-booking-level">Level</Label>
                <Select
                  value={subLevelId}
                  onValueChange={(value) => {
                    setSubLevelId(value);
                    setErrorMessage(null);
                  }}
                  disabled={isPending || !selectedSubjectGroup}
                >
                  <SelectTrigger id="request-booking-level" className="bg-white">
                    <SelectValue placeholder={selectedSubjectGroup ? "Select level" : "Select subject first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedSubjectGroup?.levels.map((level) => (
                      <SelectItem key={level.subLevelId} value={String(level.subLevelId)}>
                        {formatLevelLabel(level.levelItem)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (step === locationStep) {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">Where should the lessons be held?</p>
            <p className="text-sm text-muted-foreground">
              Choose where the lessons should take place before you add the final message.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {LESSON_LOCATION_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={lessonLocation === option.value}
                className={cn(
                  "rounded-2xl border px-4 py-4 text-left transition",
                  lessonLocation === option.value
                    ? "border-[#008f83] bg-[#ecfbfa] shadow-sm ring-2 ring-[#008f83]/15"
                    : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
                )}
                onClick={() => {
                  setLessonLocation(option.value);
                  setErrorMessage(null);
                }}
                disabled={isPending}
              >
                <p className="text-sm font-semibold text-[#1c4966]">{option.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{option.description}</p>
              </button>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-[#1c4966]">Message for the tutor</p>
          <p className="text-sm text-muted-foreground">
            Optionally share what support you need, what the lesson is for, and anything else the tutor should know.
          </p>
        </div>

        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
          <p className="font-semibold">Request summary</p>
          <div className="mt-3 space-y-2 text-muted-foreground">
            <p>
              <span className="font-medium text-[#1c4966]">Day:</span>{" "}
              {selectedDay ? formatLongDateLabel(selectedDay.localDate) : "Not selected"}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Pattern:</span>{" "}
              {getRepeatSummary(repeatMode, repeatEvery, repeatUnit)}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Ends:</span>{" "}
              {getRepeatEndLabel(repeatMode, repeatEndMode, repeatEndDate)}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Time:</span>{" "}
              {preferredStartTimeLocal && preferredEndTimeLocal
                ? `${formatTimeLocalForDisplay(preferredStartTimeLocal)} - ${formatTimeLocalForDisplay(preferredEndTimeLocal)}`
                : "Not selected"}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Subject:</span>{" "}
              {selectedSubjectGroup?.subject ?? "Not selected"}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Level:</span>{" "}
              {selectedLevel ? formatLevelLabel(selectedLevel.levelItem) : "Not selected"}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Location:</span>{" "}
              {formatBookingRequestLessonLocationLabel(lessonLocation)}
            </p>
          </div>
          <p className="mt-4 rounded-xl border border-[#c8ece8] bg-[#eefbf8] px-3 py-2 text-sm font-medium text-[#1c4966]">
            This sends a request to the tutor. The lesson is not confirmed until the tutor accepts.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="request-booking-message">Message (optional)</Label>
          <p className="text-sm text-muted-foreground">
            Tell the tutor what help is needed, what the lesson should cover, and anything important they should know.
          </p>
          <Textarea
            id="request-booking-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="For example, include the topic, exam board, lesson goals, or any support needs."
            rows={6}
            disabled={isPending}
          />
        </div>
      </div>
    );
  }

  function renderPrimaryAction() {
    if (step === 0) {
      return (
        <Button
          type="button"
          onClick={() => {
            if (!selectedDay || selectedDay.windows.length === 0) {
              setErrorMessage("Choose one of the available lesson days to continue.");
              return;
            }

            setErrorMessage(null);
            setStep(1);
          }}
          disabled={isPending || !selectedDay || selectedDay.windows.length === 0}
        >
          Continue
        </Button>
      );
    }

    if (step === 1) {
      return (
        <Button
          type="button"
          onClick={() => {
            setErrorMessage(null);
            setStep(2);
          }}
          disabled={isPending}
        >
          Continue
        </Button>
      );
    }

    if (step === 2 && repeatMode === "repeat") {
      return (
        <Button
          type="button"
          onClick={() => {
            const repeatValue = Number.parseInt(repeatEvery, 10);
            if (!Number.isInteger(repeatValue) || repeatValue < 1) {
              setErrorMessage("Enter how often the lesson should repeat.");
              return;
            }

            if (repeatEndMode === "last-day") {
              if (repeatEndDate.length === 0) {
                setErrorMessage("Choose the last day for the repeating request.");
                return;
              }

              if (selectedDay && repeatEndDate < selectedDay.localDate) {
                setErrorMessage("The last day must be on or after the first lesson day.");
                return;
              }
            }

            if (!isSelectedTimeRangeInsideWindow(selectedWindow, preferredStartTimeLocal, preferredEndTimeLocal)) {
              setErrorMessage("Choose a start and end time within the tutor's available window.");
              return;
            }

            setErrorMessage(null);
            setStep(subjectStep);
          }}
          disabled={isPending}
        >
          Continue
        </Button>
      );
    }

    if (step === timeStep) {
      return (
        <Button type="button" onClick={handleTimeStepContinue} disabled={isPending || !selectedWindow}>
          Continue
        </Button>
      );
    }

    if (step === subjectStep) {
      return (
        <Button
          type="button"
          onClick={() => {
            if (!selectedSubjectGroup) {
              setErrorMessage("Choose the subject you would like help with.");
              return;
            }

            if (!selectedLevel) {
              setErrorMessage("Choose the level you would like help with.");
              return;
            }

            setErrorMessage(null);
            setStep(locationStep);
          }}
          disabled={isPending || subjectGroups.length === 0}
        >
          Continue
        </Button>
      );
    }

    if (step === locationStep) {
      return (
        <Button
          type="button"
          onClick={() => {
            if (!lessonLocation) {
              setErrorMessage("Choose where the lesson should be held.");
              return;
            }

            setErrorMessage(null);
            setStep(messageStep);
          }}
          disabled={isPending}
        >
          Continue
        </Button>
      );
    }

    return (
      <Button type="button" onClick={handleSubmit} disabled={isPending}>
        {isPending ? "Sending..." : "Send request"}
      </Button>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          resetForm();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm">
          Request Booking
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
        {requestSent ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-[#1c4966]">Booking request sent</DialogTitle>
              <DialogDescription>
                We have sent your proposed lesson schedule to {preferredName}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="rounded-2xl border border-[#c8ece8] bg-[#eefbf8] p-4 text-sm leading-6 text-[#1c4966]">
                <p className="font-semibold">What happens next?</p>
                <p className="mt-2">
                  {preferredName} can confirm the request, suggest a change, or cancel it. You can check for a response
                  from Activity Centre &gt; Requests, and the booking request icon will show an update when there is one.
                </p>
              </div>

              <p className="text-sm text-muted-foreground">
                If the tutor suggests a change, open the request and confirm it once you are happy with the lesson
                details.
              </p>
            </div>

            <DialogFooter>
              <Button type="button" onClick={closeDialog}>
                Got it
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-[#1c4966]">Request Booking</DialogTitle>
              <DialogDescription>
                Send {preferredName} a proposed lesson schedule, with an optional message about what you need.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: TOTAL_STEPS }, (_, index) => (
                  <span
                    key={`step-${index + 1}`}
                    className={cn(
                      "h-2 rounded-full",
                      index <= step ? "bg-[#1c4966]" : "bg-[#e5edf5]"
                    )}
                  />
                ))}
              </div>

              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Question {step + 1} of {TOTAL_STEPS}
              </p>

              {errorMessage ? (
                <Alert variant="destructive">
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}

              {renderQuestionBody()}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={() => {
                  if (step === 0) {
                    closeDialog();
                    return;
                  }

                  setErrorMessage(null);
                  setStep((currentStep) => Math.max(currentStep - 1, 0));
                }}
                disabled={isPending}
              >
                Back
              </Button>

              {renderPrimaryAction()}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
