import "server-only";

import { execute, query, type DbRow } from "@acme/db";

import {
  mediaCategory,
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import {
  createMediaDownloadSignedUrl,
  createMediaUploadSignedUrl,
  deleteMediaObject
} from "@/lib/member/media-storage";
import {
  canAddMediaToCategory,
  getAllowedTypesForCategory,
  getOppositeDrivingLicencePair,
  isMediaCategoryId,
  isMediaTypeAllowedForCategory,
  isMediaTypeId,
  normalizeFileSuffix,
  sanitizePositiveInteger
} from "@/lib/member/media-validation";

type GenericRow = DbRow & Record<string, unknown>;

type ProfileMediaRow = DbRow & {
  mediaId: number | string;
  userId: number | string;
  mediaCatId: number | string;
  mediaTypeId: number | string;
  slotNo: number | string;
  fileSuffix: string;
  status: string;
  verifiedBy: number | string | null;
  comment: string | null;
  rejectedBy: number | string | null;
};

type ProfileMediaReviewSummaryRow = DbRow & {
  mediaCatId: number | string;
  mediaId: number | string;
  comment: string | null;
};

type AuthMediaRow = DbRow & {
  mediaId: number | string;
  userId: number | string;
  mediaCatId: number | string;
  mediaTypeId: number | string;
  slotNo: number | string;
  fileSuffix: string;
  issCtryId: number | string | null;
  dbsNo: string | null;
  issueExpiryDt: Date | string | null;
  status: string;
  verifiedBy: number | string | null;
  comment: string | null;
  rejectedBy: number | string | null;
};

type ExamMediaRow = DbRow & {
  userId: number | string;
  institute: string;
  level: string;
  certificateYear: number | string;
  valid: number | boolean;
  certificateVerifiedBy: number | string | null;
  subject: string;
  grade: string;
  mediaId: number | string;
  mediaCatId: number | string;
  mediaTypeId: number | string;
  slotNo: number | string;
  fileSuffix: string;
  mediaStatus: string;
  mediaVerifiedBy: number | string | null;
  comment: string | null;
  rejectedBy: number | string | null;
};

type CountRow = DbRow & { total: number | string };
type SlotRow = DbRow & { nextSlot: number | string };
type ExistsRow = DbRow & { routineExists: number | string };
type CountryRow = DbRow & {
  countryId: number | string;
  ctryCode: string;
  country: string;
};

export type MediaProfileRecord = {
  mediaId: number;
  userId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotNo: number;
  fileSuffix: string;
  status: string;
  verifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
};

export type RejectedProfileMediaSummary = {
  mediaCatId: MediaCategoryId;
  comment: string;
};

export type MediaAuthRecord = {
  mediaId: number;
  userId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotNo: number;
  fileSuffix: string;
  issCtryId: number | null;
  dbsNo: string | null;
  issueExpiryDt: string | null;
  status: string;
  verifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
};

export type MediaExamRecord = {
  userId: number;
  institute: string;
  level: string;
  certificateYear: number;
  valid: boolean;
  certificateVerifiedBy: number | null;
  subject: string;
  grade: string;
  mediaId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotNo: number;
  fileSuffix: string;
  mediaStatus: string;
  mediaVerifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
};

export type UploadRequestResult = {
  mediaId: number;
  slotNo: number;
  bucket: string;
  key: string;
  uploadUrl: string;
};

export type GeoCountryOption = {
  countryId: number;
  ctryCode: string;
  country: string;
};

let geoCountryOptionsPromise: Promise<GeoCountryOption[]> | null = null;

export type AuthMediaFetchResult = {
  rows: MediaAuthRecord[];
  allowedMediaTypes: readonly MediaTypeId[];
  blockedMediaTypeId: MediaTypeId | null;
};

type MediaTableMetadata = {
  tableName: "user_media_profile" | "user_media_auth" | "user_media_exam";
  rejectionTableName:
    | "user_media_profile_rejection"
    | "user_media_auth_rejection"
    | "user_media_exam_rejection";
};

type VerificationFlagColumn =
  | "profilePhoto"
  | "profileVideo"
  | "photo"
  | "photoId"
  | "addressId"
  | "dbs";

function toNumber(value: unknown): number | null {
  return sanitizePositiveInteger(value);
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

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
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function ensureMediaCategoryId(value: unknown): MediaCategoryId {
  if (!isMediaCategoryId(value)) {
    throw new Error("Invalid media category.");
  }

  return value;
}

function ensureMediaTypeId(value: unknown): MediaTypeId {
  if (!isMediaTypeId(value)) {
    throw new Error("Invalid media type.");
  }

  return value;
}

function resolveMediaTable(mediaCatId: MediaCategoryId): MediaTableMetadata {
  if (
    mediaCatId === mediaCategory.PROFILE_PHOTO ||
    mediaCatId === mediaCategory.TUTOR_VIDEO ||
    mediaCatId === mediaCategory.BLOG_IMAGES
  ) {
    return {
      tableName: "user_media_profile",
      rejectionTableName: "user_media_profile_rejection"
    };
  }

  if (
    mediaCatId === mediaCategory.PROOF_OF_ID ||
    mediaCatId === mediaCategory.PROOF_OF_ADDRESS ||
    mediaCatId === mediaCategory.DBS ||
    mediaCatId === mediaCategory.AUTH_PHOTO ||
    mediaCatId === mediaCategory.REFERENCES
  ) {
    return {
      tableName: "user_media_auth",
      rejectionTableName: "user_media_auth_rejection"
    };
  }

  return {
    tableName: "user_media_exam",
    rejectionTableName: "user_media_exam_rejection"
  };
}

function resolveUploadVerificationFlag(
  mediaCatId: MediaCategoryId
): VerificationFlagColumn | null {
  if (mediaCatId === mediaCategory.PROFILE_PHOTO) {
    return "profilePhoto";
  }

  if (mediaCatId === mediaCategory.TUTOR_VIDEO) {
    return "profileVideo";
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return "photoId";
  }

  if (mediaCatId === mediaCategory.AUTH_PHOTO) {
    return "photo";
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return "addressId";
  }

  if (mediaCatId === mediaCategory.DBS) {
    return "dbs";
  }

  return null;
}

async function ensureUserVerificationRow(userId: number): Promise<void> {
  await execute(
    `
      INSERT INTO user_verifications (
        userId,
        outstanding,
        profilePhoto,
        profileVideo,
        photo_vs_photo_id,
        photo,
        photoId,
        addressId,
        dbs,
        reference,
        groupName,
        addSubject,
        profileTitle,
        about,
        qualCert
      ) VALUES (
        ?,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false,
        false
      )
      ON DUPLICATE KEY UPDATE userId = VALUES(userId)
    `,
    [userId]
  );
}

async function markVerificationPendingForUpload(
  userId: number,
  mediaCatId: MediaCategoryId
): Promise<void> {
  const flagColumn = resolveUploadVerificationFlag(mediaCatId);
  if (!flagColumn) {
    return;
  }

  await ensureUserVerificationRow(userId);
  await execute(
    `
      UPDATE user_verifications
      SET ${flagColumn} = true,
          outstanding = true
      WHERE userId = ?
    `,
    [userId]
  );
}

async function maybeGetPreviewUrl(
  mediaCatId: MediaCategoryId,
  userId: number,
  mediaTypeId: MediaTypeId,
  mediaId: number,
  fileSuffix: string
): Promise<string | null> {
  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId,
      userId,
      mediaTypeId,
      mediaId,
      fileSuffix
    });
  } catch {
    return null;
  }
}

