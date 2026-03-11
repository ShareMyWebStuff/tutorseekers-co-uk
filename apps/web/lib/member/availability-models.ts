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

export type TutorAvailabilitySetting = {
  userId: number;
  timeZone: string;
  slotDurationMinutes: number;
};

export type TutorAvailabilityRule = {
  availabilityRuleId: number;
  userId: number;
  weekday: number;
  startTimeLocal: string;
  endTimeLocal: string;
  effectiveStartDate: string | null;
  effectiveEndDate: string | null;
  isActive: boolean;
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
};

export type BookLessonResult = {
  lessonBookingId: number;
  tutorUserId: number;
  bookedStartUtc: string;
  bookedEndUtc: string;
};
