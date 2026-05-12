"use client";

import { useState, useTransition } from "react";
import { CalendarDays, Clock, Info, Pencil, Plus, RefreshCw, Trash2, UserRound } from "lucide-react";

import {
  deleteTutorAvailabilityBlockForSession,
  deleteTutorAvailabilityRuleForSession,
  saveTutorAvailabilityBlockForSession,
  saveTutorAvailabilityRuleForSession
} from "@/lib/member/availability-actions";
import type {
  TutorAvailabilityBlock,
  TutorAvailabilityBookingMode,
  TutorAvailabilityEditorData,
  TutorAvailabilityRecurrenceType,
  TutorAvailabilityRule
} from "@/lib/member/availability-models";
import {
  AVAILABILITY_BOOKING_MODE_OPTIONS,
  AVAILABILITY_RECURRENCE_OPTIONS,
  WEEKDAY_OPTIONS
} from "@/lib/member/availability-models";
import {
  formatDateOnlyForDisplay,
  formatRuleSchedule,
  formatTimeLocalForDisplay,
  getWeekdayLabel,
  sortWeekdays
} from "@/lib/member/availability-rules";
import {
  addDaysToDateOnly,
  compareDateOnly,
  getWeekdayForDateOnly,
  minutesBetweenTimes,
  parseDateOnly
} from "@/lib/member/availability-time";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

type AvailabilityEditorPageProps = {
  initialData: TutorAvailabilityEditorData;
};

type RuleFormState = {
  availabilityRuleId?: number;
  recurrenceType: TutorAvailabilityRecurrenceType;
  weekdays: number[];
  startTimeLocal: string;
  endTimeLocal: string;
  effectiveStartDate: string;
  effectiveEndDate: string;
  noEndDate: boolean;
  bookingMode: TutorAvailabilityBookingMode;
};

type AvailabilityWizardMode = "one-off" | "repeat";

type AvailabilityFormState = {
  source: "new" | "rule" | "block";
  availabilityRuleId?: number;
  availabilityBlockId?: number;
  mode: AvailabilityWizardMode;
  startDate: string;
  endDate: string;
  noEndDate: boolean;
  weekdays: number[];
  startTimeLocal: string;
  endTimeLocal: string;
  bookingMode: TutorAvailabilityBookingMode;
};

type AvailabilityListItem = {
  key: string;
  kind: "rule" | "block";
  sortDate: string;
  label: string;
  title: string;
  subtitle: string;
  bookingMode: TutorAvailabilityBookingMode;
  bookedLessonCount: number;
  rule: TutorAvailabilityRule | null;
  block: TutorAvailabilityBlock | null;
  editMode: "wizard" | "legacy";
};

type AvailabilityDeleteTarget =
  | { kind: "rule"; rule: TutorAvailabilityRule }
  | { kind: "block"; block: TutorAvailabilityBlock };

const RULE_EDITOR_RECURRENCE_OPTIONS = AVAILABILITY_RECURRENCE_OPTIONS.filter(
  (option) => option.value !== "yearly"
);

function getTodayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

function getTomorrowDateOnly(): string {
  return addDaysToDateOnly(getTodayDateOnly(), 1);
}

function buildDefaultRuleForm(): RuleFormState {
  return {
    recurrenceType: "weekly",
    weekdays: [1],
    startTimeLocal: "09:00",
    endTimeLocal: "10:00",
    effectiveStartDate: getTodayDateOnly(),
    effectiveEndDate: "",
    noEndDate: true,
    bookingMode: "direct"
  };
}

function buildRuleFormFromRule(rule: TutorAvailabilityRule): RuleFormState {
  return {
    availabilityRuleId: rule.availabilityRuleId,
    recurrenceType: rule.recurrenceType,
    weekdays: rule.weekdays,
    startTimeLocal: rule.startTimeLocal,
    endTimeLocal: rule.endTimeLocal,
    effectiveStartDate: rule.effectiveStartDate,
    effectiveEndDate: rule.effectiveEndDate ?? "",
    noEndDate: rule.effectiveEndDate === null,
    bookingMode: rule.bookingMode
  };
}

function buildDefaultAvailabilityForm(): AvailabilityFormState {
  const tomorrow = getTomorrowDateOnly();

  return {
    source: "new",
    mode: "one-off",
    startDate: tomorrow,
    endDate: tomorrow,
    noEndDate: false,
    weekdays: [getWeekdayForDateOnly(tomorrow)],
    startTimeLocal: "09:00",
    endTimeLocal: "10:00",
    bookingMode: "direct"
  };
}

function isWizardCompatibleRule(rule: TutorAvailabilityRule): boolean {
  if (rule.recurrenceType === "weekly" || rule.recurrenceType === "once") {
    return true;
  }

  if (rule.recurrenceType === "daily") {
    return rule.effectiveEndDate !== null;
  }

  return false;
}

function buildAvailabilityFormFromRule(rule: TutorAvailabilityRule): AvailabilityFormState {
  const endDate = rule.effectiveEndDate ?? rule.effectiveStartDate;

  return {
    source: "rule",
    availabilityRuleId: rule.availabilityRuleId,
    mode: rule.recurrenceType === "weekly" ? "repeat" : "one-off",
    startDate: rule.effectiveStartDate,
    endDate,
    noEndDate: rule.recurrenceType === "weekly" && rule.effectiveEndDate === null,
    weekdays:
      rule.recurrenceType === "weekly"
        ? rule.weekdays
        : [getWeekdayForDateOnly(rule.effectiveStartDate)],
    startTimeLocal: rule.startTimeLocal,
    endTimeLocal: rule.endTimeLocal,
    bookingMode: rule.bookingMode
  };
}

