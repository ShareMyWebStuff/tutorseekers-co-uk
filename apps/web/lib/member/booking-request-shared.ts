import {
  addDaysToDateOnly,
  compareDateOnly,
  formatUtcInTimeZone,
  getWeekdayForDateOnly,
  localDateTimeToUtc,
  parseDateOnly
} from "@/lib/member/availability-time";
import {
  formatDateOnlyForCompactDisplay,
  formatDateOnlyForDisplay,
  formatTimeLocalForDisplay,
  getWeekStartDate,
  weekdaysFromMask
} from "@/lib/member/availability-rules";

export const BOOKING_REQUEST_OPEN_ENDED_HORIZON_DAYS = 365;

export type BookingRequestStatus = "pending" | "accepted" | "cancelled" | "voided";
export type BookingRequestParticipantRole = "tutor" | "requester";
export type BookingRequestRepeatUnit = "days" | "weeks";
export type BookingRequestLessonLocation = "tutorOffice" | "studentHome" | "online";

export type BookingRequestProposal = {
  preferredStartDate: string;
  preferredEndDate: string | null;
  noEndDate: boolean;
  preferredStartTimeLocal: string;
  preferredEndTimeLocal: string;
  weekdayMask: number;
  repeatEveryWeeks: number;
  repeatUnit: BookingRequestRepeatUnit | null;
  lessonLocation: BookingRequestLessonLocation | null;
};

export type BookingRequestOccurrence = {
  localDate: string;
  startAtUtc: Date;
  endAtUtc: Date;
};

function clampRepeatEveryWeeks(value: number | null | undefined): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : 1;
}

function getDateOnlyDifferenceInDays(left: string, right: string): number {
  const leftParts = parseDateOnly(left);
  const rightParts = parseDateOnly(right);
  if (!leftParts || !rightParts) {
    return 0;
  }

  const leftUtc = Date.UTC(leftParts.year, leftParts.month - 1, leftParts.day);
  const rightUtc = Date.UTC(rightParts.year, rightParts.month - 1, rightParts.day);
  return Math.round((leftUtc - rightUtc) / 86_400_000);
}

export function fromBookingRequestStatusCode(value: unknown): BookingRequestStatus {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";

  if (normalized === "A" || normalized === "ACCEPTED") {
    return "accepted";
  }

  if (normalized === "X" || normalized === "CANCELLED" || normalized === "CANCELED") {
    return "cancelled";
  }

  if (normalized === "V" || normalized === "VOIDED") {
    return "voided";
  }

  return "pending";
}

export function toBookingRequestStatusCode(value: BookingRequestStatus): string {
  switch (value) {
    case "accepted":
      return "A";
    case "cancelled":
      return "X";
    case "voided":
      return "V";
    default:
      return "P";
  }
}

export function getBookingRequestWeekdays(weekdayMask: number): number[] {
  return weekdaysFromMask(weekdayMask);
}

export function isBookingRequestRecurring(proposal: BookingRequestProposal): boolean {
  return proposal.repeatUnit !== null;
}

export function fromBookingRequestRepeatUnitCode(value: unknown): BookingRequestRepeatUnit | null {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";

  if (normalized === "D" || normalized === "DAY" || normalized === "DAYS") {
    return "days";
  }

  if (normalized === "W" || normalized === "WEEK" || normalized === "WEEKS") {
    return "weeks";
  }

  return null;
}

export function toBookingRequestRepeatUnitCode(value: BookingRequestRepeatUnit | null): string | null {
  if (value === "days") {
    return "D";
  }

  if (value === "weeks") {
    return "W";
  }

  return null;
}

export function fromBookingRequestLessonLocationCode(
  value: unknown
): BookingRequestLessonLocation | null {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : "";

  if (normalized === "T" || normalized === "TUTOR" || normalized === "OFFICE") {
    return "tutorOffice";
  }

  if (normalized === "S" || normalized === "STUDENT" || normalized === "HOME") {
    return "studentHome";
  }

  if (normalized === "O" || normalized === "ONLINE") {
    return "online";
  }

  return null;
}

export function toBookingRequestLessonLocationCode(
  value: BookingRequestLessonLocation | null
): string | null {
  if (value === "tutorOffice") {
    return "T";
  }

  if (value === "studentHome") {
    return "S";
  }

  if (value === "online") {
    return "O";
  }

  return null;
}

export function formatBookingRequestLessonLocationLabel(
  value: BookingRequestLessonLocation | null
): string {
  switch (value) {
    case "tutorOffice":
      return "Tutor's office";
    case "studentHome":
      return "Student's home";
    case "online":
      return "Online";
    default:
      return "Not set";
  }
}

