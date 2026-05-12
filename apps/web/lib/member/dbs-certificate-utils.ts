export const DBS_CERTIFICATE_STATUSES = [
  "pending_review",
  "approved",
  "rejected",
  "expired"
] as const;

export type DbsCertificateStatus = (typeof DBS_CERTIFICATE_STATUSES)[number];

export type DbsCertificateDateInput = {
  issueDate: string | null;
  expiryDate: string | null;
};

export const DBS_VALID_MONTHS = 12;

export function isValidDbsNumber(value: string): boolean {
  return /^\d{12}$/.test(value.trim());
}

function parseDateOnly(value: string): Date | null {
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

export function isValidDateOnly(value: string): boolean {
  return parseDateOnly(value) !== null;
}

export function isFutureDateOnly(value: string): boolean {
  const parsed = parseDateOnly(value);
  if (!parsed) {
    return false;
  }

  return parsed > getToday();
}

export function isPastDateOnly(value: string): boolean {
  const parsed = parseDateOnly(value);
  if (!parsed) {
    return false;
  }

  return parsed < getToday();
}

function getToday(date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDbsValidityPeriod(issueDate: string): string | null {
  const parsed = parseDateOnly(issueDate);
  if (!parsed) {
    return null;
  }

  const validUntil = new Date(parsed);
  validUntil.setMonth(validUntil.getMonth() + DBS_VALID_MONTHS);
  const year = validUntil.getFullYear();
  const month = String(validUntil.getMonth() + 1).padStart(2, "0");
  const day = String(validUntil.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isDbsExpired(issueDate: string | null, today = new Date()): boolean {
  if (!issueDate) {
    return false;
  }

  const validUntil = addDbsValidityPeriod(issueDate);
  if (!validUntil) {
    return false;
  }

  const validUntilDate = parseDateOnly(validUntil);
  return validUntilDate ? validUntilDate < getToday(today) : false;
}

export function compareDbsCertificateDates(
  left: DbsCertificateDateInput,
  right: DbsCertificateDateInput
): number {
  const leftValue = left.expiryDate ?? left.issueDate ?? "";
  const rightValue = right.expiryDate ?? right.issueDate ?? "";
  return leftValue.localeCompare(rightValue);
}

export function sortDbsCertificatesLatestFirst<T extends DbsCertificateDateInput>(
  certificates: T[]
): T[] {
  return [...certificates].sort((left, right) => compareDbsCertificateDates(right, left));
}

export function validateDbsCertificateInput(input: {
  dbsNumber: string;
  issueDate?: string | null;
  fileCount: number;
}): string | null {
  if (!input.dbsNumber.trim()) {
    return "DBS number is required.";
  }

  if (!isValidDbsNumber(input.dbsNumber)) {
    return "DBS Number must be exactly 12 digits.";
  }

  if (!input.issueDate?.trim()) {
    return "Issue date is required.";
  }

  if (!isValidDateOnly(input.issueDate)) {
    return "Issue date must be a valid date.";
  }

  if (!isPastDateOnly(input.issueDate)) {
    return "Issue date must be in the past.";
  }

  if (input.fileCount < 1) {
    return "Upload at least one DBS certificate file.";
  }

  return null;
}
