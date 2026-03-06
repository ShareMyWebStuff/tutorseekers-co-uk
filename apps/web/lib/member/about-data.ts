import "server-only";

import { getPool, type DbRow } from "@acme/db";

export type AboutFieldName = "aboutYou" | "experience" | "methods";

export type AboutValues = Record<AboutFieldName, string>;

export type AboutStatus = "empty" | "verified" | "pending" | "rejected";

export type NormalizedAboutData = {
  values: AboutValues;
  errors: AboutValues;
  status: AboutStatus;
  hasVerifiedRow: boolean;
  hasPendingRow: boolean;
  hasErrorRow: boolean;
  hasRejectionErrors: boolean;
  rejectedFields: AboutFieldName[];
  isBlank: boolean;
};

type AboutRecordCode = "O" | "N" | "E";

type AboutProcedureRow = DbRow & {
  record?: unknown;
  aboutYou?: unknown;
  about_you?: unknown;
  experience?: unknown;
  methods?: unknown;
  aboutYouNew?: unknown;
  about_you_new?: unknown;
  experienceNew?: unknown;
  experience_new?: unknown;
  methodsNew?: unknown;
  methods_new?: unknown;
  aboutYouError?: unknown;
  about_you_error?: unknown;
  experienceError?: unknown;
  experience_error?: unknown;
  methodsError?: unknown;
  methods_error?: unknown;
};

const EMPTY_VALUES: AboutValues = {
  aboutYou: "",
  experience: "",
  methods: ""
};

function getRecordCode(value: unknown): AboutRecordCode | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toUpperCase();
  if (normalized === "O" || normalized === "N" || normalized === "E") {
    return normalized;
  }

  return null;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAboutRow(value: unknown): value is AboutProcedureRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  return getRecordCode(value.record) !== null;
}

function readString(
  row: Record<string, unknown> | null | undefined,
  keys: readonly string[]
): string {
  if (!row) {
    return "";
  }

  for (const key of keys) {
    const candidate = row[key];
    if (typeof candidate === "string") {
      return candidate;
    }

    if (candidate === null || candidate === undefined) {
      continue;
    }

    return String(candidate);
  }

  return "";
}

function toTrimmedOrEmpty(value: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "";
}

function pickDisplayValues(
  verifiedRow: AboutProcedureRow | null,
  pendingRow: AboutProcedureRow | null
): AboutValues {
  const source = pendingRow ?? verifiedRow;
  if (!source) {
    return { ...EMPTY_VALUES };
  }

  return {
    aboutYou: readString(source, ["aboutYouNew", "about_you_new", "aboutYou", "about_you"]),
    experience: readString(source, ["experienceNew", "experience_new", "experience"]),
    methods: readString(source, ["methodsNew", "methods_new", "methods"])
  };
}

function pickErrorValues(
  errorRow: AboutProcedureRow | null,
  hasPendingRow: boolean
): AboutValues {
  if (!hasPendingRow || !errorRow) {
    return { ...EMPTY_VALUES };
  }

  return {
    aboutYou: toTrimmedOrEmpty(readString(errorRow, ["aboutYouError", "about_you_error"])),
    experience: toTrimmedOrEmpty(readString(errorRow, ["experienceError", "experience_error"])),
    methods: toTrimmedOrEmpty(readString(errorRow, ["methodsError", "methods_error"]))
  };
}

function collectAboutRows(rawProcedureResult: unknown): AboutProcedureRow[] {
  const rows: AboutProcedureRow[] = [];

  const visit = (node: unknown): void => {
    if (!Array.isArray(node)) {
      return;
    }

    for (const item of node) {
      if (isAboutRow(item)) {
        rows.push(item);
        continue;
      }

      if (Array.isArray(item)) {
        visit(item);
      }
    }
  };

  visit(rawProcedureResult);
  return rows;
}

function hasAnyRejectionError(values: AboutValues): boolean {
  return (
    values.aboutYou.length > 0 || values.experience.length > 0 || values.methods.length > 0
  );
}

export function normalizeAboutRows(rows: AboutProcedureRow[]): NormalizedAboutData {
  let verifiedRow: AboutProcedureRow | null = null;
  let pendingRow: AboutProcedureRow | null = null;
  let errorRow: AboutProcedureRow | null = null;

  for (const row of rows) {
    const record = getRecordCode(row.record);
    if (record === "O" && !verifiedRow) {
      verifiedRow = row;
      continue;
    }

    if (record === "N" && !pendingRow) {
      pendingRow = row;
      continue;
    }

    if (record === "E" && !errorRow) {
      errorRow = row;
    }
  }

  const values = pickDisplayValues(verifiedRow, pendingRow);
  const errors = pickErrorValues(errorRow, pendingRow !== null);
  const hasRejectionErrors = hasAnyRejectionError(errors);

  const rejectedFields: AboutFieldName[] = [];
  if (errors.aboutYou.length > 0) {
    rejectedFields.push("aboutYou");
  }
  if (errors.experience.length > 0) {
    rejectedFields.push("experience");
  }
  if (errors.methods.length > 0) {
    rejectedFields.push("methods");
  }

  const isBlank =
    values.aboutYou.trim().length === 0 &&
    values.experience.trim().length === 0 &&
    values.methods.trim().length === 0;

  let status: AboutStatus = "empty";
  if (pendingRow) {
    // An explicit clear (all fields blank) should not show as pending verification.
    status = hasRejectionErrors ? "rejected" : isBlank ? "verified" : "pending";
  } else if (verifiedRow) {
    status = "verified";
  }

  return {
    values,
    errors,
    status,
    hasVerifiedRow: verifiedRow !== null,
    hasPendingRow: pendingRow !== null,
    hasErrorRow: errorRow !== null,
    hasRejectionErrors,
    rejectedFields,
    isBlank
  };
}

export async function getProfileProcedureResult(userId: number): Promise<unknown> {
  const [rawResult] = await getPool().query("CALL `spGetMyProfile`(?)", [userId]);
  return rawResult;
}

export function getAboutFromProcedureResult(rawProcedureResult: unknown): NormalizedAboutData {
  const aboutRows = collectAboutRows(rawProcedureResult);
  return normalizeAboutRows(aboutRows);
}

export async function getAboutFromProfileProcedure(userId: number): Promise<NormalizedAboutData> {
  const rawResult = await getProfileProcedureResult(userId);
  const aboutRows = collectAboutRows(rawResult);
  return normalizeAboutRows(aboutRows);
}