function buildAvailabilityFormFromBlock(block: TutorAvailabilityBlock): AvailabilityFormState {
  return {
    source: "block",
    availabilityBlockId: block.availabilityBlockId,
    mode: "one-off",
    startDate: block.localDate,
    endDate: block.localDate,
    noEndDate: false,
    weekdays: [getWeekdayForDateOnly(block.localDate)],
    startTimeLocal: block.localStartTime,
    endTimeLocal: block.localEndTime,
    bookingMode: "direct"
  };
}

function getBookingModeBadge(mode: TutorAvailabilityBookingMode) {
  return mode === "direct" ? (
    <Badge className="border border-[#B7E3DC] bg-[#DFF6EF] text-[#0F7F72] hover:bg-[#DFF6EF]">
      Booking requests allowed
    </Badge>
  ) : (
    <Badge className="border border-[#B8D8F4] bg-[#E7F3FF] text-[#2477B8] hover:bg-[#E7F3FF]">
      Message me first
    </Badge>
  );
}

function formatAvailabilityDateRange(startDate: string, endDate: string | null): string {
  if (endDate) {
    return `${formatDateOnlyForDisplay(startDate)} - ${formatDateOnlyForDisplay(endDate)}`;
  }

  return `${formatDateOnlyForDisplay(startDate)} - No end date`;
}

function getRuleListLabel(rule: TutorAvailabilityRule): string {
  if (rule.recurrenceType === "weekly") {
    return "Repeating availability";
  }

  if (rule.recurrenceType === "once" || rule.recurrenceType === "daily") {
    return "One-off availability";
  }

  return "Advanced rule";
}

function buildAvailabilityListItems(data: TutorAvailabilityEditorData): AvailabilityListItem[] {
  const ruleItems = data.rules.map<AvailabilityListItem>((rule) => ({
    key: `rule-${rule.availabilityRuleId}`,
    kind: "rule",
    sortDate: rule.effectiveStartDate,
    label: getRuleListLabel(rule),
    title: formatAvailabilityDateRange(rule.effectiveStartDate, rule.effectiveEndDate),
    subtitle: formatRuleSchedule(rule),
    bookingMode: rule.bookingMode,
    bookedLessonCount: rule.bookedLessonCount,
    rule,
    block: null,
    editMode: isWizardCompatibleRule(rule) ? "wizard" : "legacy"
  }));

  const blockItems = data.blocks.map<AvailabilityListItem>((block) => ({
    key: `block-${block.availabilityBlockId}`,
    kind: "block",
    sortDate: block.localDate,
    label: "One-off availability",
    title: formatDateOnlyForDisplay(block.localDate),
    subtitle: `${formatTimeLocalForDisplay(block.localStartTime)} - ${formatTimeLocalForDisplay(block.localEndTime)}`,
    bookingMode: "direct",
    bookedLessonCount: 0,
    rule: null,
    block,
    editMode: "wizard"
  }));

  return [...ruleItems, ...blockItems].sort((left, right) => {
    const dateComparison = compareDateOnly(left.sortDate, right.sortDate);
    if (dateComparison !== 0) {
      return dateComparison;
    }

    if (left.kind !== right.kind) {
      return left.kind === "rule" ? -1 : 1;
    }

    return left.key.localeCompare(right.key);
  });
}

function getAvailabilitySummaryDays(weekdays: number[]): string {
  const sorted = sortWeekdays(weekdays);
  if (sorted.length === 0) {
    return "No weekdays selected";
  }

  return sorted.map(getWeekdayLabel).join(" / ");
}

function getRuleDateLine(rule: TutorAvailabilityRule): string {
  if (rule.recurrenceType === "weekly") {
    return `Every ${sortWeekdays(rule.weekdays).map(getWeekdayLabel).join(" and ")}`;
  }

  if (rule.recurrenceType === "daily") {
    return "Every day";
  }

  return formatDateOnlyForDisplay(rule.effectiveStartDate);
}

function getAvailabilityItemDateLine(item: AvailabilityListItem): string {
  if (item.rule) {
    return getRuleDateLine(item.rule);
  }

  if (item.block) {
    return formatDateOnlyForDisplay(item.block.localDate);
  }

  return item.title;
}

function getAvailabilityItemTimeLine(item: AvailabilityListItem): string {
  if (item.rule) {
    return `${formatTimeLocalForDisplay(item.rule.startTimeLocal)} - ${formatTimeLocalForDisplay(
      item.rule.endTimeLocal
    )}`;
  }

  if (item.block) {
    return `${formatTimeLocalForDisplay(item.block.localStartTime)} - ${formatTimeLocalForDisplay(
      item.block.localEndTime
    )}`;
  }

  return item.subtitle;
}

function getAvailabilityItemRangeLine(item: AvailabilityListItem): string | null {
  if (!item.rule || item.rule.recurrenceType !== "weekly") {
    return null;
  }

  return item.rule.effectiveEndDate
    ? `${formatDateOnlyForDisplay(item.rule.effectiveStartDate)} - ${formatDateOnlyForDisplay(
        item.rule.effectiveEndDate
      )}`
    : `${formatDateOnlyForDisplay(item.rule.effectiveStartDate)} - No end date`;
}

function getAvailabilityContactLine(mode: TutorAvailabilityBookingMode): string {
  return mode === "direct"
    ? "Students can request a booking for this time"
    : "Students must message you before arranging this time";
}

function getAvailabilityItemTheme(item: AvailabilityListItem): {
  iconClassName: string;
  icon: "calendar" | "repeat";
} {
  const isRepeating = item.rule?.recurrenceType === "weekly";

  if (isRepeating) {
    return {
      icon: "repeat",
      iconClassName: "bg-[#E7F3FF] text-[#2477B8]"
    };
  }

  return {
    icon: "calendar",
    iconClassName: "bg-[#DFF6EF] text-[#0F9F8F]"
  };
}

