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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

type BookingRequestDialogProps = {
  tutorUserId: number;
  preferredName: string;
  availability: PublicTutorAvailabilityPanel;
};

type RepeatMode = "one-off" | "repeat";
type RepeatUnit = "days" | "weeks";
type RepeatEndMode = "open-ended" | "last-day";

const TOTAL_STEPS = 5;
const TIME_INCREMENT_MINUTES = 15;
const LESSON_LOCATION_OPTIONS: Array<{
  value: BookingRequestLessonLocation;
  title: string;
  description: string;
}> = [
  {
    value: "tutorOffice",
    title: "Tutors Office",
    description: "The lessons will take place at the tutor's office."
  },
  {
    value: "studentHome",
    title: "Students Home",
    description: "The tutor will travel to the student's home for the lessons."
  },
  {
    value: "online",
    title: "Online",
    description: "The lessons will be held online."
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

function buildTimeOptions(
  startTimeLocal: string,
  endTimeLocal: string,
  minimumTimeLocal?: string
): string[] {
  const startMinutes = toMinutes(startTimeLocal);
  const endMinutes = toMinutes(endTimeLocal);
  const minimumMinutes = minimumTimeLocal ? toMinutes(minimumTimeLocal) : null;

  if (startMinutes === null || endMinutes === null || endMinutes <= startMinutes) {
    return [];
  }

  const effectiveStartMinutes =
    minimumMinutes !== null ? Math.max(startMinutes, minimumMinutes) : startMinutes;
  const options: string[] = [];

  for (let minutes = effectiveStartMinutes; minutes <= endMinutes; minutes += TIME_INCREMENT_MINUTES) {
    options.push(toTimeLabel(minutes));
  }

  if (options.length === 0 || options[options.length - 1] !== endTimeLocal) {
    options.push(endTimeLocal);
  }

  return options;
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
    lessonLocation: null as BookingRequestLessonLocation | null,
    message: ""
  };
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
  return window.bookingMode === "direct" ? "Direct requests available" : "Tutor replies to requests";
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

function getRepeatUnitLabel(repeatUnit: RepeatUnit): string {
  return repeatUnit === "days" ? "Every n days" : "Every n weeks";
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
  availability
}: BookingRequestDialogProps) {
  const router = useRouter();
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
  const [lessonLocation, setLessonLocation] = useState<BookingRequestLessonLocation | null>(
    () => buildInitialDialogState(availability).lessonLocation
  );
  const [message, setMessage] = useState(() => buildInitialDialogState(availability).message);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const availableDays = availability.days.filter((day) => day.windows.length > 0);
  const selectedDay =
    availability.days.find((day) => day.localDate === selectedDate) ?? availableDays[0] ?? null;
  const selectedWindows = selectedDay?.windows ?? [];
  const selectedWindow =
    selectedWindows.find((window, index) => getWindowKey(window, index) === selectedWindowKey) ??
    selectedWindows[0] ??
    null;
  const startTimeOptions = selectedWindow
    ? buildTimeOptions(selectedWindow.startTimeLocal, selectedWindow.endTimeLocal).slice(0, -1)
    : [];
  const endTimeOptions = selectedWindow
    ? buildTimeOptions(
        selectedWindow.startTimeLocal,
        selectedWindow.endTimeLocal,
        preferredStartTimeLocal
      ).filter((time) => time > preferredStartTimeLocal)
    : [];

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
    setLessonLocation(initialState.lessonLocation);
    setMessage(initialState.message);
    setErrorMessage(null);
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

  function handleRepeatSelection(nextMode: RepeatMode) {
    setRepeatMode(nextMode);
    setErrorMessage(null);

    if (nextMode === "one-off") {
      setRepeatEvery("1");
      setRepeatUnit("weeks");
      setRepeatEndMode("open-ended");
      setStep(2);
    }
  }

  function handleTimeStepContinue() {
    if (!isSelectedTimeRangeInsideWindow(selectedWindow, preferredStartTimeLocal, preferredEndTimeLocal)) {
      setErrorMessage("Choose a lesson start and end time inside one available time block.");
      return;
    }

    setErrorMessage(null);
    setStep(3);
  }

  function handleSubmit() {
    if (!selectedDay || !selectedWindow) {
      setErrorMessage("Choose an available lesson day and time before sending the request.");
      return;
    }

    if (!isSelectedTimeRangeInsideWindow(selectedWindow, preferredStartTimeLocal, preferredEndTimeLocal)) {
      setErrorMessage("Choose a lesson start and end time inside one available time block.");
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
          lessonLocation,
          message
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        closeDialog();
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

                return (
                  <button
                    key={day.localDate}
                    type="button"
                    className={cn(
                      "rounded-2xl border px-4 py-4 text-left transition",
                      isAvailable
                        ? "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
                        : "cursor-not-allowed border-[#e5edf5] bg-[#f8fafc] text-muted-foreground opacity-60",
                      isSelected && isAvailable && "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                    )}
                    onClick={() => handleDaySelection(day)}
                    disabled={!isAvailable || isPending}
                  >
                    <p className="text-sm font-semibold text-[#1c4966]">
                      {formatDateOnlyForWeekdayDisplay(day.localDate)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDateOnlyForCompactDisplay(day.localDate)}
                    </p>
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
            <p className="text-sm font-semibold text-[#1c4966]">Is it a one off or repeat lesson?</p>
            <p className="text-sm text-muted-foreground">
              One-off lessons use the selected day once. Repeat lessons stay open ended until you and the tutor agree otherwise.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              className={cn(
                "rounded-2xl border px-4 py-4 text-left transition",
                repeatMode === "one-off"
                  ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                  : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
              )}
              onClick={() => handleRepeatSelection("one-off")}
              disabled={isPending}
            >
              <p className="text-sm font-semibold text-[#1c4966]">One off</p>
              <p className="mt-1 text-sm text-muted-foreground">Request a single lesson on the selected day.</p>
            </button>

            <button
              type="button"
              className={cn(
                "rounded-2xl border px-4 py-4 text-left transition",
                repeatMode === "repeat"
                  ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                  : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
              )}
              onClick={() => handleRepeatSelection("repeat")}
              disabled={isPending}
            >
              <p className="text-sm font-semibold text-[#1c4966]">Repeat lesson</p>
              <p className="mt-1 text-sm text-muted-foreground">Ask for an ongoing lesson pattern from this starting day.</p>
            </button>
          </div>

          {repeatMode === "repeat" ? (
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
                Selected pattern: {getRepeatUnitLabel(repeatUnit)}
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
          ) : null}
        </div>
      );
    }

    if (step === 2) {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">What time would you like the lesson?</p>
            <p className="text-sm text-muted-foreground">
              Choose one available time block, then set the lesson start and end time inside it.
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
                <select
                  id="request-lesson-start-time"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={preferredStartTimeLocal}
                  onChange={(event) => {
                    const nextStartTime = event.target.value;
                    const nextEndOptions = buildTimeOptions(
                      selectedWindow.startTimeLocal,
                      selectedWindow.endTimeLocal,
                      nextStartTime
                    ).filter((time) => time > nextStartTime);

                    setPreferredStartTimeLocal(nextStartTime);
                    setPreferredEndTimeLocal(
                      nextEndOptions.includes(preferredEndTimeLocal)
                        ? preferredEndTimeLocal
                        : (nextEndOptions[0] ?? selectedWindow.endTimeLocal)
                    );
                    setErrorMessage(null);
                  }}
                  disabled={isPending}
                >
                  {startTimeOptions.map((time) => (
                    <option key={time} value={time}>
                      {formatTimeLocalForDisplay(time)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="request-lesson-end-time">Lesson end</Label>
                <select
                  id="request-lesson-end-time"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={preferredEndTimeLocal}
                  onChange={(event) => {
                    setPreferredEndTimeLocal(event.target.value);
                    setErrorMessage(null);
                  }}
                  disabled={isPending}
                >
                  {endTimeOptions.map((time) => (
                    <option key={time} value={time}>
                      {formatTimeLocalForDisplay(time)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}
        </div>
      );
    }

    if (step === 3) {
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
                className={cn(
                  "rounded-2xl border px-4 py-4 text-left transition",
                  lessonLocation === option.value
                    ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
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
            Share what support you need, what the lesson is for, and anything else the tutor should know.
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
              <span className="font-medium text-[#1c4966]">Location:</span>{" "}
              {formatBookingRequestLessonLocationLabel(lessonLocation)}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="request-booking-message">Message</Label>
          <Textarea
            id="request-booking-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Tell the tutor what help you need, the lesson goals, and anything important about the request."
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
            if (repeatMode === "repeat") {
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
            }

            setErrorMessage(null);
            setStep(2);
          }}
          disabled={isPending}
        >
          Continue
        </Button>
      );
    }

    if (step === 2) {
      return (
        <Button type="button" onClick={handleTimeStepContinue} disabled={isPending || !selectedWindow}>
          Continue
        </Button>
      );
    }

    if (step === 3) {
      return (
        <Button
          type="button"
          onClick={() => {
            if (!lessonLocation) {
              setErrorMessage("Choose where the lesson should be held.");
              return;
            }

            setErrorMessage(null);
            setStep(4);
          }}
          disabled={isPending}
        >
          Continue
        </Button>
      );
    }

    return (
      <Button type="button" onClick={handleSubmit} disabled={isPending}>
        {isPending ? "Sending..." : "Send Request"}
      </Button>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm">
          Request Booking
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
        <DialogHeader>
          <DialogTitle className="text-[#1c4966]">Request Booking</DialogTitle>
          <DialogDescription>
            Send {preferredName} a proposed lesson schedule and a message about what you need.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-5 gap-2">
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
      </DialogContent>
    </Dialog>
  );
}
