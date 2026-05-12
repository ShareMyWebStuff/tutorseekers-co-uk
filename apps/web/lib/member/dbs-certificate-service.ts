import "server-only";

import { execute, query, type DbRow } from "@acme/db";

import { getPresignedGetUrl, getPresignedPutUrl } from "@/src/lib/uploads/presign";
import { mediaCategory } from "@/lib/member/media-constants";
import { resolveMediaBucketName } from "@/lib/member/media-storage";
import { normalizeFileSuffix, sanitizePositiveInteger } from "@/lib/member/media-validation";
import {
  addDbsValidityPeriod,
  isDbsExpired,
  sortDbsCertificatesLatestFirst,
  validateDbsCertificateInput,
  type DbsCertificateStatus
} from "@/lib/member/dbs-certificate-utils";

type CertificateRow = DbRow & {
  id?: unknown;
  tutor_id?: unknown;
  dbs_number?: unknown;
  issue_date?: unknown;
  expiry_date?: unknown;
  status?: unknown;
  reviewed_at?: unknown;
  reviewed_by?: unknown;
  rejection_reason?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
  file_count?: unknown;
};

type FileRow = DbRow & {
  id?: unknown;
  dbs_certificate_id?: unknown;
  storage_key?: unknown;
  original_filename?: unknown;
  mime_type?: unknown;
  file_size?: unknown;
  file_suffix?: unknown;
  page_number?: unknown;
  uploaded_at?: unknown;
};

export type DbsCertificateFileRecord = {
  id: number;
  dbsCertificateId: number;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  fileSuffix: string;
  pageNumber: number | null;
  uploadedAt: string | null;
  previewUrl: string | null;
};

export type DbsCertificateRecord = {
  id: number;
  tutorId: number;
  dbsNumber: string;
  issueDate: string | null;
  expiryDate: string | null;
  status: DbsCertificateStatus;
  reviewedAt: string | null;
  reviewedBy: number | null;
  rejectionReason: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  fileCount: number;
  files: DbsCertificateFileRecord[];
};

export type DbsCertificateUploadFileInput = {
  fileName: string;
  fileSuffix: string;
  contentType: string;
  fileSize: number;
};

export type DbsCertificateUploadRequestResult = {
  certificateId: number;
  files: Array<{
    fileId: number;
    uploadUrl: string;
    storageKey: string;
  }>;
};

const ACCEPTED_DBS_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const MAX_DBS_FILE_BYTES = 8 * 1024 * 1024;

function toNumber(value: unknown): number | null {
  return sanitizePositiveInteger(value);
}

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
}

function toNullableText(value: unknown): string | null {
  const text = toText(value).trim();
  return text.length > 0 ? text : null;
}