export function AvailabilityEditorPage({ initialData }: AvailabilityEditorPageProps) {
  const [data, setData] = useState(initialData);
  const [ruleForm, setRuleForm] = useState<RuleFormState>(buildDefaultRuleForm());
  const [availabilityForm, setAvailabilityForm] = useState<AvailabilityFormState>(
    buildDefaultAvailabilityForm()
  );
  const [isRuleDialogOpen, setIsRuleDialogOpen] = useState(false);
  const [isAvailabilityDialogOpen, setIsAvailabilityDialogOpen] = useState(false);
  const [availabilityStep, setAvailabilityStep] = useState(0);
  const [availabilityDialogError, setAvailabilityDialogError] = useState<string | null>(null);
  const [availabilityTimeRangeError, setAvailabilityTimeRangeError] = useState<string | null>(null);
  const [availabilityToDelete, setAvailabilityToDelete] = useState<AvailabilityDeleteTarget | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const timeZone = data.settings.timeZone;
  const slotDurationMinutes = data.settings.slotDurationMinutes;
  const availabilityItems = buildAvailabilityListItems(data);
  const availabilityTotalSteps = availabilityForm.mode === "repeat" ? 4 : 3;
  const isEditingLegacyBlock = availabilityForm.source === "block";

  function handleResult(
    result: { ok: boolean; message?: string; data?: TutorAvailabilityEditorData },
    successText: string,
    options?: {
      onSuccess?: () => void;
      onError?: (message: string) => void;
    }
  ) {
    if (!result.ok || !result.data) {
      const message = result.message ?? "Unable to update availability.";
      setErrorMessage(message);
      setSuccessMessage(null);
      options?.onError?.(message);
      return;
    }

    setData(result.data);
    setErrorMessage(null);
    setSuccessMessage(successText);
    options?.onSuccess?.();
  }

  function runMutation(
    task: () => Promise<{ ok: boolean; message?: string; data?: TutorAvailabilityEditorData }>,
    successText: string,
    options?: {
      onSuccess?: () => void;
      onError?: (message: string) => void;
    }
  ) {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        handleResult(await task(), successText, options);
      })();
    });
  }

  function toggleRuleWeekday(weekday: number) {
    setRuleForm((current) => {
      const exists = current.weekdays.includes(weekday);
      return {
        ...current,
        weekdays: exists
          ? current.weekdays.filter((value) => value !== weekday)
          : [...current.weekdays, weekday]
      };
    });
  }

  function toggleAvailabilityWeekday(weekday: number) {
    setAvailabilityForm((current) => {
      const exists = current.weekdays.includes(weekday);
      return {
        ...current,
        weekdays: exists
          ? current.weekdays.filter((value) => value !== weekday)
          : [...current.weekdays, weekday]
      };
    });
    setAvailabilityDialogError(null);
    setAvailabilityTimeRangeError(null);
  }

  function openEditRuleDialog(rule: TutorAvailabilityRule) {
    setRuleForm(buildRuleFormFromRule(rule));
    setIsRuleDialogOpen(true);
  }

  function resetAvailabilityDialog() {
    setAvailabilityForm(buildDefaultAvailabilityForm());
    setAvailabilityStep(0);
    setAvailabilityDialogError(null);
    setAvailabilityTimeRangeError(null);
  }

  function closeAvailabilityDialog() {
    setIsAvailabilityDialogOpen(false);
    resetAvailabilityDialog();
  }

  function openCreateAvailabilityDialog() {
    setAvailabilityForm(buildDefaultAvailabilityForm());
    setAvailabilityStep(0);
    setAvailabilityDialogError(null);
    setAvailabilityTimeRangeError(null);
    setIsAvailabilityDialogOpen(true);
  }

  function openEditAvailabilityRuleDialog(rule: TutorAvailabilityRule) {
    setAvailabilityForm(buildAvailabilityFormFromRule(rule));
    setAvailabilityStep(0);
    setAvailabilityDialogError(null);
    setAvailabilityTimeRangeError(null);
    setIsAvailabilityDialogOpen(true);
  }

  function openEditAvailabilityBlockDialog(block: TutorAvailabilityBlock) {
    setAvailabilityForm(buildAvailabilityFormFromBlock(block));
    setAvailabilityStep(0);
    setAvailabilityDialogError(null);
    setAvailabilityTimeRangeError(null);
    setIsAvailabilityDialogOpen(true);
  }

  function saveRule() {
    if (!ruleForm.availabilityRuleId) {
      setErrorMessage("Choose an existing availability rule to edit.");
      return;
    }

    runMutation(
      () =>
        saveTutorAvailabilityRuleForSession({
          availabilityRuleId: ruleForm.availabilityRuleId,
          timeZone,
          slotDurationMinutes,
          recurrenceType: ruleForm.recurrenceType,
          weekdays: ruleForm.recurrenceType === "weekly" ? ruleForm.weekdays : [],
          startTimeLocal: ruleForm.startTimeLocal,
          endTimeLocal: ruleForm.endTimeLocal,
          effectiveStartDate: ruleForm.effectiveStartDate,
          effectiveEndDate: ruleForm.noEndDate ? "" : ruleForm.effectiveEndDate,
          bookingMode: ruleForm.bookingMode,
          isActive: true
        }),
      "Availability rule updated.",
      {
        onSuccess: () => {
          setIsRuleDialogOpen(false);
          setRuleForm(buildDefaultRuleForm());
        }
      }
    );
  }

  function saveAvailability() {
    setAvailabilityDialogError(null);
    setAvailabilityTimeRangeError(null);

    if (availabilityForm.mode === "repeat" && availabilityForm.weekdays.length === 0) {
      setAvailabilityStep(2);
      setAvailabilityDialogError("Choose at least one weekday for this repeating availability.");
      return;
    }

    if (isEditingLegacyBlock) {
      runMutation(
        () =>
          saveTutorAvailabilityBlockForSession({
            availabilityBlockId: availabilityForm.availabilityBlockId,
            timeZone,
            slotDurationMinutes,
            localDate: availabilityForm.startDate,
            startTimeLocal: availabilityForm.startTimeLocal,
            endTimeLocal: availabilityForm.endTimeLocal
          }),
        "Availability updated.",
        {
          onSuccess: closeAvailabilityDialog,
          onError: (message) => setAvailabilityDialogError(message)
        }
      );
      return;
    }

    const recurrenceType: TutorAvailabilityRecurrenceType =
      availabilityForm.mode === "repeat"
        ? "weekly"
        : compareDateOnly(availabilityForm.startDate, availabilityForm.endDate) === 0
          ? "once"
          : "daily";

    runMutation(
      () =>
        saveTutorAvailabilityRuleForSession({
          availabilityRuleId: availabilityForm.availabilityRuleId,
          timeZone,
          slotDurationMinutes,
          recurrenceType,
          weekdays: availabilityForm.mode === "repeat" ? availabilityForm.weekdays : [],
          startTimeLocal: availabilityForm.startTimeLocal,
          endTimeLocal: availabilityForm.endTimeLocal,
          effectiveStartDate: availabilityForm.startDate,
          effectiveEndDate:
            availabilityForm.mode === "repeat"
              ? availabilityForm.noEndDate
                ? ""
                : availabilityForm.endDate
              : availabilityForm.endDate,
          bookingMode: availabilityForm.bookingMode,
          isActive: true
        }),
      availabilityForm.source === "new" ? "Availability added." : "Availability updated.",
      {
        onSuccess: closeAvailabilityDialog,
        onError: (message) => setAvailabilityDialogError(message)
      }
    );
  }

  function confirmDeleteAvailability() {
    if (!availabilityToDelete) {
      return;
    }

    if (availabilityToDelete.kind === "rule") {
      runMutation(
        () => deleteTutorAvailabilityRuleForSession({ id: availabilityToDelete.rule.availabilityRuleId }),
        "Availability deleted.",
        {
          onSuccess: () => setAvailabilityToDelete(null)
        }
      );
      return;
    }

    runMutation(
      () => deleteTutorAvailabilityBlockForSession({ id: availabilityToDelete.block.availabilityBlockId }),
      "Availability deleted.",
      {
        onSuccess: () => setAvailabilityToDelete(null)
      }
    );
  }

  function validateDateRange(
    startDate: string,
    endDate: string,
    endDateRequired: boolean
  ): string | null {
    if (parseDateOnly(startDate) === null) {
      return "Choose a valid start date.";
    }

    if (endDateRequired && parseDateOnly(endDate) === null) {
      return "Choose a valid end date.";
    }

    if (endDateRequired && compareDateOnly(endDate, startDate) < 0) {
      return "The end date must be on or after the start date.";
    }

    return null;
  }

  function validateTimeRange(startTimeLocal: string, endTimeLocal: string): string | null {
    const durationMinutes = minutesBetweenTimes(startTimeLocal, endTimeLocal);

    if (durationMinutes <= 0) {
      return "The end time must be after the start time.";
    }

    if (durationMinutes < slotDurationMinutes) {
      return "The availability window needs to fit at least one lesson slot.";
    }

    return null;
  }

  function validateAvailabilityScheduleStep(): {
    message: string;
    target: "date" | "time";
  } | null {
    if (availabilityForm.mode === "one-off") {
      if (isEditingLegacyBlock) {
        const dateError = validateDateRange(
          availabilityForm.startDate,
          availabilityForm.startDate,
          true
        );
        if (dateError) {
          return { message: dateError, target: "date" };
        }
      } else {
        const dateError = validateDateRange(
          availabilityForm.startDate,
          availabilityForm.endDate,
          true
        );
        if (dateError) {
          return { message: dateError, target: "date" };
        }
      }
    } else {
      const dateError = validateDateRange(
        availabilityForm.startDate,
        availabilityForm.endDate,
        !availabilityForm.noEndDate
      );
      if (dateError) {
        return { message: dateError, target: "date" };
      }
    }

    const timeError = validateTimeRange(
      availabilityForm.startTimeLocal,
      availabilityForm.endTimeLocal
    );

    return timeError ? { message: timeError, target: "time" } : null;
  }

  function continueAvailabilityDialog() {
    if (availabilityStep === 0) {
      setAvailabilityDialogError(null);
      setAvailabilityTimeRangeError(null);
      setAvailabilityStep(1);
      return;
    }

    if (availabilityStep === 1) {
      const validationError = validateAvailabilityScheduleStep();
      if (validationError) {
        if (validationError.target === "time") {
          setAvailabilityDialogError(null);
          setAvailabilityTimeRangeError(validationError.message);
          return;
        }

        setAvailabilityTimeRangeError(null);
        setAvailabilityDialogError(validationError.message);
        return;
      }

      setAvailabilityDialogError(null);
      setAvailabilityTimeRangeError(null);
      setAvailabilityStep(2);
      return;
    }

    if (availabilityForm.mode === "repeat" && availabilityStep === 2) {
      if (availabilityForm.weekdays.length === 0) {
        setAvailabilityDialogError("Choose at least one weekday for this repeating availability.");
        setAvailabilityTimeRangeError(null);
        return;
      }

      setAvailabilityDialogError(null);
      setAvailabilityTimeRangeError(null);
      setAvailabilityStep(3);
    }
  }

  function renderAvailabilityWizardBody() {
    if (availabilityStep === 0) {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">
              What kind of availability would you like to add?
            </p>
            <p className="text-sm text-muted-foreground">
              Choose a one-off range when you want to open specific extra dates, or repeat
              availability when you want the same times to show up on selected weekdays.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              className={cn(
                "rounded-2xl border px-4 py-4 text-left transition",
                availabilityForm.mode === "one-off"
                  ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                  : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
              )}
              onClick={() => {
                setAvailabilityForm((current) => ({
                  ...current,
                  mode: "one-off",
                  noEndDate: false
                }));
                setAvailabilityDialogError(null);
                setAvailabilityTimeRangeError(null);
              }}
              disabled={isPending}
            >
              <p className="text-sm font-semibold text-[#1c4966]">One off availability</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Open up a date range for extra availability without creating a repeating pattern.
              </p>
            </button>

            <button
              type="button"
              className={cn(
                "rounded-2xl border px-4 py-4 text-left transition",
                isEditingLegacyBlock && "cursor-not-allowed opacity-60",
                availabilityForm.mode === "repeat"
                  ? "border-[#1c4966] bg-[#eef5fb] shadow-sm"
                  : "border-[#c8d6e2] bg-white hover:border-[#1c4966] hover:bg-[#f8fafc]"
              )}
              onClick={() => {
                if (isEditingLegacyBlock) {
                  return;
                }

                setAvailabilityForm((current) => ({
                  ...current,
                  mode: "repeat",
                  weekdays:
                    current.weekdays.length > 0
                      ? current.weekdays
                      : [getWeekdayForDateOnly(current.startDate)],
                  endDate:
                    current.endDate.length > 0 &&
                    compareDateOnly(current.endDate, current.startDate) >= 0
                      ? current.endDate
                      : current.startDate
                }));
                setAvailabilityDialogError(null);
                setAvailabilityTimeRangeError(null);
              }}
              disabled={isPending || isEditingLegacyBlock}
            >
              <p className="text-sm font-semibold text-[#1c4966]">Repeat availability</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Show the same availability on selected weekdays across a longer date range.
              </p>
            </button>
          </div>

          {isEditingLegacyBlock ? (
            <p className="text-sm text-muted-foreground">
              This existing one-off entry can be edited here, but it stays as a single-date
              availability. Add a new availability if you want to create a repeating pattern.
            </p>
          ) : null}
        </div>
      );
    }

    if (availabilityStep === 1 && availabilityForm.mode === "one-off") {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">
              When should this one-off availability appear?
            </p>
            <p className="text-sm text-muted-foreground">
              {isEditingLegacyBlock
                ? "Update the date and time for this extra one-off availability."
                : "This will create the same availability window on every day from your start date through to your end date."}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="availability-one-off-start-date">Start date</Label>
              <Input
                id="availability-one-off-start-date"
                type="date"
                min={availabilityForm.source === "new" ? getTomorrowDateOnly() : undefined}
                value={availabilityForm.startDate}
                onChange={(event) => {
                  const nextStartDate = event.target.value;
                  setAvailabilityForm((current) => ({
                    ...current,
                    startDate: nextStartDate,
                    endDate:
                      current.source === "block"
                        ? nextStartDate
                        : current.endDate.length === 0 ||
                            compareDateOnly(current.endDate, nextStartDate) < 0
                          ? nextStartDate
                          : current.endDate,
                    weekdays:
                      current.mode === "repeat"
                        ? current.weekdays
                        : parseDateOnly(nextStartDate)
                          ? [getWeekdayForDateOnly(nextStartDate)]
                          : current.weekdays
                  }));
                  setAvailabilityDialogError(null);
                  setAvailabilityTimeRangeError(null);
                }}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="availability-one-off-end-date">End date</Label>
              <Input
                id="availability-one-off-end-date"
                type="date"
                min={availabilityForm.startDate || getTomorrowDateOnly()}
                value={availabilityForm.endDate}
                onChange={(event) => {
                  setAvailabilityForm((current) => ({
                    ...current,
                    endDate: event.target.value
                  }));
                  setAvailabilityDialogError(null);
                  setAvailabilityTimeRangeError(null);
                }}
                disabled={isPending || isEditingLegacyBlock}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="availability-one-off-start-time">Start time</Label>
              <Input
                id="availability-one-off-start-time"
                type="time"
                value={availabilityForm.startTimeLocal}
                onChange={(event) => {
                  setAvailabilityForm((current) => ({
                    ...current,
                    startTimeLocal: event.target.value
                  }));
                  setAvailabilityDialogError(null);
                  setAvailabilityTimeRangeError(null);
                }}
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="availability-one-off-end-time">End time</Label>
              <Input
                id="availability-one-off-end-time"
                type="time"
                value={availabilityForm.endTimeLocal}
                onChange={(event) => {
                  setAvailabilityForm((current) => ({
                    ...current,
                    endTimeLocal: event.target.value
                  }));
                  setAvailabilityDialogError(null);
                  setAvailabilityTimeRangeError(null);
                }}
                disabled={isPending}
              />
            </div>
          </div>

          {availabilityTimeRangeError ? (
            <p className="rounded-xl border border-[#efc2c2] bg-[#fff1f1] px-4 py-3 text-sm text-[#c62828]">
              {availabilityTimeRangeError}
            </p>
          ) : null}
        </div>
      );
    }

    if (availabilityStep === 1) {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">
              What date range should this repeat availability cover?
            </p>
            <p className="text-sm text-muted-foreground">
              Choose when the availability should begin and end, then set the time window you want
              to show on each selected day.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-2">
              <Label htmlFor="availability-repeat-start-date">Start date</Label>
              <Input
                id="availability-repeat-start-date"
                type="date"
                min={availabilityForm.source === "new" ? getTomorrowDateOnly() : undefined}
                value={availabilityForm.startDate}
                onChange={(event) => {
                  const nextStartDate = event.target.value;
                  setAvailabilityForm((current) => ({
                    ...current,
                    startDate: nextStartDate,
                    endDate:
                      current.noEndDate || compareDateOnly(current.endDate, nextStartDate) >= 0
                        ? current.endDate
                        : nextStartDate
                  }));
                  setAvailabilityDialogError(null);
                }}
                disabled={isPending}
              />
            </div>

            <div className="space-y-3">
              <Label>End by</Label>
              <RadioGroup
                value={availabilityForm.noEndDate ? "none" : "date"}
                onValueChange={(value) => {
                  setAvailabilityForm((current) => ({
                    ...current,
                    noEndDate: value === "none",
                    endDate:
                      value === "none"
                        ? current.endDate
                        : current.endDate.length > 0
                          ? current.endDate
                          : current.startDate
                  }));
                  setAvailabilityDialogError(null);
                }}
                className="gap-3"
              >
                <label className="flex items-start gap-3 rounded-2xl border border-[#d4dce4] bg-white px-4 py-3">
                  <RadioGroupItem value="date" id="availability-repeat-end-date-option" />
                  <div className="min-w-0 flex-1 space-y-3">
                    <div>
                      <p className="text-sm font-medium text-[#1c4966]">End date</p>
                      <p className="text-sm text-muted-foreground">
                        Stop showing this repeating availability on a specific day.
                      </p>
                    </div>
                    <Input
                      id="availability-repeat-end-date"
                      type="date"
                      min={availabilityForm.startDate || getTomorrowDateOnly()}
                      value={availabilityForm.endDate}
                      onChange={(event) => {
                        setAvailabilityForm((current) => ({
                          ...current,
                          endDate: event.target.value,
                          noEndDate: false
                        }));
                        setAvailabilityDialogError(null);
                      }}
                      disabled={isPending || availabilityForm.noEndDate}
                    />
                  </div>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-[#d4dce4] bg-white px-4 py-3">
                  <RadioGroupItem value="none" id="availability-repeat-no-end-date-option" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#1c4966]">No end date</p>
                    <p className="text-sm text-muted-foreground">
                      Keep this repeating availability going until you edit or remove it.
                    </p>
                  </div>
                </label>
              </RadioGroup>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <div>
              <p className="text-sm font-semibold text-[#1c4966]">Availability time range</p>
              <p className="text-sm text-muted-foreground">
                This time window will be used on each weekday you choose next.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="availability-repeat-start-time">Start time</Label>
                <Input
                  id="availability-repeat-start-time"
                  type="time"
                  value={availabilityForm.startTimeLocal}
                  onChange={(event) => {
                    setAvailabilityForm((current) => ({
                      ...current,
                      startTimeLocal: event.target.value
                    }));
                    setAvailabilityDialogError(null);
                    setAvailabilityTimeRangeError(null);
                  }}
                  disabled={isPending}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="availability-repeat-end-time">End time</Label>
                <Input
                  id="availability-repeat-end-time"
                  type="time"
                  value={availabilityForm.endTimeLocal}
                  onChange={(event) => {
                    setAvailabilityForm((current) => ({
                      ...current,
                      endTimeLocal: event.target.value
                    }));
                    setAvailabilityDialogError(null);
                    setAvailabilityTimeRangeError(null);
                  }}
                  disabled={isPending}
                />
              </div>
            </div>

            {availabilityTimeRangeError ? (
              <p className="rounded-xl border border-[#efc2c2] bg-[#fff1f1] px-4 py-3 text-sm text-[#c62828]">
                {availabilityTimeRangeError}
              </p>
            ) : null}
          </div>
        </div>
      );
    }

    if (availabilityStep === 2 && availabilityForm.mode === "repeat") {
      return (
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-[#1c4966]">
              Which days should this repeat availability apply to?
            </p>
            <p className="text-sm text-muted-foreground">
              Now that the date range and time are set, choose the weekdays inside that range when
              this availability should appear.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {WEEKDAY_OPTIONS.map((weekday) => {
              const selected = availabilityForm.weekdays.includes(weekday.value);

              return (
                <button
                  key={weekday.value}
                  type="button"
                  onClick={() => toggleAvailabilityWeekday(weekday.value)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                    selected
                      ? "border-[#1c4966] bg-[#1c4966] text-white"
                      : "border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
                  )}
                  disabled={isPending}
                >
                  {weekday.label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-[#1c4966]">
            How learners can contact you for this availability
          </p>
          <p className="text-sm text-muted-foreground">
            Choose whether learners can send a booking request straight away or message you first
            about this availability.
          </p>
        </div>

        {isEditingLegacyBlock ? (
          <div className="space-y-3">
            <div className="rounded-3xl border border-[#1c4966] bg-[#eef4fa] p-4">
              <p className="font-semibold text-[#1c4966]">Request bookings directly</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Existing extra one-off availability always stays open for booking requests.
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Add a new availability if you want to publish message-first availability instead.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {AVAILABILITY_BOOKING_MODE_OPTIONS.map((option) => {
              const selected = availabilityForm.bookingMode === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setAvailabilityForm((current) => ({
                      ...current,
                      bookingMode: option.value
                    }));
                    setAvailabilityDialogError(null);
                  }}
                  className={cn(
                    "rounded-3xl border p-4 text-left transition-colors",
                    selected
                      ? "border-[#1c4966] bg-[#eef4fa]"
                      : "border-[#d4dce4] bg-white hover:bg-[#f8fafc]"
                  )}
                  disabled={isPending}
                >
                  <p className="font-semibold text-[#1c4966]">{option.label}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {option.value === "direct"
                      ? "Show learners a booking option for this availability."
                      : "Ask learners to message you before you confirm the time."}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
          <p className="font-semibold">Availability summary</p>
          <div className="mt-3 space-y-2 text-muted-foreground">
            <p>
              <span className="font-medium text-[#1c4966]">Type:</span>{" "}
              {availabilityForm.mode === "one-off" ? "One off availability" : "Repeat availability"}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Dates:</span>{" "}
              {availabilityForm.mode === "repeat" && availabilityForm.noEndDate
                ? `${formatDateOnlyForDisplay(availabilityForm.startDate)} - No end date`
                : formatAvailabilityDateRange(availabilityForm.startDate, availabilityForm.endDate)}
            </p>
            <p>
              <span className="font-medium text-[#1c4966]">Time:</span>{" "}
              {`${formatTimeLocalForDisplay(availabilityForm.startTimeLocal)} - ${formatTimeLocalForDisplay(
                availabilityForm.endTimeLocal
              )}`}
            </p>
            {availabilityForm.mode === "repeat" ? (
              <p>
                <span className="font-medium text-[#1c4966]">Days:</span>{" "}
                {getAvailabilitySummaryDays(availabilityForm.weekdays)}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  function renderAvailabilityPrimaryAction() {
    const isFinalStep = availabilityStep === availabilityTotalSteps - 1;

    if (!isFinalStep) {
      return (
        <Button type="button" onClick={continueAvailabilityDialog} disabled={isPending}>
          Continue
        </Button>
      );
    }

    return (
      <Button type="button" onClick={saveAvailability} disabled={isPending}>
        {isPending
          ? availabilityForm.source === "new"
            ? "Adding..."
            : "Saving..."
          : availabilityForm.source === "new"
            ? "Add Availability"
            : "Save Availability"}
      </Button>
    );
  }

  return (
    <div className="space-y-8">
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

      <section className="space-y-5 rounded-2xl border border-[#d4dce4] bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-xl font-semibold text-[#082f49]">Your availability</h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Manage one-off and repeating availability in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={openCreateAvailabilityDialog}
              disabled={isPending}
              className="h-11 rounded-xl bg-[#ff5722] px-5 font-semibold text-white shadow-[0_10px_22px_rgba(255,87,34,0.24)] hover:bg-[#e64a19]"
            >
              <Plus className="h-4 w-4" />
              Add Availability
            </Button>
          </div>
        </div>

        {availabilityItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d4dce4] bg-[#f8fafc] px-6 py-10 text-center">
            <h3 className="text-lg font-semibold text-[#1c4966]">No availability yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Start by adding a one-off or repeating availability window learners can see on your
              profile.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {availabilityItems.map((item) => {
              const theme = getAvailabilityItemTheme(item);
              const Icon = theme.icon === "repeat" ? RefreshCw : CalendarDays;
              const dateRangeLine = getAvailabilityItemRangeLine(item);

              return (
                <div
                  key={item.key}
                  className="flex flex-col gap-4 rounded-2xl border border-[#dfe7ef] bg-white p-4 shadow-[0_8px_24px_rgba(8,47,73,0.04)] md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex min-w-0 gap-4">
                    <div
                      className={cn(
                        "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
                        theme.iconClassName
                      )}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[#082f49]">{item.label}</h3>
                        {getBookingModeBadge(item.bookingMode)}
                        {item.bookedLessonCount > 0 ? (
                          <Badge variant="secondary">
                            {item.bookedLessonCount} booked lesson
                            {item.bookedLessonCount === 1 ? "" : "s"}
                          </Badge>
                        ) : null}
                      </div>

                      <div className="space-y-1 text-sm text-[#395a77]">
                        <p className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-[#6d8798]" aria-hidden="true" />
                          {getAvailabilityItemDateLine(item)}
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-[#6d8798]" aria-hidden="true" />
                          {getAvailabilityItemTimeLine(item)}
                        </p>
                        {dateRangeLine ? (
                          <p className="flex items-center gap-2">
                            <CalendarDays className="h-4 w-4 text-[#6d8798]" aria-hidden="true" />
                            {dateRangeLine}
                          </p>
                        ) : null}
                        <p className="flex items-center gap-2">
                          <UserRound className="h-4 w-4 text-[#6d8798]" aria-hidden="true" />
                          {getAvailabilityContactLine(item.bookingMode)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-start md:self-center">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 rounded-xl border-[#c8d6e2] bg-white px-4 text-[#0F9F8F] hover:bg-[#e6f4f1] hover:text-[#0b7f73]"
                      onClick={() => {
                        if (item.rule) {
                          if (item.editMode === "wizard") {
                            openEditAvailabilityRuleDialog(item.rule);
                            return;
                          }

                          openEditRuleDialog(item.rule);
                          return;
                        }

                        if (item.block) {
                          openEditAvailabilityBlockDialog(item.block);
                        }
                      }}
                      disabled={isPending}
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 rounded-xl border-[#efc2c2] bg-white px-4 text-[#d93b3b] hover:bg-[#fff5f5] hover:text-[#b32727]"
                      onClick={() => {
                        if (item.rule) {
                          setAvailabilityToDelete({ kind: "rule", rule: item.rule });
                          return;
                        }

                        if (item.block) {
                          setAvailabilityToDelete({ kind: "block", block: item.block });
                        }
                      }}
                      disabled={isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-start gap-3 rounded-xl border border-[#b7e3dc] bg-[#e6f4f1] px-4 py-3 text-[#1c4966]">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
          <p className="text-sm font-medium">
            Tip: Keep your availability up to date so students can find and book the best times
            with you.
          </p>
        </div>
      </section>

      <Dialog
        open={isAvailabilityDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeAvailabilityDialog();
          }
        }}
      >
        <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">
              {availabilityForm.source === "new" ? "Add Availability" : "Edit Availability"}
            </DialogTitle>
            <DialogDescription>
              Build a one-off or repeat availability pattern, then choose how learners can get in
              touch about it.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div
              className={`grid gap-2 ${availabilityTotalSteps === 3 ? "grid-cols-3" : "grid-cols-4"}`}
            >
              {Array.from({ length: availabilityTotalSteps }, (_, index) => (
                <span
                  key={`availability-step-${index + 1}`}
                  className={cn(
                    "h-2 rounded-full",
                    index <= availabilityStep ? "bg-[#1c4966]" : "bg-[#e5edf5]"
                  )}
                />
              ))}
            </div>

            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Step {availabilityStep + 1} of {availabilityTotalSteps}
            </p>

            {availabilityDialogError ? (
              <Alert variant="destructive">
                <AlertDescription>{availabilityDialogError}</AlertDescription>
              </Alert>
            ) : null}

            {renderAvailabilityWizardBody()}
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={closeAvailabilityDialog}
              disabled={isPending}
            >
              Cancel
            </Button>

            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
              {availabilityStep > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  className="border-[#c8d6e2] bg-white text-[#1c4966]"
                  onClick={() => {
                    setAvailabilityDialogError(null);
                    setAvailabilityStep((current) => Math.max(current - 1, 0));
                  }}
                  disabled={isPending}
                >
                  Back
                </Button>
              ) : null}

              {renderAvailabilityPrimaryAction()}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isRuleDialogOpen} onOpenChange={setIsRuleDialogOpen}>
        <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Edit availability rule</DialogTitle>
            <DialogDescription>
              Set the date range, time range, recurrence pattern, and whether learners can request
              directly or must message first.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
              <div className="space-y-2">
                <Label>Start date</Label>
                <Input
                  type="date"
                  value={ruleForm.effectiveStartDate}
                  onChange={(event) =>
                    setRuleForm((current) => ({ ...current, effectiveStartDate: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>End date</Label>
                <Input
                  type="date"
                  value={ruleForm.effectiveEndDate}
                  onChange={(event) =>
                    setRuleForm((current) => ({
                      ...current,
                      effectiveEndDate: event.target.value,
                      noEndDate: false
                    }))
                  }
                  disabled={ruleForm.noEndDate}
                />
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={ruleForm.noEndDate}
                  onChange={(event) =>
                    setRuleForm((current) => ({
                      ...current,
                      noEndDate: event.target.checked,
                      effectiveEndDate: event.target.checked ? "" : current.effectiveEndDate
                    }))
                  }
                />
                No end date
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Start time</Label>
                <Input
                  type="time"
                  value={ruleForm.startTimeLocal}
                  onChange={(event) =>
                    setRuleForm((current) => ({ ...current, startTimeLocal: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>End time</Label>
                <Input
                  type="time"
                  value={ruleForm.endTimeLocal}
                  onChange={(event) =>
                    setRuleForm((current) => ({ ...current, endTimeLocal: event.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-3">
              <Label>Recurrence pattern</Label>
              <div className="grid gap-2 sm:grid-cols-4">
                {RULE_EDITOR_RECURRENCE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      "rounded-2xl border px-3 py-3 text-sm font-medium transition-colors",
                      ruleForm.recurrenceType === option.value
                        ? "border-[#1c4966] bg-[#eef4fa] text-[#1c4966]"
                        : "border-[#d4dce4] bg-white text-muted-foreground hover:bg-[#f8fafc]"
                    )}
                    onClick={() =>
                      setRuleForm((current) => ({ ...current, recurrenceType: option.value }))
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {ruleForm.recurrenceType === "weekly" ? (
              <div className="space-y-3">
                <Label>Weekdays</Label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_OPTIONS.map((weekday) => {
                    const selected = ruleForm.weekdays.includes(weekday.value);
                    return (
                      <button
                        key={weekday.value}
                        type="button"
                        onClick={() => toggleRuleWeekday(weekday.value)}
                        className={cn(
                          "rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                          selected
                            ? "border-[#1c4966] bg-[#1c4966] text-white"
                            : "border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
                        )}
                      >
                        {weekday.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              <Label>How learners can contact you for this rule</Label>
              <div className="grid gap-3 md:grid-cols-2">
                {AVAILABILITY_BOOKING_MODE_OPTIONS.map((option) => {
                  const selected = ruleForm.bookingMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        setRuleForm((current) => ({ ...current, bookingMode: option.value }))
                      }
                      className={cn(
                        "rounded-3xl border p-4 text-left transition-colors",
                        selected
                          ? "border-[#1c4966] bg-[#eef4fa]"
                          : "border-[#d4dce4] bg-white hover:bg-[#f8fafc]"
                      )}
                    >
                      <p className="font-semibold text-[#1c4966]">{option.label}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {option.value === "direct"
                          ? "Show bookable lesson times for this rule."
                          : "Show the time as message-only availability."}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsRuleDialogOpen(false)}
              disabled={isPending}
            >
              Back
            </Button>
            <Button type="button" onClick={saveRule} disabled={isPending}>
              Save Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={availabilityToDelete !== null}
        onOpenChange={(open) => (!open ? setAvailabilityToDelete(null) : null)}
      >
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Delete availability</DialogTitle>
            <DialogDescription>
              {availabilityToDelete?.kind === "rule" && availabilityToDelete.rule.bookedLessonCount > 0
                ? `This availability has ${availabilityToDelete.rule.bookedLessonCount} booked lesson${availabilityToDelete.rule.bookedLessonCount === 1 ? "" : "s"} linked to it. Deleting it will not delete those bookings. Do you still want to continue?`
                : "Do you want to delete this availability?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAvailabilityToDelete(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmDeleteAvailability}
              disabled={isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