export function doesBookingRequestOccurOnDate(
  proposal: BookingRequestProposal,
  dateOnly: string
): boolean {
  if (compareDateOnly(dateOnly, proposal.preferredStartDate) < 0) {
    return false;
  }

  if (proposal.preferredEndDate && compareDateOnly(dateOnly, proposal.preferredEndDate) > 0) {
    return false;
  }

  if (!isBookingRequestRecurring(proposal)) {
    return dateOnly === proposal.preferredStartDate;
  }

  if (proposal.repeatUnit === "days") {
    const dayDifference = getDateOnlyDifferenceInDays(dateOnly, proposal.preferredStartDate);
    return dayDifference >= 0 && dayDifference % clampRepeatEveryWeeks(proposal.repeatEveryWeeks) === 0;
  }

  const weekday = getWeekdayForDateOnly(dateOnly);
  if ((proposal.weekdayMask & (1 << weekday)) === 0) {
    return false;
  }

  const anchorWeekStart = getWeekStartDate(proposal.preferredStartDate);
  const currentWeekStart = getWeekStartDate(dateOnly);
  const weekDifference = Math.floor(
    getDateOnlyDifferenceInDays(currentWeekStart, anchorWeekStart) / 7
  );

  return weekDifference >= 0 && weekDifference % clampRepeatEveryWeeks(proposal.repeatEveryWeeks) === 0;
}

export function buildBookingRequestOccurrencesForRange(input: {
  proposal: BookingRequestProposal;
  timeZone: string;
  rangeStartLocal: string;
  rangeEndLocal: string;
}): BookingRequestOccurrence[] {
  const effectiveRangeEnd = input.proposal.preferredEndDate
    ? compareDateOnly(input.proposal.preferredEndDate, input.rangeEndLocal) < 0
      ? input.proposal.preferredEndDate
      : input.rangeEndLocal
    : input.rangeEndLocal;

  if (compareDateOnly(input.rangeStartLocal, effectiveRangeEnd) > 0) {
    return [];
  }

  const occurrences: BookingRequestOccurrence[] = [];
  let currentDate = input.rangeStartLocal;

  while (compareDateOnly(currentDate, effectiveRangeEnd) <= 0) {
    if (doesBookingRequestOccurOnDate(input.proposal, currentDate)) {
      const startAtUtc = localDateTimeToUtc(
        currentDate,
        input.proposal.preferredStartTimeLocal,
        input.timeZone
      );
      const endAtUtc = localDateTimeToUtc(
        currentDate,
        input.proposal.preferredEndTimeLocal,
        input.timeZone
      );

      if (startAtUtc < endAtUtc) {
        occurrences.push({
          localDate: currentDate,
          startAtUtc,
          endAtUtc
        });
      }
    }

    currentDate = addDaysToDateOnly(currentDate, 1);
  }

  return occurrences;
}

export function formatBookingRequestDateRange(proposal: BookingRequestProposal): string {
  if (!isBookingRequestRecurring(proposal)) {
    return formatDateOnlyForDisplay(proposal.preferredStartDate);
  }

  if (proposal.preferredEndDate) {
    return `${formatDateOnlyForDisplay(proposal.preferredStartDate)} - ${formatDateOnlyForDisplay(proposal.preferredEndDate)}`;
  }

  return `${formatDateOnlyForDisplay(proposal.preferredStartDate)} - Open ended`;
}

export function formatBookingRequestRepeatLabel(proposal: BookingRequestProposal): string {
  if (!isBookingRequestRecurring(proposal)) {
    return "One-off lesson";
  }

  const repeatEveryWeeks = clampRepeatEveryWeeks(proposal.repeatEveryWeeks);
  if (proposal.repeatUnit === "days") {
    return repeatEveryWeeks === 1 ? "Every day" : `Every ${repeatEveryWeeks} days`;
  }

  const weekdays = getBookingRequestWeekdays(proposal.weekdayMask);
  const weekdayLabel = weekdays
    .map((weekday) =>
      new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        timeZone: "UTC"
      }).format(new Date(`2024-03-${String(10 + weekday).padStart(2, "0")}T00:00:00Z`))
    )
    .join(" / ");

  if (repeatEveryWeeks === 1) {
    return `${weekdayLabel} every week`;
  }

  return `${weekdayLabel} every ${repeatEveryWeeks} weeks`;
}

export function formatBookingRequestTimeRange(proposal: BookingRequestProposal): string {
  return `${formatTimeLocalForDisplay(proposal.preferredStartTimeLocal)} - ${formatTimeLocalForDisplay(proposal.preferredEndTimeLocal)}`;
}

export function formatBookingRequestScheduleSummary(proposal: BookingRequestProposal): string {
  const dateRange = formatBookingRequestDateRange(proposal);
  const timeRange = formatBookingRequestTimeRange(proposal);
  const repeatLabel = formatBookingRequestRepeatLabel(proposal);
  const locationLabel = formatBookingRequestLessonLocationLabel(proposal.lessonLocation);

  return `${dateRange} | ${repeatLabel} | ${timeRange} | ${locationLabel}`;
}

export function formatBookingRequestOccurrenceLabel(
  occurrence: BookingRequestOccurrence,
  timeZone: string
): string {
  const localStart = formatUtcInTimeZone(occurrence.startAtUtc, timeZone);
  const localEnd = formatUtcInTimeZone(occurrence.endAtUtc, timeZone);

  return `${formatDateOnlyForCompactDisplay(localStart.date)} ${formatTimeLocalForDisplay(localStart.time)} - ${formatTimeLocalForDisplay(localEnd.time)}`;
}
