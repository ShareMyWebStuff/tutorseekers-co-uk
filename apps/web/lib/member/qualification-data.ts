import "server-only";

import { query, type DbRow } from "@acme/db";

import {
  mediaCategory,
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import { normalizeFileSuffix, sanitizePositiveInteger } from "@/lib/member/media-validation";

type ProcedureQualificationRow = DbRow & {
  certificateId?: unknown;
  institute?: unknown;
  level?: unknown;
  certificateYear?: unknown;
  verifiedBy?: unknown;
  certificateVerifiedBy?: unknown;
  comment?: unknown;
  subject?: unknown;
  grade?: unknown;
};

type CertificateEditorQueryRow = DbRow & {
  certificateId: number | string;
  mediaId: number | string | null;
  institute: string;
  level: string;
  certificateYear: number | string;
  comment: string | null;
  examId: number | string | null;
  subject: string | null;
  grade: string | null;
  mediaCatId: number | string | null;
  mediaTypeId: number | string | null;
  fileSuffix: string | null;
};

export type ProfileQualificationRecord = {
  certificateId: number | null;
  institute: string;
  level: string;
  certificateYear: number;
  verifiedBy: number | null;
  comment: string | null;
  exams: Array<{ subject: string; grade: string }>;
};

export type QualificationExamDraft = {
  examId: number | null;
  subject: string;
  grade: string;
};

export type QualificationEditorData = {
  certificateId: number;
  mediaId: number | null;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  fileSuffix: string | null;
  previewUrl: string | null;
  institute: string;
  level: string;
  certificateYear: string;
  comment: string | null;
  exams: QualificationExamDraft[];
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

function toNullableTrimmedString(value: unknown): string | null {
  const text = toTrimmedString(value);
  return text.length > 0 ? text : null;
}

function toCertificateYear(value: unknown): number | null {
  const numeric = sanitizePositiveInteger(value);
  if (!numeric) {
    return null;
  }

  return numeric;
}

function isProcedureQualificationRow(value: unknown): value is ProcedureQualificationRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  const institute = toTrimmedString(value.institute);
  const level = toTrimmedString(value.level);
  const year = toCertificateYear(value.certificateYear);

  return institute.length > 0 && level.length > 0 && year !== null;
}

function collectProcedureQualificationRows(rawProcedureResult: unknown): ProcedureQualificationRow[] {
  const rows: ProcedureQualificationRow[] = [];

  const visit = (node: unknown): void => {
    if (!Array.isArray(node)) {
      return;
    }

    for (const item of node) {
      if (isProcedureQualificationRow(item)) {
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

export function getQualificationsFromProcedureResult(
  rawProcedureResult: unknown
): ProfileQualificationRecord[] {
  const rawRows = collectProcedureQualificationRows(rawProcedureResult);
  const deduped = new Map<string, ProfileQualificationRecord>();

  for (const row of rawRows) {
    const certificateId = sanitizePositiveInteger(row.certificateId);
    const institute = toTrimmedString(row.institute);
    const level = toTrimmedString(row.level);
    const certificateYear = toCertificateYear(row.certificateYear);
    const verifiedBy = sanitizePositiveInteger(row.verifiedBy ?? row.certificateVerifiedBy);
    const comment = toNullableTrimmedString(row.comment);
    const subject = toTrimmedString(row.subject);
    const grade = toTrimmedString(row.grade);

    if (institute.length === 0 || level.length === 0 || !certificateYear) {
      continue;
    }

    const dedupeKey =
      certificateId !== null
        ? `id:${certificateId}`
        : `k:${institute.toLowerCase()}|${level.toLowerCase()}|${certificateYear}`;

    if (!deduped.has(dedupeKey)) {
      deduped.set(dedupeKey, {
        certificateId,
        institute,
        level,
        certificateYear,
        verifiedBy,
        comment,
        exams: []
      });
    }

    const existing = deduped.get(dedupeKey);
    if (existing) {
      const next: ProfileQualificationRecord = { ...existing };

      if (comment) {
        next.comment = comment;
      }

      if (verifiedBy !== null) {
        next.verifiedBy = verifiedBy;
      }

      if (subject.length > 0 && grade.length > 0) {
        const examKey = `${subject.toLowerCase()}|${grade.toLowerCase()}`;
        const hasExam = next.exams.some(
          (exam) => `${exam.subject.toLowerCase()}|${exam.grade.toLowerCase()}` === examKey
        );
        if (!hasExam) {
          next.exams = [...next.exams, { subject, grade }];
        }
      }

      deduped.set(dedupeKey, next);
    }
  }

  return Array.from(deduped.values()).sort((left, right) => {
    if (left.certificateYear !== right.certificateYear) {
      return right.certificateYear - left.certificateYear;
    }

    if (left.certificateId !== null && right.certificateId !== null) {
      return right.certificateId - left.certificateId;
    }

    return left.institute.localeCompare(right.institute);
  });
}

async function maybeGetCertificatePreviewUrl(params: {
  userId: number;
  mediaId: number | null;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  fileSuffix: string | null;
}): Promise<string | null> {
  if (!params.mediaId || !params.fileSuffix) {
    return null;
  }

  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId: params.mediaCatId,
      userId: params.userId,
      mediaTypeId: params.mediaTypeId,
      mediaId: params.mediaId,
      fileSuffix: params.fileSuffix
    });
  } catch {
    return null;
  }
}

export async function getQualificationEditorData(
  userId: number,
  certificateId: number
): Promise<QualificationEditorData | null> {
  const rows = await query<CertificateEditorQueryRow>(
    `
      SELECT
        ec.certificateId,
        ec.mediaId,
        ec.institute,
        ec.level,
        ec.certificateYear,
        ece.comment,
        e.examId,
        e.subject,
        e.grade,
        me.mediaCatId,
        me.mediaTypeId,
        me.fileSuffix
      FROM user_exam_certificate ec
      LEFT JOIN user_exam_certificate_error ece ON ece.certificateId = ec.certificateId
      LEFT JOIN user_exam e
        ON e.userId = ec.userId
       AND e.certificateId = ec.certificateId
      LEFT JOIN user_media_exam me
        ON me.userId = ec.userId
       AND me.mediaId = ec.mediaId
      WHERE ec.userId = ?
        AND ec.certificateId = ?
      ORDER BY e.examId ASC
    `,
    [userId, certificateId]
  );

  if (rows.length === 0) {
    return null;
  }

  const first = rows[0];
  const normalizedCertificateId = sanitizePositiveInteger(first.certificateId);
  if (!normalizedCertificateId) {
    return null;
  }

  const normalizedMediaId = sanitizePositiveInteger(first.mediaId);
  const normalizedMediaCatId =
    sanitizePositiveInteger(first.mediaCatId) ?? mediaCategory.EXAM_CERTIFICATE;
  const normalizedMediaTypeId =
    sanitizePositiveInteger(first.mediaTypeId) ?? mediaType.EXAM_CERTIFICATE;

  const mediaCatId = normalizedMediaCatId as MediaCategoryId;
  const mediaTypeId = normalizedMediaTypeId as MediaTypeId;
  const fileSuffix = first.fileSuffix ? normalizeFileSuffix(first.fileSuffix) : null;

  const exams = rows
    .map((row) => ({
      examId: sanitizePositiveInteger(row.examId),
      subject: toTrimmedString(row.subject),
      grade: toTrimmedString(row.grade)
    }))
    .filter((row) => row.subject.length > 0 && row.grade.length > 0);

  const previewUrl = await maybeGetCertificatePreviewUrl({
    userId,
    mediaId: normalizedMediaId,
    mediaCatId: mediaCatId,
    mediaTypeId: mediaTypeId,
    fileSuffix
  });

  return {
    certificateId: normalizedCertificateId,
    mediaId: normalizedMediaId,
    mediaCatId,
    mediaTypeId,
    fileSuffix,
    previewUrl,
    institute: toTrimmedString(first.institute),
    level: toTrimmedString(first.level),
    certificateYear: String(toCertificateYear(first.certificateYear) ?? ""),
    comment: toNullableTrimmedString(first.comment),
    exams
  };
}
