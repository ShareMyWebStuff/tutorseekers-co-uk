export const DEFAULT_AVAILABILITY_TIME_ZONE = "Europe/London";
export const DEFAULT_SLOT_DURATION_MINUTES = 60;
export const AVAILABILITY_PREVIEW_DAYS = 14;
export const BOOKABLE_AVAILABILITY_DAYS = 30;
export const AVAILABILITY_SYNC_DAYS = 90;

export const WEEKDAY_OPTIONS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" }
] as const;

export const SLOT_DURATION_OPTIONS = [
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "60 minutes" },
  { value: 90, label: "90 minutes" },
  { value: 120, label: "120 minutes" }
] as const;

export const AVAILABILITY_RECURRENCE_OPTIONS = [
  { value: "once", label: "One-off" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" }
] as const;

export const AVAILABILITY_BOOKING_MODE_OPTIONS = [
  { value: "direct", label: "Request bookings directly" },
  { value: "message", label: "Message for availability" }
] as const;

export type TutorAvailabilityRecurrenceType =
  typeof AVAILABILITY_RECURRENCE_OPTIONS[number]["value"];
export type TutorAvailabilityBookingMode =
  typeof AVAILABILITY_BOOKING_MODE_OPTIONS[number]["value"];

export type TutorAvailabilitySetting = {
  userId: number;
  timeZone: string;
  slotDurationMinutes: number;
};

export type TutorAvailabilityRule = {
  availabilityRuleId: number;
  userId: number;
  recurrenceType: TutorAvailabilityRecurrenceType;
  weekdayMask: number;
  weekdays: number[];
  startTimeLocal: string;
  endTimeLocal: string;
  effectiveStartDate: string;
  effectiveEndDate: string | null;
  bookingMode: TutorAvailabilityBookingMode;
  isActive: boolean;
  bookedLessonCount: number;
};

export type TutorAvailabilityBlock = {
  availabilityBlockId: number;
  userId: number;
  startAtUtc: string;
  endAtUtc: string;
  localDate: string;
  localStartTime: string;
  localEndTime: string;
};

export type TutorAvailabilityOverride = {
  availabilityOverrideId: number;
  userId: number;
  startAtUtc: string;
  endAtUtc: string;
  note: string | null;
  localDate: string;
  localStartTime: string;
  localEndTime: string;
};

export type TutorAvailabilitySlot = {
  availabilitySlotId: number;
  userId: number;
  slotStartUtc: string;
  slotEndUtc: string;
  localDate: string;
  localStartTime: string;
  localEndTime: string;
};

export type TutorAvailabilityEditorData = {
  settings: TutorAvailabilitySetting;
  rules: TutorAvailabilityRule[];
  blocks: TutorAvailabilityBlock[];
  overrides: TutorAvailabilityOverride[];
  previewSlots: TutorAvailabilitySlot[];
};

export type TutorAvailabilitySummary = {
  settings: TutorAvailabilitySetting;
  ruleCount: number;
  blockCount: number;
  overrideCount: number;
};

export type TutorBookingPageData = {
  tutorUserId: number;
  settings: TutorAvailabilitySetting;
  slots: TutorAvailabilitySlot[];
  bookingAccess: "direct" | "message-only" | "unavailable";
};

export type BookLessonResult = {
  lessonBookingId: number;
  tutorUserId: number;
  bookedStartUtc: string;
  bookedEndUtc: string;
};

export type TutorWeeklyAvailabilityWindow = {
  startTimeLocal: string;
  endTimeLocal: string;
  bookingMode: TutorAvailabilityBookingMode;
  displayState: "available" | "blocked";
};

export type TutorWeeklyAvailabilityDay = {
  localDate: string;
  weekdayLabel: string;
  dateLabel: string;
  compactLabel: string;
  isSelectedDate: boolean;
  windows: TutorWeeklyAvailabilityWindow[];
  directWindowCount: number;
  messageWindowCount: number;
  blockedWindowCount: number;
};

export type TutorWeeklyAvailabilityView = {
  timeZone: string;
  weekStartDate: string;
  weekEndDate: string;
  selectedDate: string;
  totalWindowCount: number;
  directWindowCount: number;
  messageWindowCount: number;
  blockedWindowCount: number;
  bookingState: "direct" | "message-only" | "mixed" | "unavailable";
  days: TutorWeeklyAvailabilityDay[];
};

export type TutorAvailabilityModeSummary = {
  hasDirectAvailability: boolean;
  hasMessageAvailability: boolean;
  activeRuleCount: number;
};