function toDateString(value: unknown): string | null {
  if (!value) {
    return null;
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return toNullableText(value);
}

function toDateTimeString(value: unknown): string | null {
  if (!value) {
    return null;
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return toNullableText(value);
}

function normalizeDbsStatus(value: unknown): DbsCertificateStatus {
  const status = toText(value);
  if (
    status === "pending_review" ||
    status === "approved" ||
    status === "rejected" ||
    status === "expired"
  ) {
    return status;
  }
  return "pending_review";
}

function buildDbsCertificateStorageKey(input: {
  tutorId: number;
  certificateId: number;
  fileId: number;
  fileSuffix: string;
}): string {
  const suffix = normalizeFileSuffix(input.fileSuffix);
  return `dbsCertificates/${input.tutorId}/${input.certificateId}/${input.fileId}.${suffix}`;
}

function mapCertificateRow(row: CertificateRow): DbsCertificateRecord | null {
  const id = toNumber(row.id);
  const tutorId = toNumber(row.tutor_id);
  const dbsNumber = toNullableText(row.dbs_number);
  if (!id || !tutorId || !dbsNumber) {
    return null;
  }

  const issueDate = toDateString(row.issue_date);
  const normalizedStatus = normalizeDbsStatus(row.status);

  return {
    id,
    tutorId,
    dbsNumber,
    issueDate,
    expiryDate: toDateString(row.expiry_date) ?? (issueDate ? addDbsValidityPeriod(issueDate) : null),
    status:
      normalizedStatus !== "rejected" && isDbsExpired(issueDate)
        ? "expired"
        : normalizedStatus,
    reviewedAt: toDateTimeString(row.reviewed_at),
    reviewedBy: toNumber(row.reviewed_by),
    rejectionReason: toNullableText(row.rejection_reason),
    createdAt: toDateTimeString(row.created_at),
    updatedAt: toDateTimeString(row.updated_at),
    fileCount: toNumber(row.file_count) ?? 0,
    files: []
  };
}

async function mapFileRow(row: FileRow): Promise<DbsCertificateFileRecord | null> {
  const id = toNumber(row.id);
  const dbsCertificateId = toNumber(row.dbs_certificate_id);
  const storageKey = toNullableText(row.storage_key);
  if (!id || !dbsCertificateId || !storageKey) {
    return null;
  }

  let previewUrl: string | null = null;
  try {
    previewUrl = await getPresignedGetUrl(resolveMediaBucketName(mediaCategory.DBS), storageKey, 900);
  } catch {
    previewUrl = null;
  }

  return {
    id,
    dbsCertificateId,
    storageKey,
    originalFilename: toText(row.original_filename),
    mimeType: toText(row.mime_type),
    fileSize: toNumber(row.file_size) ?? 0,
    fileSuffix: toText(row.file_suffix),
    pageNumber: toNumber(row.page_number),
    uploadedAt: toDateTimeString(row.uploaded_at),
    previewUrl
  };
}

async function ensureUserVerificationRow(userId: number): Promise<void> {
  await execute(
    `
      INSERT INTO user_verifications (
        userId, outstanding, profilePhoto, profileVideo, photo_vs_photo_id, photo, photoId,
        addressId, dbs, reference, groupName, addSubject, profileTitle, about, qualCert
      )
      VALUES (?, false, false, false, false, false, false, false, false, false, false, false, false, false, false)
      ON DUPLICATE KEY UPDATE userId = VALUES(userId)
    `,
    [userId]
  );
}

async function markDbsVerificationPending(userId: number): Promise<void> {
  await ensureUserVerificationRow(userId);
  await execute(
    `
      UPDATE user_verifications
      SET dbs = true,
          outstanding = true
      WHERE userId = ?
    `,
    [userId]
  );
}

export async function getTutorDbsCertificates(userId: number): Promise<DbsCertificateRecord[]> {
  const certificateRows = await query<CertificateRow>(
    `
      SELECT
        cert.*,
        COUNT(files.id) AS file_count
      FROM tutor_dbs_certificates cert
      LEFT JOIN tutor_dbs_certificate_files files ON files.dbs_certificate_id = cert.id
      WHERE cert.tutor_id = ?
      GROUP BY cert.id
      ORDER BY cert.issue_date DESC, cert.id DESC
    `,
    [userId]
  );

  const certificates = certificateRows
    .map(mapCertificateRow)
    .filter((certificate): certificate is DbsCertificateRecord => certificate !== null);

  if (certificates.length === 0) {
    return [];
  }

  const ids = certificates.map((certificate) => certificate.id);
  const placeholders = ids.map(() => "?").join(", ");
  const fileRows = await query<FileRow>(
    `
      SELECT *
      FROM tutor_dbs_certificate_files
      WHERE dbs_certificate_id IN (${placeholders})
      ORDER BY dbs_certificate_id ASC, COALESCE(page_number, id) ASC, id ASC
    `,
    ids
  );

  const files = (await Promise.all(fileRows.map(mapFileRow))).filter(
    (file): file is DbsCertificateFileRecord => file !== null
  );
  const filesByCertificateId = new Map<number, DbsCertificateFileRecord[]>();
  for (const file of files) {
    const existing = filesByCertificateId.get(file.dbsCertificateId) ?? [];
    existing.push(file);
    filesByCertificateId.set(file.dbsCertificateId, existing);
  }

  return certificates.map((certificate) => ({
    ...certificate,
    files: filesByCertificateId.get(certificate.id) ?? []
  }));
}

export async function getLatestTutorDbsCertificate(
  userId: number
): Promise<DbsCertificateRecord | null> {
  const certificates = await getTutorDbsCertificates(userId);
  return sortDbsCertificatesLatestFirst(certificates)[0] ?? null;
}

export async function createDbsCertificateUploadRequest(input: {
  userId: number;
  dbsNumber: string;
  issueDate?: string | null;
  files: DbsCertificateUploadFileInput[];
}): Promise<DbsCertificateUploadRequestResult> {
  const validationError = validateDbsCertificateInput({
    dbsNumber: input.dbsNumber,
    issueDate: input.issueDate ?? null,
    fileCount: input.files.length
  });
  if (validationError) {
    throw new Error(validationError);
  }

  for (const file of input.files) {
    const suffix = normalizeFileSuffix(file.fileSuffix);
    if (!["pdf", "jpg", "jpeg", "png"].includes(suffix)) {
      throw new Error("Accepted file types are PDF, JPG, JPEG and PNG.");
    }
    if (!ACCEPTED_DBS_MIME_TYPES.has(file.contentType)) {
      throw new Error("Accepted file types are PDF, JPG, JPEG and PNG.");
    }
    if (file.fileSize <= 0 || file.fileSize > MAX_DBS_FILE_BYTES) {
      throw new Error("Each DBS file must be 8MB or smaller.");
    }
  }

  const certificateResult = await execute(
    `
      INSERT INTO tutor_dbs_certificates (
        tutor_id, dbs_number, issue_date, expiry_date, status
      ) VALUES (?, ?, ?, ?, 'pending_review')
    `,
    [
      input.userId,
      input.dbsNumber.trim(),
      input.issueDate?.trim() ? input.issueDate.trim() : null,
      null
    ]
  );

  const certificateId = sanitizePositiveInteger(certificateResult.insertId);
  if (!certificateId) {
    throw new Error("Unable to create DBS certificate.");
  }

  const signedFiles: DbsCertificateUploadRequestResult["files"] = [];

  try {
    for (const [index, file] of input.files.entries()) {
      const suffix = normalizeFileSuffix(file.fileSuffix);
      const fileResult = await execute(
        `
          INSERT INTO tutor_dbs_certificate_files (
            dbs_certificate_id,
            storage_key,
            original_filename,
            mime_type,
            file_size,
            file_suffix,
            page_number
          ) VALUES (?, '', ?, ?, ?, ?, ?)
        `,
        [
          certificateId,
          file.fileName.slice(0, 255),
          file.contentType,
          file.fileSize,
          suffix,
          index + 1
        ]
      );

      const fileId = sanitizePositiveInteger(fileResult.insertId);
      if (!fileId) {
        throw new Error("Unable to create DBS certificate file.");
      }

      const storageKey = buildDbsCertificateStorageKey({
        tutorId: input.userId,
        certificateId,
        fileId,
        fileSuffix: suffix
      });

      await execute(
        "UPDATE tutor_dbs_certificate_files SET storage_key = ? WHERE id = ?",
        [storageKey, fileId]
      );

      const uploadUrl = await getPresignedPutUrl(
        resolveMediaBucketName(mediaCategory.DBS),
        storageKey,
        file.contentType,
        900
      );

      signedFiles.push({ fileId, storageKey, uploadUrl });
    }

    await markDbsVerificationPending(input.userId);
    return { certificateId, files: signedFiles };
  } catch (error) {
    await execute("DELETE FROM tutor_dbs_certificates WHERE id = ? AND tutor_id = ?", [
      certificateId,
      input.userId
    ]);
    throw error;
  }
}
