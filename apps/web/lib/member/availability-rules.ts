import type {
  TutorAvailabilityBookingMode,
  TutorAvailabilityRecurrenceType,
  TutorAvailabilityRule,
  TutorWeeklyAvailabilityDay
} from "@/lib/member/availability-models";
import { WEEKDAY_OPTIONS } from "@/lib/member/availability-models";
import {
  addDaysToDateOnly,
  compareDateOnly,
  formatDateOnly,
  getWeekdayForDateOnly,
  parseDateOnly,
  parseTimeLocal
} from "@/lib/member/availability-time";

const WEEKDAY_LABELS = new Map<number, string>(
  WEEKDAY_OPTIONS.map((option) => [option.value, option.label])
);

const RECURRENCE_CODE_BY_TYPE: Record<TutorAvailabilityRecurrenceType, string> = {
  once: "O",
  daily: "D",
  weekly: "W",
  monthly: "M",
  yearly: "Y"
};

const BOOKING_MODE_CODE_BY_TYPE: Record<TutorAvailabilityBookingMode, string> = {
  direct: "D",
  message: "M"
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toUtcDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

function minDateOnly(left: string, right: string): string {
  return compareDateOnly(left, right) <= 0 ? left : right;
}

function maxDateOnly(left: string, right: string): string {
  return compareDateOnly(left, right) >= 0 ? left : right;
}

export function sortWeekdays(weekdays: number[]): number[] {
  return [...new Set(weekdays)]
    .filter((weekday) => Number.isInteger(weekday) && weekday >= 0 && weekday <= 6)
    .sort((left, right) => {
      const leftRank = left === 0 ? 7 : left;
      const rightRank = right === 0 ? 7 : right;
      return leftRank - rightRank;
    });
}

export function weekdayMaskFromWeekdays(weekdays: number[]): number {
  return sortWeekdays(weekdays).reduce((mask, weekday) => mask | (1 << weekday), 0);
}

export function weekdaysFromMask(mask: number): number[] {
  const weekdays: number[] = [];

  for (let weekday = 0; weekday <= 6; weekday += 1) {
    if ((mask & (1 << weekday)) !== 0) {
      weekdays.push(weekday);
    }
  }

  return sortWeekdays(weekdays);
}

export function getWeekdayLabel(weekday: number): string {
  return WEEKDAY_LABELS.get(weekday) ?? "Unknown";
}

export function toAvailabilityRecurrenceCode(value: TutorAvailabilityRecurrenceType): string {
  return RECURRENCE_CODE_BY_TYPE[value];
}

export function fromAvailabilityRecurrenceCode(value: unknown): TutorAvailabilityRecurrenceType {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";

  if (normalized === "O" || normalized === "ONCE") {
    return "once";
  }

  if (normalized === "D" || normalized === "DAILY") {
    return "daily";
  }

  if (normalized === "M" || normalized === "MONTHLY") {
    return "monthly";
  }

  if (normalized === "Y" || normalized === "YEARLY") {
    return "yearly";
  }

  return "weekly";
}

export function toAvailabilityBookingModeCode(value: TutorAvailabilityBookingMode): string {
  return BOOKING_MODE_CODE_BY_TYPE[value];
}

export function fromAvailabilityBookingModeCode(value: unknown): TutorAvailabilityBookingMode {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";
  return normalized === "M" || normalized === "MESSAGE" ? "message" : "direct";
}

export function formatDateOnlyForDisplay(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC"
  }).format(toUtcDateOnly(value));
}

export function formatDateOnlyForCompactDisplay(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC"
  }).format(toUtcDateOnly(value));
}

export function formatDateOnlyForWeekdayDisplay(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC"
  }).format(toUtcDateOnly(value));
}

export function formatTimeLocalForDisplay(value: string): string {
  const parsed = parseTimeLocal(value);
  if (!parsed) {
    return value;
  }

  return `${parsed.hour}:${pad(parsed.minute)}`;
}

function getOrdinalLabel(value: number): string {
  const remainderTen = value % 10;
  const remainderHundred = value % 100;

  if (remainderTen === 1 && remainderHundred !== 11) {
    return `${value}st`;
  }

  if (remainderTen === 2 && remainderHundred !== 12) {
    return `${value}nd`;
  }

  if (remainderTen === 3 && remainderHundred !== 13) {
    return `${value}rd`;
  }

  return `${value}th`;
}

function formatYearlyAnchorLabel(dateOnly: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC"
  }).format(toUtcDateOnly(dateOnly));
}

export function formatRuleDateRange(rule: Pick<TutorAvailabilityRule, "effectiveStartDate" | "effectiveEndDate">): string {
  if (rule.effectiveEndDate) {
    return `${formatDateOnlyForDisplay(rule.effectiveStartDate)} – ${formatDateOnlyForDisplay(rule.effectiveEndDate)}`;
  }

  return `${formatDateOnlyForDisplay(rule.effectiveStartDate)} – No end date`;
}

export function formatRuleSchedule(rule: Pick<
  TutorAvailabilityRule,
  "recurrenceType" | "effectiveStartDate" | "weekdays" | "startTimeLocal" | "endTimeLocal"
>): string {
  const timeLabel = `${formatTimeLocalForDisplay(rule.startTimeLocal)} – ${formatTimeLocalForDisplay(rule.endTimeLocal)}`;

  switch (rule.recurrenceType) {
    case "once":
      return `One-off ${timeLabel}`;
    case "daily":
      return `Daily ${timeLabel}`;
    case "weekly":
      return `${sortWeekdays(rule.weekdays).map(getWeekdayLabel).join(" / ")} ${timeLabel}`;
    case "monthly": {
      const parsedStartDate = parseDateOnly(rule.effectiveStartDate);
      const dayOfMonth = parsedStartDate?.day ?? 1;
      return `Monthly on the ${getOrdinalLabel(dayOfMonth)} ${timeLabel}`;
    }
    case "yearly":
      return `Yearly on ${formatYearlyAnchorLabel(rule.effectiveStartDate)} ${timeLabel}`;
    default:
      return timeLabel;
  }
}

