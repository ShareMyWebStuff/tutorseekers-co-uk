import {
  DEFAULT_AVAILABILITY_TIME_ZONE,
  DEFAULT_SLOT_DURATION_MINUTES
} from "@/lib/member/availability-models";

type DateParts = {
  year: number;
  month: number;
  day: number;
};

type TimeParts = {
  hour: number;
  minute: number;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toObject(parts: Intl.DateTimeFormatPart[]): Record<string, string> {
  return Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
}

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function normalizeTimeZone(value: string | null | undefined): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed.length > 0 && isValidTimeZone(trimmed)
    ? trimmed
    : DEFAULT_AVAILABILITY_TIME_ZONE;
}

export function normalizeSlotDurationMinutes(value: number | null | undefined): number {
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 30 &&
    value <= 180 &&
    value % 15 === 0
  ) {
    return value;
  }

  return DEFAULT_SLOT_DURATION_MINUTES;
}

export function parseDateOnly(value: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return null;
  }

  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const test = new Date(Date.UTC(year, month - 1, day));

  if (
    test.getUTCFullYear() !== year ||
    test.getUTCMonth() !== month - 1 ||
    test.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function parseTimeLocal(value: string): TimeParts | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) {
    return null;
  }

  return {
    hour: Number.parseInt(match[1], 10),
    minute: Number.parseInt(match[2], 10)
  };
}

export function formatDateOnly(parts: DateParts): string {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function addDaysToDateOnly(value: string, days: number): string {
  const parsed = parseDateOnly(value);
  if (!parsed) {
    throw new Error("Invalid date value.");
  }

  const base = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + days));
  return formatDateOnly({
    year: base.getUTCFullYear(),
    month: base.getUTCMonth() + 1,
    day: base.getUTCDate()
  });
}

export function compareDateOnly(left: string | null, right: string | null): number {
  if (left === right) {
    return 0;
  }

  if (left === null) {
    return -1;
  }

  if (right === null) {
    return 1;
  }

  return left.localeCompare(right);
}

export function getWeekdayForDateOnly(value: string): number {
  const parsed = parseDateOnly(value);
  if (!parsed) {
    throw new Error("Invalid date value.");
  }

  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
}

export function formatUtcInTimeZone(
  value: Date | string,
  timeZone: string
): { date: string; time: string } {
  const date = typeof value === "string" ? new Date(value) : value;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });

  const parts = toObject(formatter.formatToParts(date));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`
  };
}

function getTimeZoneOffsetMilliseconds(utcDate: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  const parts = toObject(formatter.formatToParts(utcDate));
  const asUtc = Date.UTC(
    Number.parseInt(parts.year, 10),
    Number.parseInt(parts.month, 10) - 1,
    Number.parseInt(parts.day, 10),
    Number.parseInt(parts.hour, 10),
    Number.parseInt(parts.minute, 10),
    Number.parseInt(parts.second, 10)
  );

  return asUtc - utcDate.getTime();
}

export function localDateTimeToUtc(date: string, time: string, timeZone: string): Date {
  const dateParts = parseDateOnly(date);
  const timeParts = parseTimeLocal(time);
  if (!dateParts || !timeParts) {
    throw new Error("Invalid local date or time.");
  }

  let utcMs = Date.UTC(
    dateParts.year,
    dateParts.month - 1,
    dateParts.day,
    timeParts.hour,
    timeParts.minute,
    0,
    0
  );

  for (let index = 0; index < 4; index += 1) {
    const offset = getTimeZoneOffsetMilliseconds(new Date(utcMs), timeZone);
    const nextUtcMs =
      Date.UTC(
        dateParts.year,
        dateParts.month - 1,
        dateParts.day,
        timeParts.hour,
        timeParts.minute,
        0,
        0
      ) - offset;

    if (nextUtcMs === utcMs) {
      break;
    }

    utcMs = nextUtcMs;
  }

  return new Date(utcMs);
}

export function getCurrentDateInTimeZone(timeZone: string, now = new Date()): string {
  return formatUtcInTimeZone(now, timeZone).date;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function minutesBetweenTimes(startTimeLocal: string, endTimeLocal: string): number {
  const start = parseTimeLocal(startTimeLocal);
  const end = parseTimeLocal(endTimeLocal);
  if (!start || !end) {
    return 0;
  }

  return end.hour * 60 + end.minute - (start.hour * 60 + start.minute);
}

export function rangesOverlap(
  leftStart: Date,
  leftEnd: Date,
  rightStart: Date,
  rightEnd: Date
): boolean {
  return leftStart < rightEnd && rightStart < leftEnd;
}

export function toIsoString(value: Date | string): string {
  return (typeof value === "string" ? new Date(value) : value).toISOString();
}
