import "server-only";

import { query, type DbRow } from "@acme/db";

import { getSubjectLevelsBySubjectId } from "@/lib/db/subjects";
import type { SubjectLevelOption, SubjectOption, UserSubject } from "@/lib/member/subject-shared";

export type { SubjectLevelOption, SubjectOption, UserSubject } from "@/lib/member/subject-shared";

type SubjectOptionRow = DbRow & {
  subjectId: number | string;
  subject: string;
};

type UserSubjectRow = DbRow & {
  subjectId: number | string;
  subject: string;
  subLevelId: number | string;
  subLevel_id?: number | string;
  levelItem: string;
  level_item?: string;
  inPerson: number | string | null;
  in_person?: number | string | null;
  online: number | string | null;
};

type ProcedureSubjectRow = DbRow & {
  subjectId?: unknown;
  subject?: unknown;
  subLevelId?: unknown;
  subLevel_id?: unknown;
  levelItem?: unknown;
  level_item?: unknown;
  inPerson?: unknown;
  in_person?: unknown;
  online?: unknown;
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }

    const parsed = Number.parseInt(trimmed, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toTrimmedString(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function toRate(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parsed = Number.parseFloat(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeUserSubjectRow(row: UserSubjectRow): UserSubject | null {
  const subjectId = toPositiveInteger(row.subjectId);
  const subLevelId = toPositiveInteger(row.subLevelId ?? row.subLevel_id);
  const subject = toTrimmedString(row.subject);
  const levelItem = toTrimmedString(row.levelItem ?? row.level_item);

  if (
    subjectId === null ||
    subLevelId === null ||
    subject.length === 0 ||
    levelItem.length === 0
  ) {
    return null;
  }

  return {
    subjectId,
    subject,
    subLevelId,
    levelItem,
    inPerson: toRate(row.inPerson ?? row.in_person),
    online: toRate(row.online)
  };
}

function isProcedureSubjectRow(value: unknown): value is ProcedureSubjectRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  const subjectId = toPositiveInteger(value.subjectId);
  const subLevelId = toPositiveInteger(value.subLevelId ?? value.subLevel_id);
  const subject = toTrimmedString(value.subject);
  const levelItem = toTrimmedString(value.levelItem ?? value.level_item);

  if (subjectId === null || subLevelId === null || subject.length === 0 || levelItem.length === 0) {
    return false;
  }

  return "inPerson" in value || "in_person" in value || "online" in value;
}

function collectProcedureSubjectRows(rawProcedureResult: unknown): ProcedureSubjectRow[] {
  const rows: ProcedureSubjectRow[] = [];

  const visit = (node: unknown): void => {
    if (!Array.isArray(node)) {
      return;
    }

    for (const item of node) {
      if (isProcedureSubjectRow(item)) {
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

function normalizeProcedureSubjectRow(row: ProcedureSubjectRow): UserSubject | null {
  const subjectId = toPositiveInteger(row.subjectId);
  const subLevelId = toPositiveInteger(row.subLevelId ?? row.subLevel_id);
  const subject = toTrimmedString(row.subject);
  const levelItem = toTrimmedString(row.levelItem ?? row.level_item);

  if (
    subjectId === null ||
    subLevelId === null ||
    subject.length === 0 ||
    levelItem.length === 0
  ) {
    return null;
  }

  return {
    subjectId,
    subject,
    subLevelId,
    levelItem,
    inPerson: toRate(row.inPerson ?? row.in_person),
    online: toRate(row.online)
  };
}

function sortSubjects(rows: UserSubject[]): UserSubject[] {
  return [...rows].sort((left, right) => {
    const subjectCompare = left.subject.localeCompare(right.subject);
    if (subjectCompare !== 0) {
      return subjectCompare;
    }

    return left.subLevelId - right.subLevelId;
  });
}

export function getSubjectsFromProcedureResult(rawProcedureResult: unknown): UserSubject[] {
  const rawRows = collectProcedureSubjectRows(rawProcedureResult);
  const deduped = new Map<string, UserSubject>();

  for (const row of rawRows) {
    const normalized = normalizeProcedureSubjectRow(row);
    if (!normalized) {
      continue;
    }

    const key = `${normalized.subjectId}-${normalized.subLevelId}`;
    if (!deduped.has(key)) {
      deduped.set(key, normalized);
    }
  }

  return sortSubjects(Array.from(deduped.values()));
}

export async function getSubjectOptions(): Promise<SubjectOption[]> {
  const rows = await query<SubjectOptionRow>(
    "SELECT subjectId, subject FROM sub_subject ORDER BY subject ASC"
  );

  return rows
    .map((row) => {
      const subjectId = toPositiveInteger(row.subjectId);
      const subject = toTrimmedString(row.subject);
      if (subjectId === null || subject.length === 0) {
        return null;
      }

      return { subjectId, subject };
    })
    .filter((row): row is SubjectOption => row !== null);
}

export async function getSubjectLevelOptionsForSubject(
  subjectId: number
): Promise<SubjectLevelOption[]> {
  const subjectLevels = await getSubjectLevelsBySubjectId(subjectId);
  if (!subjectLevels) {
    return [];
  }

  const deduped = new Map<number, SubjectLevelOption>();
  for (const level of subjectLevels.levels) {
    for (const item of level.items) {
      if (!deduped.has(item.levelItemId)) {
        deduped.set(item.levelItemId, {
          subLevelId: item.levelItemId,
          levelItem: item.levelItemTitle,
          levelId: level.levelId,
          levelTitle: level.levelTitle,
          order: item.order
        });
      }
    }
  }

  return Array.from(deduped.values()).sort((left, right) => {
    if (left.levelId !== right.levelId) {
      return left.levelId - right.levelId;
    }

    if (left.order !== right.order) {
      return left.order - right.order;
    }

    return left.subLevelId - right.subLevelId;
  });
}

export async function getUserSubjectsForMember(userId: number): Promise<UserSubject[]> {
  const rows = await query<UserSubjectRow>(
    `
      SELECT
        s.subjectId,
        ss.subject,
        s.subLevelId,
        sl.levelItem,
        s.inPerson,
        s.online
      FROM user_subject s
      INNER JOIN sub_subject ss ON s.subjectId = ss.subjectId
      INNER JOIN sub_level_item sl ON s.subLevelId = sl.subLevelId
      WHERE s.userId = ?
      ORDER BY s.subjectId ASC, sl.subLevelId ASC
    `,
    [userId]
  );

  return rows
    .map(normalizeUserSubjectRow)
    .filter((row): row is UserSubject => row !== null);
}

export async function getSubjectsEditorData(userId: number): Promise<{
  subjectOptions: SubjectOption[];
  subjects: UserSubject[];
}> {
  const [subjectOptions, subjects] = await Promise.all([
    getSubjectOptions(),
    getUserSubjectsForMember(userId)
  ]);

  return {
    subjectOptions,
    subjects
  };
}