export function getWeekStartDate(selectedDate: string): string {
  const weekday = getWeekdayForDateOnly(selectedDate);
  const offset = weekday === 0 ? -6 : 1 - weekday;
  return addDaysToDateOnly(selectedDate, offset);
}

export function getWeekDateRange(selectedDate: string): string[] {
  const weekStartDate = getWeekStartDate(selectedDate);
  return Array.from({ length: 7 }, (_, index) => addDaysToDateOnly(weekStartDate, index));
}

function monthlyRuleOccursOnDate(startDate: string, dateOnly: string): boolean {
  const parsedStart = parseDateOnly(startDate);
  const parsedDate = parseDateOnly(dateOnly);
  if (!parsedStart || !parsedDate) {
    return false;
  }

  return parsedStart.day === parsedDate.day;
}

function yearlyRuleOccursOnDate(startDate: string, dateOnly: string): boolean {
  const parsedStart = parseDateOnly(startDate);
  const parsedDate = parseDateOnly(dateOnly);
  if (!parsedStart || !parsedDate) {
    return false;
  }

  return parsedStart.month === parsedDate.month && parsedStart.day === parsedDate.day;
}

export function doesRuleOccurOnDate(
  rule: Pick<TutorAvailabilityRule, "recurrenceType" | "effectiveStartDate" | "effectiveEndDate" | "weekdays">
    & { weekdayMask?: number },
  dateOnly: string
): boolean {
  if (compareDateOnly(dateOnly, rule.effectiveStartDate) < 0) {
    return false;
  }

  if (rule.effectiveEndDate && compareDateOnly(dateOnly, rule.effectiveEndDate) > 0) {
    return false;
  }

  switch (rule.recurrenceType) {
    case "once":
      return dateOnly === rule.effectiveStartDate;
    case "daily":
      return true;
    case "weekly": {
      const weekdayMask =
        typeof rule.weekdayMask === "number" && rule.weekdayMask > 0
          ? rule.weekdayMask
          : weekdayMaskFromWeekdays(rule.weekdays);

      return (weekdayMask & (1 << getWeekdayForDateOnly(dateOnly))) !== 0;
    }
    case "monthly":
      return monthlyRuleOccursOnDate(rule.effectiveStartDate, dateOnly);
    case "yearly":
      return yearlyRuleOccursOnDate(rule.effectiveStartDate, dateOnly);
    default:
      return false;
  }
}

export function ruleTimeRangesOverlap(
  left: Pick<TutorAvailabilityRule, "startTimeLocal" | "endTimeLocal">,
  right: Pick<TutorAvailabilityRule, "startTimeLocal" | "endTimeLocal">
): boolean {
  return left.startTimeLocal < right.endTimeLocal && right.startTimeLocal < left.endTimeLocal;
}

export function rulesOverlap(
  left: Pick<
    TutorAvailabilityRule,
    "recurrenceType" | "effectiveStartDate" | "effectiveEndDate" | "weekdays" | "weekdayMask" | "startTimeLocal" | "endTimeLocal"
  >,
  right: Pick<
    TutorAvailabilityRule,
    "recurrenceType" | "effectiveStartDate" | "effectiveEndDate" | "weekdays" | "weekdayMask" | "startTimeLocal" | "endTimeLocal"
  >
): boolean {
  if (!ruleTimeRangesOverlap(left, right)) {
    return false;
  }

  const testStart = maxDateOnly(left.effectiveStartDate, right.effectiveStartDate);
  const leftEnd = left.effectiveEndDate ?? addDaysToDateOnly(testStart, 370);
  const rightEnd = right.effectiveEndDate ?? addDaysToDateOnly(testStart, 370);
  const testEnd = minDateOnly(minDateOnly(leftEnd, rightEnd), addDaysToDateOnly(testStart, 370));

  if (compareDateOnly(testStart, testEnd) > 0) {
    return false;
  }

  let currentDate = testStart;
  while (compareDateOnly(currentDate, testEnd) <= 0) {
    if (doesRuleOccurOnDate(left, currentDate) && doesRuleOccurOnDate(right, currentDate)) {
      return true;
    }

    currentDate = addDaysToDateOnly(currentDate, 1);
  }

  return false;
}

export function createWeekDaySkeletons(selectedDate: string): TutorWeeklyAvailabilityDay[] {
  const weekDates = getWeekDateRange(selectedDate);

  return weekDates.map((dateOnly) => ({
    localDate: dateOnly,
    weekdayLabel: formatDateOnlyForWeekdayDisplay(dateOnly),
    dateLabel: formatDateOnlyForCompactDisplay(dateOnly),
    compactLabel: `${formatDateOnlyForWeekdayDisplay(dateOnly)} ${formatDateOnlyForCompactDisplay(dateOnly)}`,
    isSelectedDate: dateOnly === selectedDate,
    windows: [],
    directWindowCount: 0,
    messageWindowCount: 0,
    blockedWindowCount: 0
  }));
}

export function createDateOnlyFromParts(year: number, month: number, day: number): string {
  return formatDateOnly({ year, month, day });
}