async function fetchCategoryCount(userId: number, mediaCatId: MediaCategoryId): Promise<number> {
  const metadata = resolveMediaTable(mediaCatId);
  const rows = await query<CountRow>(
    `SELECT COUNT(*) AS total FROM ${metadata.tableName} WHERE userId = ? AND mediaCatId = ?`,
    [userId, mediaCatId]
  );

  return sanitizePositiveInteger(rows[0]?.total) ?? 0;
}

async function fetchNextSlotNo(userId: number, mediaCatId: MediaCategoryId): Promise<number> {
  const metadata = resolveMediaTable(mediaCatId);
  const rows = await query<SlotRow>(
    `
      SELECT COALESCE(MAX(slotNo), 0) + 1 AS nextSlot
      FROM ${metadata.tableName}
      WHERE userId = ? AND mediaCatId = ?
    `,
    [userId, mediaCatId]
  );

  return sanitizePositiveInteger(rows[0]?.nextSlot) ?? 1;
}

async function assertMediaTypeAllowed(
  mediaCatId: MediaCategoryId,
  mediaTypeId: MediaTypeId,
  userId: number
): Promise<void> {
  if (!isMediaTypeAllowedForCategory(mediaCatId, mediaTypeId)) {
    throw new Error("This media type is not allowed for the selected category.");
  }

  const oppositeRule = getOppositeDrivingLicencePair(mediaTypeId);
  if (!oppositeRule) {
    return;
  }

  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM user_media_auth
      WHERE userId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
    `,
    [userId, oppositeRule.categoryId, oppositeRule.mediaTypeId]
  );

  const blockedCount = sanitizePositiveInteger(rows[0]?.total) ?? 0;
  if (blockedCount > 0) {
    throw new Error(
      "Driving licence can only be used in one category: proof of ID or proof of address."
    );
  }
}

export async function getMediaProfileRows(
  userId: number,
  mediaTypeId: MediaTypeId,
  mediaCatId?: MediaCategoryId
): Promise<MediaProfileRecord[]> {
  const params: Array<number> = [userId, mediaTypeId];
  let categoryFilterSql = "";
  if (mediaCatId !== undefined) {
    categoryFilterSql = " AND mp.mediaCatId = ? ";
    params.push(mediaCatId);
  }

  const rows = await query<ProfileMediaRow>(
    `
      SELECT
        mp.mediaId,
        mp.userId,
        mp.mediaCatId,
        mp.mediaTypeId,
        mp.slotNo,
        mp.fileSuffix,
        mp.status,
        mp.verifiedBy,
        mpr.comment,
        mpr.rejectedBy
      FROM user_media_profile mp
      LEFT JOIN user_media_profile_rejection mpr ON mp.mediaId = mpr.mediaId
      WHERE mp.userId = ?
        AND mp.mediaTypeId = ?
        ${categoryFilterSql}
      ORDER BY mp.slotNo ASC, mp.mediaId ASC
    `,
    params
  );

  return Promise.all(
    rows.map(async (row) => {
      const normalizedUserId = toNumber(row.userId) ?? userId;
      const normalizedCatId = ensureMediaCategoryId(toNumber(row.mediaCatId));
      const normalizedTypeId = ensureMediaTypeId(toNumber(row.mediaTypeId));
      const normalizedMediaId = toNumber(row.mediaId) ?? 0;
      const fileSuffix = normalizeFileSuffix(toText(row.fileSuffix));
      const previewUrl = await maybeGetPreviewUrl(
        normalizedCatId,
        normalizedUserId,
        normalizedTypeId,
        normalizedMediaId,
        fileSuffix
      );

      return {
        mediaId: normalizedMediaId,
        userId: normalizedUserId,
        mediaCatId: normalizedCatId,
        mediaTypeId: normalizedTypeId,
        slotNo: toNumber(row.slotNo) ?? 0,
        fileSuffix,
        status: toText(row.status),
        verifiedBy: toNullableNumber(row.verifiedBy),
        comment: toNullableText(row.comment),
        rejectedBy: toNullableNumber(row.rejectedBy),
        previewUrl
      };
    })
  );
}

export async function getRejectedProfileMediaSummaries(
  userId: number
): Promise<RejectedProfileMediaSummary[]> {
  const rows = await query<ProfileMediaReviewSummaryRow>(
    `
      SELECT
        mp.mediaCatId,
        mp.mediaId,
        mpr.comment
      FROM user_media_profile mp
      INNER JOIN user_media_profile_rejection mpr ON mp.mediaId = mpr.mediaId
      WHERE mp.userId = ?
        AND mp.mediaCatId IN (?, ?)
        AND mpr.comment IS NOT NULL
      ORDER BY mp.mediaId DESC
    `,
    [userId, mediaCategory.PROFILE_PHOTO, mediaCategory.TUTOR_VIDEO]
  );

  const summaries = new Map<MediaCategoryId, RejectedProfileMediaSummary>();

  for (const row of rows) {
    const mediaCatId = toNumber(row.mediaCatId);
    const comment = toNullableText(row.comment);
    if (!mediaCatId || !comment) {
      continue;
    }

    const normalizedMediaCatId = ensureMediaCategoryId(mediaCatId);
    if (
      normalizedMediaCatId !== mediaCategory.PROFILE_PHOTO &&
      normalizedMediaCatId !== mediaCategory.TUTOR_VIDEO
    ) {
      continue;
    }

    if (!summaries.has(normalizedMediaCatId)) {
      summaries.set(normalizedMediaCatId, {
        mediaCatId: normalizedMediaCatId,
        comment
      });
    }
  }

  return [mediaCategory.PROFILE_PHOTO, mediaCategory.TUTOR_VIDEO]
    .map((mediaCatId) => summaries.get(mediaCatId) ?? null)
    .filter((summary): summary is RejectedProfileMediaSummary => summary !== null);
}

async function getBlockedTypeForAuthCategory(
  userId: number,
  mediaCatId: MediaCategoryId
): Promise<MediaTypeId | null> {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    const rows = await query<CountRow>(
      `
        SELECT COUNT(*) AS total
        FROM user_media_auth
        WHERE userId = ?
          AND mediaCatId = ?
          AND mediaTypeId = ?
      `,
      [userId, mediaCategory.PROOF_OF_ADDRESS, mediaType.ADDR_DRIVING_LICENCE]
    );
    const count = sanitizePositiveInteger(rows[0]?.total) ?? 0;
    return count > 0 ? mediaType.ID_DRIVING_LICENCE : null;
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    const rows = await query<CountRow>(
      `
        SELECT COUNT(*) AS total
        FROM user_media_auth
        WHERE userId = ?
          AND mediaCatId = ?
          AND mediaTypeId = ?
      `,
      [userId, mediaCategory.PROOF_OF_ID, mediaType.ID_DRIVING_LICENCE]
    );
    const count = sanitizePositiveInteger(rows[0]?.total) ?? 0;
    return count > 0 ? mediaType.ADDR_DRIVING_LICENCE : null;
  }

  return null;
}

export async function getMediaAuthRows(
  userId: number,
  mediaCatId: MediaCategoryId
): Promise<AuthMediaFetchResult> {
  const allowedMediaTypes = getAllowedTypesForCategory(mediaCatId);
  if (allowedMediaTypes.length === 0) {
    return {
      rows: [],
      allowedMediaTypes,
      blockedMediaTypeId: null
    };
  }

  const placeholders = allowedMediaTypes.map(() => "?").join(", ");
  const rows = await query<AuthMediaRow>(
    `
      SELECT
        ma.mediaId,
        ma.userId,
        ma.mediaCatId,
        ma.mediaTypeId,
        ma.slotNo,
        ma.fileSuffix,
        ma.issCtryId,
        ma.dbsNo,
        ma.issueExpiryDt,
        ma.status,
        ma.verifiedBy,
        mar.comment,
        mar.rejectedBy
      FROM user_media_auth ma
      LEFT JOIN user_media_auth_rejection mar ON ma.mediaId = mar.mediaId
      WHERE ma.userId = ?
        AND ma.mediaCatId = ?
        AND ma.mediaTypeId IN (${placeholders})
      ORDER BY ma.slotNo ASC, ma.mediaId ASC
    `,
    [userId, mediaCatId, ...allowedMediaTypes]
  );

  const mappedRows = await Promise.all(
    rows.map(async (row) => {
      const normalizedUserId = toNumber(row.userId) ?? userId;
      const normalizedCatId = ensureMediaCategoryId(toNumber(row.mediaCatId));
      const normalizedTypeId = ensureMediaTypeId(toNumber(row.mediaTypeId));
      const normalizedMediaId = toNumber(row.mediaId) ?? 0;
      const fileSuffix = normalizeFileSuffix(toText(row.fileSuffix));
      const previewUrl = await maybeGetPreviewUrl(
        normalizedCatId,
        normalizedUserId,
        normalizedTypeId,
        normalizedMediaId,
        fileSuffix
      );

      const issueExpiryDate =
        row.issueExpiryDt instanceof Date
          ? row.issueExpiryDt.toISOString().slice(0, 10)
          : toNullableText(row.issueExpiryDt);

      return {
        mediaId: normalizedMediaId,
        userId: normalizedUserId,
        mediaCatId: normalizedCatId,
        mediaTypeId: normalizedTypeId,
        slotNo: toNumber(row.slotNo) ?? 0,
        fileSuffix,
        issCtryId: toNullableNumber(row.issCtryId),
        dbsNo: toNullableText(row.dbsNo),
        issueExpiryDt: issueExpiryDate,
        status: toText(row.status),
        verifiedBy: toNullableNumber(row.verifiedBy),
        comment: toNullableText(row.comment),
        rejectedBy: toNullableNumber(row.rejectedBy),
        previewUrl
      };
    })
  );

  return {
    rows: mappedRows,
    allowedMediaTypes,
    blockedMediaTypeId: await getBlockedTypeForAuthCategory(userId, mediaCatId)
  };
}

export async function getMediaExamRows(
  userId: number,
  certificateId?: number
): Promise<MediaExamRecord[]> {
  const whereCertificateId = certificateId ? " AND ec.certificateId = ? " : "";
  const queryParams = certificateId ? [userId, certificateId] : [userId];

  const rows = await query<ExamMediaRow>(
    `
      SELECT
        ec.userId,
        ec.institute,
        ec.level,
        ec.certificateYear,
        ec.valid,
        ec.verifiedBy AS certificateVerifiedBy,
        e.subject,
        e.grade,
        me.mediaId,
        me.mediaCatId,
        me.mediaTypeId,
        me.slotNo,
        me.fileSuffix,
        me.status AS mediaStatus,
        me.verifiedBy AS mediaVerifiedBy,
        mer.comment,
        mer.rejectedBy
      FROM user_exam_certificate ec
      INNER JOIN user_exam e ON ec.certificateId = e.certificateId
      INNER JOIN user_media_exam me ON me.mediaId = ec.mediaId
      LEFT JOIN user_media_exam_rejection mer ON me.mediaId = mer.mediaId
      WHERE ec.userId = ?
      ${whereCertificateId}
      ORDER BY ec.certificateYear DESC, ec.certificateId DESC, e.examId ASC
    `,
    queryParams
  );

  return Promise.all(
    rows.map(async (row) => {
      const normalizedUserId = toNumber(row.userId) ?? userId;
      const normalizedCatId = ensureMediaCategoryId(toNumber(row.mediaCatId));
      const normalizedTypeId = ensureMediaTypeId(toNumber(row.mediaTypeId));
      const normalizedMediaId = toNumber(row.mediaId) ?? 0;
      const fileSuffix = normalizeFileSuffix(toText(row.fileSuffix));
      const previewUrl = await maybeGetPreviewUrl(
        normalizedCatId,
        normalizedUserId,
        normalizedTypeId,
        normalizedMediaId,
        fileSuffix
      );

      return {
        userId: normalizedUserId,
        institute: toText(row.institute),
        level: toText(row.level),
        certificateYear: toNumber(row.certificateYear) ?? 0,
        valid: Boolean(row.valid),
        certificateVerifiedBy: toNullableNumber(row.certificateVerifiedBy),
        subject: toText(row.subject),
        grade: toText(row.grade),
        mediaId: normalizedMediaId,
        mediaCatId: normalizedCatId,
        mediaTypeId: normalizedTypeId,
        slotNo: toNumber(row.slotNo) ?? 0,
        fileSuffix,
        mediaStatus: toText(row.mediaStatus),
        mediaVerifiedBy: toNullableNumber(row.mediaVerifiedBy),
        comment: toNullableText(row.comment),
        rejectedBy: toNullableNumber(row.rejectedBy),
        previewUrl
      };
    })
  );
}

export async function createMediaUploadRequest(params: {
  userId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  fileSuffix: string;
  contentType: string;
  issCtryId?: number | null;
  dbsNo?: string | null;
  issueExpiryDt?: string | null;
}): Promise<UploadRequestResult> {
  const normalizedSuffix = normalizeFileSuffix(params.fileSuffix);
  await assertMediaTypeAllowed(params.mediaCatId, params.mediaTypeId, params.userId);

  const currentCount = await fetchCategoryCount(params.userId, params.mediaCatId);
  if (!canAddMediaToCategory(params.mediaCatId, currentCount)) {
    throw new Error("You have reached the upload limit for this media category.");
  }

  const slotNo = await fetchNextSlotNo(params.userId, params.mediaCatId);
  const metadata = resolveMediaTable(params.mediaCatId);

  const result =
    metadata.tableName === "user_media_auth"
      ? await execute(
          `
            INSERT INTO ${metadata.tableName} (
              userId,
              mediaCatId,
              mediaTypeId,
              slotNo,
              fileSuffix,
              issCtryId,
              dbsNo,
              issueExpiryDt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `,
          [
            params.userId,
            params.mediaCatId,
            params.mediaTypeId,
            slotNo,
            normalizedSuffix,
            params.issCtryId ?? null,
            params.dbsNo?.trim() ? params.dbsNo.trim() : null,
            params.issueExpiryDt?.trim() ? params.issueExpiryDt.trim() : null
          ]
        )
      : await execute(
          `
            INSERT INTO ${metadata.tableName} (
              userId,
              mediaCatId,
              mediaTypeId,
              slotNo,
              fileSuffix
            ) VALUES (?, ?, ?, ?, ?)
          `,
          [params.userId, params.mediaCatId, params.mediaTypeId, slotNo, normalizedSuffix]
        );

  const mediaId = sanitizePositiveInteger(result.insertId);
  if (!mediaId) {
    throw new Error("Unable to create media row.");
  }

  try {
    const signed = await createMediaUploadSignedUrl({
      mediaCatId: params.mediaCatId,
      userId: params.userId,
      mediaTypeId: params.mediaTypeId,
      mediaId,
      fileSuffix: normalizedSuffix,
      contentType: params.contentType
    });

    await markVerificationPendingForUpload(params.userId, params.mediaCatId);

    return {
      mediaId,
      slotNo,
      bucket: signed.bucket,
      key: signed.key,
      uploadUrl: signed.uploadUrl
    };
  } catch (error) {
    await execute(`DELETE FROM ${metadata.tableName} WHERE userId = ? AND mediaId = ?`, [
      params.userId,
      mediaId
    ]);
    throw error;
  }
}

async function loadGeoCountryOptions(): Promise<GeoCountryOption[]> {
  const rows = await query<CountryRow>(
    `
      SELECT countryId, ctryCode, country
      FROM geo_countries
      ORDER BY country ASC
    `
  );

  return rows
    .map((row) => {
      const countryId = sanitizePositiveInteger(row.countryId);
      if (!countryId) {
        return null;
      }

      return {
        countryId,
        ctryCode: toText(row.ctryCode).toUpperCase(),
        country: toText(row.country)
      };
    })
    .filter((value): value is GeoCountryOption => value !== null);
}

export async function getGeoCountryOptions(): Promise<GeoCountryOption[]> {
  if (!geoCountryOptionsPromise) {
    geoCountryOptionsPromise = loadGeoCountryOptions().catch((error) => {
      geoCountryOptionsPromise = null;
      throw error;
    });
  }

  return geoCountryOptionsPromise;
}

async function checkProcedureExists(name: string): Promise<boolean> {
  const rows = await query<ExistsRow>(
    `
      SELECT COUNT(*) AS routineExists
      FROM information_schema.ROUTINES
      WHERE ROUTINE_SCHEMA = DATABASE()
        AND ROUTINE_TYPE = 'PROCEDURE'
        AND ROUTINE_NAME = ?
    `,
    [name]
  );

  return (sanitizePositiveInteger(rows[0]?.routineExists) ?? 0) > 0;
}

async function callDeleteProcedureIfPresent(
  userId: number,
  mediaId: number,
  mediaCatId: MediaCategoryId
): Promise<boolean> {
  if (!(await checkProcedureExists("sp_user_media_delete"))) {
    return false;
  }

  await query("CALL sp_user_media_delete(?, ?, ?)", [userId, mediaId, mediaCatId]);
  return true;
}

async function getMediaRowById(
  userId: number,
  mediaId: number,
  mediaCatId: MediaCategoryId
): Promise<{
  mediaId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  fileSuffix: string;
  verifiedBy: number | null;
}> {
  const metadata = resolveMediaTable(mediaCatId);
  const rows = await query<GenericRow>(
    `
      SELECT mediaId, mediaCatId, mediaTypeId, fileSuffix, verifiedBy
      FROM ${metadata.tableName}
      WHERE userId = ?
        AND mediaId = ?
        AND mediaCatId = ?
      LIMIT 1
    `,
    [userId, mediaId, mediaCatId]
  );

  if (!rows[0]) {
    throw new Error("Media row not found.");
  }

  const row = rows[0];
  return {
    mediaId,
    mediaCatId,
    mediaTypeId: ensureMediaTypeId(toNumber(row.mediaTypeId)),
    fileSuffix: normalizeFileSuffix(toText(row.fileSuffix)),
    verifiedBy: toNullableNumber(row.verifiedBy)
  };
}

async function deleteRowDirectly(
  userId: number,
  mediaId: number,
  mediaCatId: MediaCategoryId
): Promise<void> {
  const metadata = resolveMediaTable(mediaCatId);
  await execute(`DELETE FROM ${metadata.rejectionTableName} WHERE mediaId = ? AND userId = ?`, [
    mediaId,
    userId
  ]);
  await execute(
    `DELETE FROM ${metadata.tableName} WHERE mediaId = ? AND userId = ? AND mediaCatId = ?`,
    [mediaId, userId, mediaCatId]
  );
}

async function clearActiveProfileMediaReference(
  userId: number,
  mediaId: number,
  mediaCatId: MediaCategoryId
): Promise<void> {
  if (mediaCatId === mediaCategory.PROFILE_PHOTO) {
    await execute(
      `
        UPDATE user_details
        SET photoMediaId = NULL
        WHERE userId = ?
          AND photoMediaId = ?
      `,
      [userId, mediaId]
    );
    return;
  }

  if (mediaCatId === mediaCategory.TUTOR_VIDEO) {
    await execute(
      `
        UPDATE user_details
        SET videoMediaId = NULL
        WHERE userId = ?
          AND videoMediaId = ?
      `,
      [userId, mediaId]
    );
  }
}

async function refreshUserVerificationFlags(userId: number): Promise<void> {
  await ensureUserVerificationRow(userId);

  const rows = await query<DbRow & { mediaCatId: number | string; total: number | string }>(
    `
      SELECT mediaCatId, COUNT(*) AS total
      FROM (
        SELECT mediaCatId FROM user_media_profile WHERE userId = ?
        UNION ALL
        SELECT mediaCatId FROM user_media_auth WHERE userId = ?
        UNION ALL
        SELECT mediaCatId FROM user_media_exam WHERE userId = ?
      ) media
      GROUP BY mediaCatId
    `,
    [userId, userId, userId]
  );

  const byCategory = new Map<number, number>();
  for (const row of rows) {
    const mediaCatId = sanitizePositiveInteger(row.mediaCatId);
    const total = sanitizePositiveInteger(row.total) ?? 0;
    if (mediaCatId) {
      byCategory.set(mediaCatId, total);
    }
  }

  const profilePhoto = (byCategory.get(mediaCategory.PROFILE_PHOTO) ?? 0) > 0 ? 1 : 0;
  const profileVideo = (byCategory.get(mediaCategory.TUTOR_VIDEO) ?? 0) > 0 ? 1 : 0;
  const photoId = (byCategory.get(mediaCategory.PROOF_OF_ID) ?? 0) > 0 ? 1 : 0;
  const addressId = (byCategory.get(mediaCategory.PROOF_OF_ADDRESS) ?? 0) > 0 ? 1 : 0;
  const dbs = (byCategory.get(mediaCategory.DBS) ?? 0) > 0 ? 1 : 0;
  const photo = (byCategory.get(mediaCategory.AUTH_PHOTO) ?? 0) > 0 ? 1 : 0;
  const reference = (byCategory.get(mediaCategory.REFERENCES) ?? 0) > 0 ? 1 : 0;
  const qualCert = (byCategory.get(mediaCategory.EXAM_CERTIFICATE) ?? 0) > 0 ? 1 : 0;

  await execute(
    `
      UPDATE user_verifications
      SET
        profilePhoto = ?,
        profileVideo = ?,
        photoId = ?,
        addressId = ?,
        dbs = ?,
        photo = ?,
        reference = ?,
        qualCert = ?,
        outstanding = CASE
          WHEN ? OR ? OR ? OR ? OR ? OR ? OR ? OR ? OR photo_vs_photo_id OR groupName OR addSubject OR profileTitle OR about
          THEN true
          ELSE false
        END
      WHERE userId = ?
    `,
    [
      profilePhoto,
      profileVideo,
      photoId,
      addressId,
      dbs,
      photo,
      reference,
      qualCert,
      profilePhoto,
      profileVideo,
      photoId,
      addressId,
      dbs,
      photo,
      reference,
      qualCert,
      userId
    ]
  );
}

export async function deleteMediaById(params: {
  userId: number;
  mediaId: number;
  mediaCatId: MediaCategoryId;
  requireUnverified?: boolean;
}): Promise<void> {
  const media = await getMediaRowById(params.userId, params.mediaId, params.mediaCatId);
  if (params.requireUnverified && media.verifiedBy !== null) {
    throw new Error("Verified media cannot be deleted.");
  }

  const usedProcedure = await callDeleteProcedureIfPresent(params.userId, params.mediaId, params.mediaCatId)
    .catch(() => false);

  if (!usedProcedure) {
    await deleteRowDirectly(params.userId, params.mediaId, params.mediaCatId);
    await refreshUserVerificationFlags(params.userId);
  }

  await clearActiveProfileMediaReference(params.userId, params.mediaId, params.mediaCatId);

  await deleteMediaObject({
    mediaCatId: media.mediaCatId,
    userId: params.userId,
    mediaTypeId: media.mediaTypeId,
    mediaId: media.mediaId,
    fileSuffix: media.fileSuffix
  }).catch(() => undefined);
}

export async function setActiveProfileMedia(params: {
  userId: number;
  mediaId: number | null;
  mediaTypeId: MediaTypeId;
}): Promise<void> {
  if (
    params.mediaTypeId !== mediaType.PROFILE_PHOTO &&
    params.mediaTypeId !== mediaType.PROFILE_VIDEO
  ) {
    throw new Error("Only profile photo or profile video can be marked active.");
  }

  if (params.mediaId !== null) {
    const row = await getMediaRowById(
      params.userId,
      params.mediaId,
      params.mediaTypeId === mediaType.PROFILE_PHOTO
        ? mediaCategory.PROFILE_PHOTO
        : mediaCategory.TUTOR_VIDEO
    );

    if (row.mediaTypeId !== params.mediaTypeId) {
      throw new Error("Selected media does not match the active target type.");
    }
  }

  if (params.mediaTypeId === mediaType.PROFILE_PHOTO) {
    await execute(
      "UPDATE user_details SET photoMediaId = ? WHERE userId = ?",
      [params.mediaId, params.userId]
    );
    return;
  }

  await execute(
    "UPDATE user_details SET videoMediaId = ? WHERE userId = ?",
    [params.mediaId, params.userId]
  );
}

export async function getActiveProfileMediaIds(userId: number): Promise<{
  photoMediaId: number | null;
  videoMediaId: number | null;
}> {
  const rows = await query<DbRow & { photoMediaId: number | string | null; videoMediaId: number | string | null }>(
    "SELECT photoMediaId, videoMediaId FROM user_details WHERE userId = ? LIMIT 1",
    [userId]
  );

  return {
    photoMediaId: toNullableNumber(rows[0]?.photoMediaId),
    videoMediaId: toNullableNumber(rows[0]?.videoMediaId)
  };
}
