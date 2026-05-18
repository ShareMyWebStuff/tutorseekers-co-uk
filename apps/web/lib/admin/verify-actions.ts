"use server";

import { execute, query, type DbRow } from "@acme/db";
import { z } from "zod";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import { syncTutorAccountVerifiedFlag } from "@/lib/member/account-verification-status";
import {
  mediaCategory,
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import { syncReferenceVerificationState } from "@/lib/member/reference-data";
import {
  referenceHowLongOptions,
  referenceLessonRecommendationOptions,
  referenceOverallRecommendationOptions,
  referenceReliabilityOptions,
  referenceRelationshipOptions,
  referenceResponseTitleOptions,
  referenceSafeguardingConfidenceOptions,
  referenceTeachingObservationOptions,
  referenceTimekeepingOptions,
  referenceTrustworthinessOptions
} from "@/lib/member/reference-schema";
import { createMediaDownloadSignedUrl, resolveMediaBucketName } from "@/lib/member/media-storage";
import { getPresignedGetUrl } from "@/src/lib/uploads/presign";
import { getSessionMemberContext } from "@/lib/member/session-member";
import type {
  AdminActionResult,
  AdminVerifyAboutItem,
  AdminVerifyCertificateExam,
  AdminVerifyCertificateItem,
  AdminVerifyDbsGroup,
  AdminVerifyKnowledgeCentreCourseItem,
  AdminVerifyMediaItem,
  AdminVerifyPhotoVsIdItem,
  AdminVerifyReferenceItem,
  AdminVerifyProfileTitleItem,
  ValidateChangesCounts
} from "@/lib/admin/verify-models";

type CountRow = DbRow & {
  total?: unknown;
};

type VerifySummaryRow = DbRow & {
  verifyAccCnt?: unknown;
  verifyIdAndPhotoCnt?: unknown;
  verifyAccPhotoIdCnt?: unknown;
  verifyAccPhotoCnt?: unknown;
  verifyAccAddressCnt?: unknown;
  verifyAccReferenceCnt?: unknown;
  verifyDbsCnt?: unknown;
  verifyPhotoCnt?: unknown;
  verifyVideoCnt?: unknown;
  verifyGroupNameCnt?: unknown;
  verifyAddSubjectCnt?: unknown;
  verifyProfileTitleCnt?: unknown;
  verifyAboutCnt?: unknown;
  verifyCertificateCnt?: unknown;
  verifyKnowledgeImageCnt?: unknown;
  verifyKnowledgeCourseCnt?: unknown;
};

type MediaRow = DbRow & {
  mediaId?: unknown;
  userId?: unknown;
  mediaCatId?: unknown;
  mediaTypeId?: unknown;
  slotNo?: unknown;
  fileSuffix?: unknown;
  status?: unknown;
  verifiedBy?: unknown;
  comment?: unknown;
  rejectedBy?: unknown;
  issCtryId?: unknown;
  issCountry?: unknown;
  dbsNo?: unknown;
  issueExpiryDt?: unknown;
};

type DbsCertificateReviewRow = DbRow & {
  certificateId?: unknown;
  tutorId?: unknown;
  dbsNo?: unknown;
  issueDate?: unknown;
  expiryDate?: unknown;
  status?: unknown;
  submittedAt?: unknown;
  fileId?: unknown;
  storageKey?: unknown;
  originalFilename?: unknown;
  mimeType?: unknown;
  fileSize?: unknown;
  pageNumber?: unknown;
};

type AboutRow = DbRow & {
  userId?: unknown;
  aboutYouNew?: unknown;
  experienceNew?: unknown;
  methodsNew?: unknown;
};

type ProfileTitleRow = DbRow & {
  userId?: unknown;
  currentProfileTitle?: unknown;
  profileTitleNew?: unknown;
  profileTitleError?: unknown;
  source?: unknown;
};

type ReferenceReviewRow = DbRow & {
  referenceId?: unknown;
  userId?: unknown;
  refereeTitle?: unknown;
  refereeFirstName?: unknown;
  refereeLastName?: unknown;
  refereeEmail?: unknown;
  responseTitle?: unknown;
  responseFirstName?: unknown;
  responseLastName?: unknown;
  address1?: unknown;
  address2?: unknown;
  town?: unknown;
  county?: unknown;
  postcode?: unknown;
  phone?: unknown;
  relationship?: unknown;
  howLong?: unknown;
  trustworthy?: unknown;
  reliable?: unknown;
  timekeeping?: unknown;
  taughtBefore?: unknown;
  lessons?: unknown;
  favourable?: unknown;
  safeguarding?: unknown;
  comment?: unknown;
  submittedDate?: unknown;
};

type CertificateRow = DbRow & {
  certificateId?: unknown;
  userId?: unknown;
  mediaId?: unknown;
  mediaCatId?: unknown;
  mediaTypeId?: unknown;
  slotNo?: unknown;
  fileSuffix?: unknown;
  status?: unknown;
  mediaVerifiedBy?: unknown;
  certificateVerifiedBy?: unknown;
  institute?: unknown;
  level?: unknown;
  certificateYear?: unknown;
  comment?: unknown;
  rejectedBy?: unknown;
  subject?: unknown;
  grade?: unknown;
};

type KnowledgeCentreCourseRow = DbRow & {
  courseId?: unknown;
  createdByUserId?: unknown;
  title?: unknown;
  shortDescription?: unknown;
  subject?: unknown;
  visibilityScope?: unknown;
  publicationStatus?: unknown;
  submittedAt?: unknown;
  rejectionReason?: unknown;
  numberOfBlogsContained?: unknown;
  headerImageMediaId?: unknown;
  imageUserId?: unknown;
  imageFileSuffix?: unknown;
  imageStatus?: unknown;
};

type MediaCategoryRow = DbRow & {
  mediaCatId?: unknown;
};

type AccountVerificationStatusRow = DbRow & {
  idVerified?: unknown;
  photoVerified?: unknown;
  idPhotoVerified?: unknown;
};

type VerificationFlagColumn =
  | "profilePhoto"
  | "profileVideo"
  | "photoId"
  | "photo"
  | "addressId"
  | "dbs"
  | "reference"
  | "photo_vs_photo_id"
  | "qualCert"
  | "about"
  | "profileTitle";

type AccountVerificationStatusColumn =
  | "idVerified"
  | "photoVerified"
  | "idPhotoVerified"
  | "addrVerified"
  | "dbsVerified";

const singleMediaSchema = z.object({
  mediaId: z.number().int().positive(),
  userId: z.number().int().positive()
});

const singleMediaRejectSchema = singleMediaSchema.extend({
  reason: z.string().trim().min(1).max(1000)
});

const aboutAcceptSchema = z.object({
  userId: z.number().int().positive()
});

const aboutRejectSchema = z
  .object({
    userId: z.number().int().positive(),
    aboutYouError: z.string().trim().max(1000),
    experienceError: z.string().trim().max(1000),
    methodsError: z.string().trim().max(1000)
  })
  .refine(
    (value) =>
      value.aboutYouError.length > 0 ||
      value.experienceError.length > 0 ||
      value.methodsError.length > 0,
    {
      message: "At least one rejection reason is required.",
      path: ["aboutYouError"]
    }
  );

const dbsGroupAcceptSchema = z.object({
  certificateId: z.number().int().positive(),
  tutorId: z.number().int().positive()
});

const dbsGroupRejectSchema = dbsGroupAcceptSchema.extend({
  reason: z.string().trim().min(1).max(1000)
});

const photoVsIdAcceptSchema = z.object({
  userId: z.number().int().positive(),
  proofOfIdMediaId: z.number().int().positive(),
  authPhotoMediaId: z.number().int().positive()
});

const photoVsIdRejectSchema = photoVsIdAcceptSchema.extend({
  reason: z.string().trim().min(1).max(1000)
});

const certificateAcceptSchema = z.object({
  certificateId: z.number().int().positive(),
  mediaId: z.number().int().positive(),
  userId: z.number().int().positive()
});

const certificateRejectSchema = certificateAcceptSchema.extend({
  reason: z.string().trim().min(1).max(1000)
});

const profileTitleAcceptSchema = z.object({
  userId: z.number().int().positive()
});

const profileTitleRejectSchema = profileTitleAcceptSchema.extend({
  reason: z.string().trim().min(1).max(1000)
});

const referenceActionSchema = z.object({
  referenceId: z.number().int().positive(),
  userId: z.number().int().positive()
});

const referenceRejectSchema = referenceActionSchema.extend({
  reason: z.string().trim().min(1).max(1000)
});

const knowledgeCourseActionSchema = z.object({
  courseId: z.number().int().positive()
});

const knowledgeCourseRejectSchema = knowledgeCourseActionSchema.extend({
  reason: z.string().trim().min(1).max(1000)
});

const PENDING_PROFILE_TITLE_SOURCE_SQL = `
  SELECT
    n.userId,
    ud.profileTitle AS currentProfileTitle,
    n.profileTitleNew,
    e.profileTitleError,
    'new' AS source
  FROM user_profile_title_new n
  INNER JOIN user_details ud ON ud.userId = n.userId
  LEFT JOIN user_profile_title_error e ON e.userId = n.userId
  WHERE e.userId IS NULL

  UNION ALL

  SELECT
    udu.userId,
    ud.profileTitle AS currentProfileTitle,
    udu.profileTitle AS profileTitleNew,
    NULL AS profileTitleError,
    'legacy' AS source
  FROM user_details_unverified udu
  INNER JOIN user_details ud ON ud.userId = udu.userId
  LEFT JOIN user_profile_title_new n ON n.userId = udu.userId
  WHERE n.userId IS NULL
    AND COALESCE(ud.profileTitle, '') COLLATE utf8mb4_unicode_ci
      <> COALESCE(udu.profileTitle, '') COLLATE utf8mb4_unicode_ci
`;

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toCount(value: unknown): number {
  const parsed = toPositiveInteger(value);
  return parsed ?? 0;
}

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true" || normalized === "y" || normalized === "yes";
  }

  return false;
}

function toNullableText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toText(value: unknown): string {
  return toNullableText(value) ?? "";
}

function toNullableDate(value: unknown): string | null {
  if (!value) {
    return null;
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    if (trimmed.length >= 10) {
      return trimmed.slice(0, 10);
    }
  }

  return null;
}

function mapChoiceLabel(
  options: ReadonlyArray<{ value: number; label: string }>,
  value: unknown,
  fallback = "Not provided"
): string {
  const normalizedValue =
    typeof value === "number" ? value : Number.parseInt(toText(value), 10);
  if (!Number.isInteger(normalizedValue)) {
    return fallback;
  }

  return options.find((option) => option.value === normalizedValue)?.label ?? fallback;
}

function mapReferenceTitleLabel(value: unknown): string {
  const normalizedValue =
    typeof value === "number" ? value : Number.parseInt(toText(value), 10);
  if (!Number.isInteger(normalizedValue) || normalizedValue < 1) {
    return "";
  }

  return referenceResponseTitleOptions[normalizedValue - 1] ?? "";
}

async function requireAdminActionUserId(): Promise<number> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isAdmin) {
    throw new Error("Admin access is required.");
  }

  return sessionMember.userId;
}

async function buildPreviewUrl(item: {
  mediaCatId: MediaCategoryId;
  userId: number;
  mediaTypeId: MediaTypeId;
  mediaId: number;
  fileSuffix: string;
}): Promise<string | null> {
  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId: item.mediaCatId,
      userId: item.userId,
      mediaTypeId: item.mediaTypeId,
      mediaId: item.mediaId,
      fileSuffix: item.fileSuffix
    });
  } catch {
    return null;
  }
}

async function mapMediaRowToItem(row: MediaRow): Promise<AdminVerifyMediaItem | null> {
  const mediaId = toPositiveInteger(row.mediaId);
  const userId = toPositiveInteger(row.userId);
  const mediaCatId = toPositiveInteger(row.mediaCatId);
  const mediaTypeId = toPositiveInteger(row.mediaTypeId);
  const slotNo = toPositiveInteger(row.slotNo) ?? 0;
  const fileSuffix = toText(row.fileSuffix);
  const status = toText(row.status);

  if (!mediaId || !userId || !mediaCatId || !mediaTypeId || fileSuffix.length === 0) {
    return null;
  }

  return {
    mediaId,
    userId,
    mediaCatId,
    mediaTypeId,
    slotNo,
    fileSuffix,
    status,
    verifiedBy: toPositiveInteger(row.verifiedBy),
    comment: toNullableText(row.comment),
    rejectedBy: toPositiveInteger(row.rejectedBy),
    issCtryId: toPositiveInteger(row.issCtryId),
    issCountry: toNullableText(row.issCountry),
    dbsNo: toNullableText(row.dbsNo),
    issueExpiryDt: toNullableDate(row.issueExpiryDt),
    previewUrl: await buildPreviewUrl({
      mediaCatId: mediaCatId as MediaCategoryId,
      userId,
      mediaTypeId: mediaTypeId as MediaTypeId,
      mediaId,
      fileSuffix
    })
  };
}

async function mapRowsToMediaItems(rows: MediaRow[]): Promise<AdminVerifyMediaItem[]> {
  const mapped = await Promise.all(rows.map((row) => mapMediaRowToItem(row)));
  return mapped.filter((row): row is AdminVerifyMediaItem => row !== null);
}

async function recomputeOutstandingFlag(userId: number): Promise<void> {
  await execute(
    `
      UPDATE user_verifications
      SET outstanding = CASE
        WHEN profilePhoto OR profileVideo OR photo_vs_photo_id OR photo OR photoId OR addressId OR dbs OR reference OR groupName OR addSubject OR profileTitle OR about OR qualCert
        THEN true
        ELSE false
      END
      WHERE userId = ?
    `,
    [userId]
  );
}

async function setVerificationFlag(
  userId: number,
  flagColumn: VerificationFlagColumn,
  value: boolean
): Promise<void> {
  await execute(`UPDATE user_verifications SET ${flagColumn} = ? WHERE userId = ?`, [
    value ? 1 : 0,
    userId
  ]);
  await recomputeOutstandingFlag(userId);
}

async function setAccountVerificationStatus(
  userId: number,
  column: AccountVerificationStatusColumn,
  value: boolean
): Promise<void> {
  await execute(`UPDATE user_account_verification_status SET ${column} = ? WHERE userId = ?`, [
    value ? 1 : 0,
    userId
  ]);
  await syncTutorAccountVerifiedFlag(userId);
}

async function setPhotoIdentityVerificationStatus(values: {
  userId: number;
  idVerified: boolean;
  photoVerified: boolean;
  idPhotoVerified: boolean;
}): Promise<void> {
  await execute(
    `
      UPDATE user_account_verification_status
      SET
        idVerified = ?,
        photoVerified = ?,
        idPhotoVerified = ?
      WHERE userId = ?
    `,
    [
      values.idVerified ? 1 : 0,
      values.photoVerified ? 1 : 0,
      values.idPhotoVerified ? 1 : 0,
      values.userId
    ]
  );
  await syncTutorAccountVerifiedFlag(values.userId);
}

async function hasPendingProfileMedia(userId: number, mediaCatId: number): Promise<boolean> {
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM user_media_profile mp
      LEFT JOIN user_media_profile_rejection mpr ON mp.mediaId = mpr.mediaId
      WHERE mp.userId = ?
        AND mp.mediaCatId = ?
        AND mp.status = 'U'
        AND mpr.comment IS NULL
    `,
    [userId, mediaCatId]
  );

  return toCount(rows[0]?.total) > 0;
}

async function hasPendingAuthMedia(userId: number, mediaCatId: number): Promise<boolean> {
  if (mediaCatId === mediaCategory.DBS) {
    const rows = await query<CountRow>(
      `
        SELECT COUNT(*) AS total
        FROM tutor_dbs_certificates
        WHERE tutor_id = ?
          AND status = 'pending_review'
      `,
      [userId]
    );

    return toCount(rows[0]?.total) > 0;
  }

  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM user_media_auth ma
      LEFT JOIN user_media_auth_rejection mar ON ma.mediaId = mar.mediaId
      WHERE ma.userId = ?
        AND ma.mediaCatId = ?
        AND ma.status = 'U'
        AND mar.comment IS NULL
    `,
    [userId, mediaCatId]
  );

  return toCount(rows[0]?.total) > 0;
}

async function hasApprovedDbsCertificate(userId: number): Promise<boolean> {
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM tutor_dbs_certificates
      WHERE tutor_id = ?
        AND status = 'approved'
    `,
    [userId]
  );

  return toCount(rows[0]?.total) > 0;
}

async function hasPendingAbout(userId: number): Promise<boolean> {
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM user_about_new n
      LEFT JOIN user_about_error e ON n.userId = e.userId
      WHERE n.userId = ?
        AND e.userId IS NULL
    `,
    [userId]
  );

  return toCount(rows[0]?.total) > 0;
}

async function hasPendingProfileTitle(userId: number): Promise<boolean> {
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM (${PENDING_PROFILE_TITLE_SOURCE_SQL}) pending_profile_title
      WHERE pending_profile_title.userId = ?
    `,
    [userId]
  );

  return toCount(rows[0]?.total) > 0;
}

async function getPendingProfileTitleCount(): Promise<number> {
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM (${PENDING_PROFILE_TITLE_SOURCE_SQL}) pending_profile_title
    `
  );

  return toCount(rows[0]?.total);
}

async function getPendingProfileTitleRow(
  userId: number
): Promise<ProfileTitleRow | null> {
  const rows = await query<ProfileTitleRow>(
    `
      SELECT *
      FROM (${PENDING_PROFILE_TITLE_SOURCE_SQL}) pending_profile_title
      WHERE pending_profile_title.userId = ?
      LIMIT 1
    `,
    [userId]
  );

  return rows[0] ?? null;
}

async function hasPendingPhotoVsId(userId: number): Promise<boolean> {
  const rows = await query<AccountVerificationStatusRow>(
    `
      SELECT idVerified, photoVerified, idPhotoVerified
      FROM user_account_verification_status
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  const row = rows[0] ?? null;

  return (
    toBoolean(row?.idVerified) &&
    toBoolean(row?.photoVerified) &&
    !toBoolean(row?.idPhotoVerified)
  );
}

async function hasPendingCertificates(userId: number): Promise<boolean> {
  const rows = await query<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM user_media_exam me
      LEFT JOIN user_media_exam_rejection mer ON me.mediaId = mer.mediaId
      WHERE me.userId = ?
        AND me.mediaCatId = ?
        AND me.status = 'U'
        AND mer.comment IS NULL
    `,
    [userId, mediaCategory.EXAM_CERTIFICATE]
  );

  return toCount(rows[0]?.total) > 0;
}

async function refreshProfileMediaFlag(userId: number, mediaCatId: number): Promise<void> {
  if (mediaCatId === mediaCategory.PROFILE_PHOTO) {
    await setVerificationFlag(userId, "profilePhoto", await hasPendingProfileMedia(userId, mediaCatId));
    return;
  }

  if (mediaCatId === mediaCategory.TUTOR_VIDEO) {
    await setVerificationFlag(userId, "profileVideo", await hasPendingProfileMedia(userId, mediaCatId));
  }
}

async function refreshAuthMediaFlag(userId: number, mediaCatId: number): Promise<void> {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    await setVerificationFlag(userId, "photoId", await hasPendingAuthMedia(userId, mediaCatId));
    return;
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    await setVerificationFlag(userId, "addressId", await hasPendingAuthMedia(userId, mediaCatId));
    return;
  }

  if (mediaCatId === mediaCategory.DBS) {
    await setVerificationFlag(userId, "dbs", await hasPendingAuthMedia(userId, mediaCatId));
    return;
  }

  if (mediaCatId === mediaCategory.AUTH_PHOTO) {
    await setVerificationFlag(userId, "photo", await hasPendingAuthMedia(userId, mediaCatId));
    return;
  }

  if (mediaCatId === mediaCategory.REFERENCES) {
    await setVerificationFlag(userId, "reference", await hasPendingAuthMedia(userId, mediaCatId));
  }
}

function resolveAuthVerificationStatusColumn(
  mediaCatId: number
): AccountVerificationStatusColumn | null {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return "idVerified";
  }

  if (mediaCatId === mediaCategory.AUTH_PHOTO) {
    return "photoVerified";
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return "addrVerified";
  }

  if (mediaCatId === mediaCategory.DBS) {
    return "dbsVerified";
  }

  return null;
}

async function syncAuthVerificationStatus(
  userId: number,
  mediaCatId: number,
  isVerified: boolean
): Promise<void> {
  const accountColumn = resolveAuthVerificationStatusColumn(mediaCatId);
  if (!accountColumn) {
    return;
  }

  await setAccountVerificationStatus(userId, accountColumn, isVerified);

  if (mediaCatId === mediaCategory.PROOF_OF_ID || mediaCatId === mediaCategory.AUTH_PHOTO) {
    if (!isVerified) {
      await setAccountVerificationStatus(userId, "idPhotoVerified", false);
    }

    await setVerificationFlag(userId, "photo_vs_photo_id", await hasPendingPhotoVsId(userId));
  }
}

async function resolveAuthMediaCategory(mediaId: number, userId: number): Promise<number | null> {
  const rows = await query<MediaCategoryRow>(
    "SELECT mediaCatId FROM user_media_auth WHERE mediaId = ? AND userId = ? LIMIT 1",
    [mediaId, userId]
  );

  return toPositiveInteger(rows[0]?.mediaCatId);
}

async function withActionSafety(
  runner: (adminUserId: number) => Promise<void>
): Promise<AdminActionResult> {
  try {
    const adminUserId = await requireAdminActionUserId();
    await runner(adminUserId);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to process action."
    };
  }
}

export async function getValidateChangesCountsAction(): Promise<ValidateChangesCounts> {
  const [rows, pendingProfileTitleCount] = await Promise.all([
    query<VerifySummaryRow>(
      `
      SELECT
        SUM(CASE WHEN ul.verified = false AND ul.idVerified = true AND ul.photoVerified = true AND ul.idPhotoVerified = true AND ul.addrVerified = true AND ul.dbsVerified = true AND ul.refsVerified = true THEN 1 ELSE 0 END) AS verifyAccCnt,
        (
          SELECT COUNT(*)
          FROM user_account_verification_status ul3
          WHERE ul3.idVerified = true
            AND ul3.photoVerified = true
            AND ul3.idPhotoVerified = false
        ) AS verifyIdAndPhotoCnt,
        SUM(CASE WHEN uv.photoId = true THEN 1 ELSE 0 END) AS verifyAccPhotoIdCnt,
        (
          SELECT COUNT(DISTINCT ma.userId)
          FROM user_media_auth ma
          LEFT JOIN user_media_auth_rejection mar ON ma.mediaId = mar.mediaId
          INNER JOIN user_account_verification_status ul2 ON ul2.userId = ma.userId
          WHERE ma.mediaCatId = ?
            AND ma.status = 'U'
            AND mar.comment IS NULL
            AND ul2.verified = false
        ) AS verifyAccPhotoCnt,
        SUM(CASE WHEN uv.addressId = true THEN 1 ELSE 0 END) AS verifyAccAddressCnt,
        (
          SELECT COUNT(DISTINCT rr.userId)
          FROM user_reference_requested rr
          INNER JOIN user_reference_response rsp
            ON rsp.referenceId = rr.referenceId
           AND rsp.userId = rr.userId
          LEFT JOIN user_reference_reject rj
            ON rj.referenceId = rr.referenceId
           AND rj.userId = rr.userId
          WHERE rr.verifiedBy IS NULL
            AND rj.referenceId IS NULL
        ) AS verifyAccReferenceCnt,
        (
          SELECT COUNT(*)
          FROM tutor_dbs_certificates dbs_cert
          WHERE dbs_cert.status = 'pending_review'
        ) AS verifyDbsCnt,
        (
          SELECT COUNT(DISTINCT mp.userId)
          FROM user_media_profile mp
          LEFT JOIN user_media_profile_rejection mpr ON mp.mediaId = mpr.mediaId
          WHERE mp.mediaCatId = ?
            AND mp.status = 'U'
            AND mpr.comment IS NULL
        ) AS verifyPhotoCnt,
        (
          SELECT COUNT(DISTINCT mp2.userId)
          FROM user_media_profile mp2
          LEFT JOIN user_media_profile_rejection mpr2 ON mp2.mediaId = mpr2.mediaId
          WHERE mp2.mediaCatId = ?
            AND mp2.status = 'U'
            AND mpr2.comment IS NULL
        ) AS verifyVideoCnt,
        SUM(CASE WHEN uv.groupName = true THEN 1 ELSE 0 END) AS verifyGroupNameCnt,
        SUM(CASE WHEN uv.addSubject = true THEN 1 ELSE 0 END) AS verifyAddSubjectCnt,
        0 AS verifyProfileTitleCnt,
        SUM(CASE WHEN uv.about = true THEN 1 ELSE 0 END) AS verifyAboutCnt,
        (
          SELECT COUNT(DISTINCT ec3.certificateId)
          FROM user_media_exam me3
          LEFT JOIN user_media_exam_rejection mer3 ON me3.mediaId = mer3.mediaId
          INNER JOIN user_exam_certificate ec3 ON me3.mediaId = ec3.mediaId AND me3.userId = ec3.userId
          WHERE me3.mediaCatId = ?
            AND me3.status = 'U'
            AND mer3.comment IS NULL
        ) AS verifyCertificateCnt,
        (
          SELECT COUNT(*)
          FROM user_media_profile mp3
          LEFT JOIN user_media_profile_rejection mpr3 ON mp3.mediaId = mpr3.mediaId
          WHERE mp3.mediaCatId = ?
            AND mp3.status = 'U'
            AND mpr3.comment IS NULL
        ) AS verifyKnowledgeImageCnt,
        (
          SELECT COUNT(*)
          FROM knowledge_centre_course kc2
          WHERE kc2.publicationStatus = 'P'
        ) AS verifyKnowledgeCourseCnt
      FROM user_verifications uv
      INNER JOIN user_account_verification_status ul ON uv.userId = ul.userId
      WHERE uv.outstanding = true
    `,
      [
        mediaCategory.AUTH_PHOTO,
        mediaCategory.PROFILE_PHOTO,
        mediaCategory.TUTOR_VIDEO,
        mediaCategory.EXAM_CERTIFICATE,
        mediaCategory.BLOG_IMAGES
      ]
    ),
    getPendingProfileTitleCount()
  ]);

  const row = rows[0] ?? {};

  return {
    verifyAccCnt: toCount(row.verifyAccCnt),
    verifyIdAndPhotoCnt: toCount(row.verifyIdAndPhotoCnt),
    verifyAccPhotoIdCnt: toCount(row.verifyAccPhotoIdCnt),
    verifyAccPhotoCnt: toCount(row.verifyAccPhotoCnt),
    verifyAccAddressCnt: toCount(row.verifyAccAddressCnt),
    verifyAccReferenceCnt: toCount(row.verifyAccReferenceCnt),
    verifyDbsCnt: toCount(row.verifyDbsCnt),
    verifyPhotoCnt: toCount(row.verifyPhotoCnt),
    verifyVideoCnt: toCount(row.verifyVideoCnt),
    verifyGroupNameCnt: toCount(row.verifyGroupNameCnt),
    verifyAddSubjectCnt: toCount(row.verifyAddSubjectCnt),
    verifyProfileTitleCnt: pendingProfileTitleCount,
    verifyAboutCnt: toCount(row.verifyAboutCnt),
    verifyCertificateCnt: toCount(row.verifyCertificateCnt),
    verifyKnowledgeImageCnt: toCount(row.verifyKnowledgeImageCnt),
    verifyKnowledgeCourseCnt: toCount(row.verifyKnowledgeCourseCnt)
  };
}

export async function getVerifyProfilePhotoItemsAction(): Promise<AdminVerifyMediaItem[]> {
  const rows = await query<MediaRow>(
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
      WHERE mp.mediaCatId = ?
        AND mp.status = 'U'
        AND mpr.comment IS NULL
      ORDER BY mp.userId ASC, mp.slotNo ASC, mp.mediaId ASC
    `,
    [mediaCategory.PROFILE_PHOTO]
  );

  return mapRowsToMediaItems(rows);
}

export async function getVerifyTutorVideoItemsAction(): Promise<AdminVerifyMediaItem[]> {
  const rows = await query<MediaRow>(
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
      WHERE mp.mediaCatId = ?
        AND mp.status = 'U'
        AND mpr.comment IS NULL
      ORDER BY mp.userId ASC, mp.slotNo ASC, mp.mediaId ASC
    `,
    [mediaCategory.TUTOR_VIDEO]
  );

  return mapRowsToMediaItems(rows);
}

export async function getVerifyKnowledgeCentreImageItemsAction(): Promise<AdminVerifyMediaItem[]> {
  const rows = await query<MediaRow>(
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
      WHERE mp.mediaCatId = ?
        AND mp.status = 'U'
        AND mpr.comment IS NULL
      ORDER BY mp.mediaId ASC
    `,
    [mediaCategory.BLOG_IMAGES]
  );

  return mapRowsToMediaItems(rows);
}

async function getKnowledgeCentreCourseTagsMap(courseIds: number[]): Promise<Map<number, string[]>> {
  if (courseIds.length === 0) {
    return new Map();
  }

  const placeholders = courseIds.map(() => "?").join(", ");
  const rows = await query<DbRow & { courseId?: unknown; tagValue?: unknown }>(
    `
      SELECT courseId, tagValue
      FROM knowledge_centre_course_tag
      WHERE courseId IN (${placeholders})
      ORDER BY tagValue ASC
    `,
    [...courseIds]
  );

  const map = new Map<number, string[]>();
  for (const row of rows) {
    const courseId = toPositiveInteger(row.courseId);
    const tagValue = toNullableText(row.tagValue);
    if (!courseId || !tagValue) {
      continue;
    }

    const existing = map.get(courseId) ?? [];
    existing.push(tagValue);
    map.set(courseId, existing);
  }

  return map;
}

async function getKnowledgeCentreCourseLevelsMap(courseIds: number[]): Promise<Map<number, string[]>> {
  if (courseIds.length === 0) {
    return new Map();
  }

  const placeholders = courseIds.map(() => "?").join(", ");
  const rows = await query<DbRow & { courseId?: unknown; levelItem?: unknown }>(
    `
      SELECT cl.courseId, sli.levelItem
      FROM knowledge_centre_course_level cl
      INNER JOIN sub_level_item sli ON sli.subLevelId = cl.subLevelId
      WHERE cl.courseId IN (${placeholders})
      ORDER BY sli.orderAsc ASC, sli.levelItem ASC
    `,
    [...courseIds]
  );

  const map = new Map<number, string[]>();
  for (const row of rows) {
    const courseId = toPositiveInteger(row.courseId);
    const levelItem = toNullableText(row.levelItem);
    if (!courseId || !levelItem) {
      continue;
    }

    const existing = map.get(courseId) ?? [];
    existing.push(levelItem);
    map.set(courseId, existing);
  }

  return map;
}

export async function getVerifyKnowledgeCentreCourseItemsAction(): Promise<AdminVerifyKnowledgeCentreCourseItem[]> {
  const rows = await query<KnowledgeCentreCourseRow>(
    `
      SELECT
        kc.courseId,
        kc.createdByUserId,
        kc.title,
        kc.shortDescription,
        ss.subject,
        kc.visibilityScope,
        kc.publicationStatus,
        kc.submittedAt,
        kc.rejectionReason,
        kc.numberOfBlogsContained,
        kc.headerImageMediaId,
        img.userId AS imageUserId,
        img.fileSuffix AS imageFileSuffix
      FROM knowledge_centre_course kc
      INNER JOIN sub_subject ss ON ss.subjectId = kc.subjectId
      LEFT JOIN user_media_profile img ON img.mediaId = kc.headerImageMediaId
      WHERE kc.publicationStatus = 'P'
      ORDER BY kc.submittedAt ASC, kc.courseId ASC
    `
  );

  const courseIds = rows
    .map((row) => toPositiveInteger(row.courseId))
    .filter((value): value is number => Boolean(value));
  const [tagsByCourseId, levelsByCourseId] = await Promise.all([
    getKnowledgeCentreCourseTagsMap(courseIds),
    getKnowledgeCentreCourseLevelsMap(courseIds)
  ]);

  const items = await Promise.all(
    rows.map(async (row) => {
      const courseId = toPositiveInteger(row.courseId);
      const createdByUserId = toPositiveInteger(row.createdByUserId);
      const title = toNullableText(row.title);
      const shortDescription = toNullableText(row.shortDescription);
      const subjectLabel = toNullableText(row.subject);

      if (!courseId || !createdByUserId || !title || !shortDescription || !subjectLabel) {
        return null;
      }

      const headerImageMediaId = toPositiveInteger(row.headerImageMediaId);
      const headerImagePreviewUrl =
        headerImageMediaId && toPositiveInteger(row.imageUserId) && toNullableText(row.imageFileSuffix)
          ? await buildPreviewUrl({
              mediaCatId: mediaCategory.BLOG_IMAGES,
              userId: toPositiveInteger(row.imageUserId) ?? 0,
              mediaTypeId: mediaType.BLOG_IMAGE,
              mediaId: headerImageMediaId,
              fileSuffix: toText(row.imageFileSuffix)
            }).catch(() => null)
          : null;

      return {
        courseId,
        createdByUserId,
        title,
        shortDescription,
        subjectLabel,
        visibilityScope: toText(row.visibilityScope),
        publicationStatus: toText(row.publicationStatus),
        submittedDate: toNullableDate(row.submittedAt),
        rejectionReason: toNullableText(row.rejectionReason),
        numberOfBlogsContained: toPositiveInteger(row.numberOfBlogsContained) ?? 0,
        headerImagePreviewUrl,
        tags: tagsByCourseId.get(courseId) ?? [],
        levelLabels: levelsByCourseId.get(courseId) ?? []
      } satisfies AdminVerifyKnowledgeCentreCourseItem;
    })
  );

  return items.filter((item): item is AdminVerifyKnowledgeCentreCourseItem => item !== null);
}

async function getVerifyAuthMediaItemsByCategory(
  mediaCatId: number
): Promise<AdminVerifyMediaItem[]> {
  const rows = await query<MediaRow>(
    `
      SELECT
        ma.mediaId,
        ma.userId,
        ma.mediaCatId,
        ma.mediaTypeId,
        ma.slotNo,
        ma.fileSuffix,
        ma.issCtryId,
        gc.country AS issCountry,
        ma.dbsNo,
        ma.issueExpiryDt,
        ma.status,
        ma.verifiedBy,
        mar.comment,
        mar.rejectedBy
      FROM user_media_auth ma
      LEFT JOIN user_media_auth_rejection mar ON ma.mediaId = mar.mediaId
      LEFT JOIN geo_countries gc ON ma.issCtryId = gc.countryId
      WHERE ma.mediaCatId = ?
        AND ma.status = 'U'
        AND mar.comment IS NULL
      ORDER BY ma.userId ASC, ma.slotNo ASC, ma.mediaId ASC
    `,
    [mediaCatId]
  );

  return mapRowsToMediaItems(rows);
}

export async function getVerifyProofOfIdItemsAction(): Promise<AdminVerifyMediaItem[]> {
  return getVerifyAuthMediaItemsByCategory(mediaCategory.PROOF_OF_ID);
}

export async function getVerifyAuthPhotoItemsAction(): Promise<AdminVerifyMediaItem[]> {
  return getVerifyAuthMediaItemsByCategory(mediaCategory.AUTH_PHOTO);
}

export async function getVerifyProofOfAddressItemsAction(): Promise<AdminVerifyMediaItem[]> {
  return getVerifyAuthMediaItemsByCategory(mediaCategory.PROOF_OF_ADDRESS);
}

export async function getVerifyAboutItemsAction(): Promise<AdminVerifyAboutItem[]> {
  const rows = await query<AboutRow>(
    `
      SELECT
        n.userId,
        n.aboutYouNew,
        n.experienceNew,
        n.methodsNew
      FROM user_about_new n
      LEFT JOIN user_about_error e ON n.userId = e.userId
      WHERE e.userId IS NULL
      ORDER BY n.userId ASC
    `
  );

  return rows
    .map((row) => {
      const userId = toPositiveInteger(row.userId);
      if (!userId) {
        return null;
      }

      return {
        userId,
        aboutYouNew: toText(row.aboutYouNew),
        experienceNew: toText(row.experienceNew),
        methodsNew: toText(row.methodsNew)
      };
    })
    .filter((row): row is AdminVerifyAboutItem => row !== null);
}

export async function getVerifyDbsGroupsAction(): Promise<AdminVerifyDbsGroup[]> {
  const rows = await query<DbsCertificateReviewRow>(
    `
      SELECT
        cert.id AS certificateId,
        cert.tutor_id AS tutorId,
        cert.dbs_number AS dbsNo,
        cert.issue_date AS issueDate,
        DATE_ADD(cert.issue_date, INTERVAL 12 MONTH) AS expiryDate,
        cert.status,
        cert.created_at AS submittedAt,
        files.id AS fileId,
        files.storage_key AS storageKey,
        files.original_filename AS originalFilename,
        files.mime_type AS mimeType,
        files.file_size AS fileSize,
        files.page_number AS pageNumber
      FROM tutor_dbs_certificates cert
      INNER JOIN tutor_dbs_certificate_files files ON files.dbs_certificate_id = cert.id
      WHERE cert.status = 'pending_review'
      ORDER BY cert.issue_date DESC, cert.created_at ASC, cert.id ASC, files.page_number ASC, files.id ASC
    `,
    []
  );

  const groups = new Map<string, AdminVerifyDbsGroup>();

  for (const row of rows) {
    const certificateId = toPositiveInteger(row.certificateId);
    const tutorId = toPositiveInteger(row.tutorId);
    const fileId = toPositiveInteger(row.fileId);
    if (!certificateId || !tutorId || !fileId) {
      continue;
    }

    const storageKey = toNullableText(row.storageKey);
    let previewUrl: string | null = null;
    if (storageKey) {
      try {
        previewUrl = await getPresignedGetUrl(
          resolveMediaBucketName(mediaCategory.DBS),
          storageKey,
          900
        );
      } catch {
        previewUrl = null;
      }
    }

    const groupKey = String(certificateId);
    const existing = groups.get(groupKey);
    const fileItem = {
      fileId,
      originalFilename: toText(row.originalFilename),
      mimeType: toText(row.mimeType),
      fileSize: toCount(row.fileSize),
      pageNumber: toPositiveInteger(row.pageNumber),
      previewUrl
    };

    if (!existing) {
      groups.set(groupKey, {
        certificateId,
        tutorId,
        dbsNo: toText(row.dbsNo),
        userIds: [tutorId],
        issueDate: toNullableDate(row.issueDate),
        expiryDate: toNullableDate(row.expiryDate),
        status: toText(row.status),
        submittedAt: toNullableDate(row.submittedAt),
        items: [fileItem]
      });
      continue;
    }

    existing.items.push(fileItem);
  }

  return [...groups.values()];
}

export async function getVerifyPhotoVsIdItemsAction(): Promise<AdminVerifyPhotoVsIdItem[]> {
  const rows = await query<MediaRow>(
    `
      SELECT
        ma.mediaId,
        ma.userId,
        ma.mediaCatId,
        ma.mediaTypeId,
        ma.slotNo,
        ma.fileSuffix,
        ma.issCtryId,
        gc.country AS issCountry,
        ma.issueExpiryDt,
        ma.status,
        ma.verifiedBy,
        mar.comment,
        mar.rejectedBy
      FROM user_media_auth ma
      LEFT JOIN user_media_auth_rejection mar ON ma.mediaId = mar.mediaId
      LEFT JOIN geo_countries gc ON ma.issCtryId = gc.countryId
      INNER JOIN user_account_verification_status ul ON ul.userId = ma.userId
      WHERE ma.mediaCatId IN (?, ?)
        AND ma.status = 'V'
        AND mar.comment IS NULL
        AND ul.idVerified = true
        AND ul.photoVerified = true
        AND ul.idPhotoVerified = false
      ORDER BY ma.userId ASC, ma.mediaCatId ASC, ma.mediaId DESC
    `,
    [mediaCategory.PROOF_OF_ID, mediaCategory.AUTH_PHOTO]
  );

  const items = await mapRowsToMediaItems(rows);
  const grouped = new Map<number, { proofOfId?: AdminVerifyMediaItem; authPhoto?: AdminVerifyMediaItem }>();

  for (const item of items) {
    const existing = grouped.get(item.userId) ?? {};
    if (item.mediaCatId === mediaCategory.PROOF_OF_ID && !existing.proofOfId) {
      existing.proofOfId = item;
    }
    if (item.mediaCatId === mediaCategory.AUTH_PHOTO && !existing.authPhoto) {
      existing.authPhoto = item;
    }
    grouped.set(item.userId, existing);
  }

  const pairs: AdminVerifyPhotoVsIdItem[] = [];
  for (const [userId, value] of grouped.entries()) {
    if (!value.proofOfId || !value.authPhoto) {
      continue;
    }

    pairs.push({
      userId,
      proofOfId: value.proofOfId,
      authPhoto: value.authPhoto
    });
  }

  return pairs;
}

export async function getVerifyCertificateItemsAction(): Promise<AdminVerifyCertificateItem[]> {
  const rows = await query<CertificateRow>(
    `
      SELECT
        me.mediaId,
        me.userId,
        me.mediaCatId,
        me.mediaTypeId,
        me.slotNo,
        me.fileSuffix,
        me.status,
        me.verifiedBy AS mediaVerifiedBy,
        mer.comment,
        mer.rejectedBy,
        ec.certificateId,
        ec.institute,
        ec.level,
        ec.certificateYear,
        ec.verifiedBy AS certificateVerifiedBy,
        e.subject,
        e.grade
      FROM user_media_exam me
      LEFT JOIN user_media_exam_rejection mer ON me.mediaId = mer.mediaId
      INNER JOIN user_exam_certificate ec ON me.mediaId = ec.mediaId AND me.userId = ec.userId
      INNER JOIN user_exam e ON ec.certificateId = e.certificateId AND ec.userId = e.userId
      WHERE me.mediaCatId = ?
        AND me.status = 'U'
        AND mer.comment IS NULL
      ORDER BY ec.certificateId DESC, e.examId ASC
    `,
    [mediaCategory.EXAM_CERTIFICATE]
  );

  const byCertificate = new Map<number, AdminVerifyCertificateItem>();
  for (const row of rows) {
    const certificateId = toPositiveInteger(row.certificateId);
    const userId = toPositiveInteger(row.userId);
    const mediaId = toPositiveInteger(row.mediaId);
    const mediaCatId = toPositiveInteger(row.mediaCatId);
    const mediaTypeId = toPositiveInteger(row.mediaTypeId);
    const slotNo = toPositiveInteger(row.slotNo) ?? 0;
    const fileSuffix = toText(row.fileSuffix);

    if (!certificateId || !userId || !mediaId || !mediaCatId || !mediaTypeId || fileSuffix.length === 0) {
      continue;
    }

    let certificate = byCertificate.get(certificateId);
    if (!certificate) {
      certificate = {
        certificateId,
        userId,
        mediaId,
        mediaCatId,
        mediaTypeId,
        slotNo,
        fileSuffix,
        status: toText(row.status),
        mediaVerifiedBy: toPositiveInteger(row.mediaVerifiedBy),
        certificateVerifiedBy: toPositiveInteger(row.certificateVerifiedBy),
        institute: toText(row.institute),
        level: toText(row.level),
        certificateYear: toPositiveInteger(row.certificateYear) ?? 0,
        comment: toNullableText(row.comment),
        rejectedBy: toPositiveInteger(row.rejectedBy),
        previewUrl: await buildPreviewUrl({
          mediaCatId: mediaCatId as MediaCategoryId,
          userId,
          mediaTypeId: mediaTypeId as MediaTypeId,
          mediaId,
          fileSuffix
        }),
        exams: []
      };
      byCertificate.set(certificateId, certificate);
    }

    const subject = toText(row.subject);
    const grade = toText(row.grade);
    if (subject.length > 0 || grade.length > 0) {
      const exam: AdminVerifyCertificateExam = { subject, grade };
      certificate.exams.push(exam);
    }
  }

  return [...byCertificate.values()];
}

export async function getVerifyProfileTitleItemsAction(): Promise<AdminVerifyProfileTitleItem[]> {
  const rows = await query<ProfileTitleRow>(
    `
      SELECT *
      FROM (${PENDING_PROFILE_TITLE_SOURCE_SQL}) pending_profile_title
      ORDER BY pending_profile_title.userId ASC
    `
  );

  return rows
    .map((row) => {
      const userId = toPositiveInteger(row.userId);
      if (!userId) {
        return null;
      }

      return {
        userId,
        currentProfileTitle: toNullableText(row.currentProfileTitle),
        profileTitleNew: toText(row.profileTitleNew),
        profileTitleError: toNullableText(row.profileTitleError)
      };
    })
    .filter((row): row is AdminVerifyProfileTitleItem => row !== null);
}

export async function getVerifyReferenceItemsAction(): Promise<AdminVerifyReferenceItem[]> {
  const rows = await query<ReferenceReviewRow>(
    `
      SELECT
        rr.referenceId,
        rr.userId,
        rr.title AS refereeTitle,
        rr.firstname AS refereeFirstName,
        rr.lastname AS refereeLastName,
        rr.email AS refereeEmail,
        rsp.title AS responseTitle,
        rsp.firstName AS responseFirstName,
        rsp.lastName AS responseLastName,
        rsp.address1,
        rsp.address2,
        rsp.town,
        rsp.county,
        rsp.postcode,
        rsp.phone,
        rsp.relationship,
        rsp.howLong,
        rsp.trustworthy,
        rsp.reliable,
        rsp.timekeeping,
        rsp.taughtBefore,
        rsp.lessons,
        rsp.favourable,
        rsp.safeguarding,
        rsp.comment,
        rsp.createDate AS submittedDate
      FROM user_reference_requested rr
      INNER JOIN user_reference_response rsp
        ON rsp.referenceId = rr.referenceId
       AND rsp.userId = rr.userId
      LEFT JOIN user_reference_reject rj
        ON rj.referenceId = rr.referenceId
       AND rj.userId = rr.userId
      WHERE rr.verifiedBy IS NULL
        AND rj.referenceId IS NULL
      ORDER BY rr.userId ASC, rr.referenceId ASC
    `
  );

  return rows
    .map((row) => {
      const referenceId = toPositiveInteger(row.referenceId);
      const userId = toPositiveInteger(row.userId);

      if (!referenceId || !userId) {
        return null;
      }

      return {
        referenceId,
        userId,
        refereeTitle: toText(row.refereeTitle),
        refereeFirstName: toText(row.refereeFirstName),
        refereeLastName: toText(row.refereeLastName),
        refereeEmail: toText(row.refereeEmail),
        responseTitle: mapReferenceTitleLabel(row.responseTitle),
        responseFirstName: toText(row.responseFirstName),
        responseLastName: toText(row.responseLastName),
        address1: toText(row.address1),
        address2: toText(row.address2),
        town: toText(row.town),
        county: toText(row.county),
        postcode: toText(row.postcode),
        phone: toText(row.phone),
        relationshipLabel: mapChoiceLabel(referenceRelationshipOptions, row.relationship),
        howLongLabel: mapChoiceLabel(referenceHowLongOptions, row.howLong),
        trustworthyLabel: mapChoiceLabel(referenceTrustworthinessOptions, row.trustworthy),
        reliableLabel: mapChoiceLabel(referenceReliabilityOptions, row.reliable),
        timekeepingLabel: mapChoiceLabel(referenceTimekeepingOptions, row.timekeeping),
        taughtBeforeLabel: mapChoiceLabel(referenceTeachingObservationOptions, row.taughtBefore),
        lessonsLabel: mapChoiceLabel(referenceLessonRecommendationOptions, row.lessons),
        favourableLabel: mapChoiceLabel(referenceOverallRecommendationOptions, row.favourable),
        safeguardingLabel: mapChoiceLabel(referenceSafeguardingConfidenceOptions, row.safeguarding),
        comment: toText(row.comment),
        submittedDate: toNullableDate(row.submittedDate)
      };
    })
    .filter((row): row is AdminVerifyReferenceItem => row !== null);
}

export async function acceptVerifyProfilePhotoAction(input: unknown): Promise<AdminActionResult> {
  const parsed = singleMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid profile photo payload." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE user_media_profile
        SET status = 'V',
            verifiedBy = ?
        WHERE mediaId = ?
          AND userId = ?
      `,
      [adminUserId, parsed.data.mediaId, parsed.data.userId]
    );

    await execute("DELETE FROM user_media_profile_rejection WHERE mediaId = ?", [parsed.data.mediaId]);
    await refreshProfileMediaFlag(parsed.data.userId, mediaCategory.PROFILE_PHOTO);
  });
}

export async function rejectVerifyProfilePhotoAction(input: unknown): Promise<AdminActionResult> {
  const parsed = singleMediaRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        INSERT INTO user_media_profile_rejection (mediaId, userId, comment, rejectedBy)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          userId = VALUES(userId),
          comment = VALUES(comment),
          rejectedBy = VALUES(rejectedBy)
      `,
      [parsed.data.mediaId, parsed.data.userId, parsed.data.reason, adminUserId]
    );

    await execute(
      `
        UPDATE user_media_profile
        SET status = 'E',
            verifiedBy = NULL
        WHERE mediaId = ?
          AND userId = ?
      `,
      [parsed.data.mediaId, parsed.data.userId]
    );

    await refreshProfileMediaFlag(parsed.data.userId, mediaCategory.PROFILE_PHOTO);
  });
}

export async function acceptVerifyTutorVideoAction(input: unknown): Promise<AdminActionResult> {
  const parsed = singleMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid tutor video payload." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE user_media_profile
        SET status = 'V',
            verifiedBy = ?
        WHERE mediaId = ?
          AND userId = ?
      `,
      [adminUserId, parsed.data.mediaId, parsed.data.userId]
    );

    await execute("DELETE FROM user_media_profile_rejection WHERE mediaId = ?", [parsed.data.mediaId]);
    await refreshProfileMediaFlag(parsed.data.userId, mediaCategory.TUTOR_VIDEO);
  });
}

export async function rejectVerifyTutorVideoAction(input: unknown): Promise<AdminActionResult> {
  const parsed = singleMediaRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        INSERT INTO user_media_profile_rejection (mediaId, userId, comment, rejectedBy)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          userId = VALUES(userId),
          comment = VALUES(comment),
          rejectedBy = VALUES(rejectedBy)
      `,
      [parsed.data.mediaId, parsed.data.userId, parsed.data.reason, adminUserId]
    );

    await execute(
      `
        UPDATE user_media_profile
        SET status = 'E',
            verifiedBy = NULL
        WHERE mediaId = ?
          AND userId = ?
      `,
      [parsed.data.mediaId, parsed.data.userId]
    );

    await refreshProfileMediaFlag(parsed.data.userId, mediaCategory.TUTOR_VIDEO);
  });
}

export async function acceptVerifyKnowledgeCentreImageAction(
  input: unknown
): Promise<AdminActionResult> {
  const parsed = singleMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid Knowledge Centre image payload." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE user_media_profile
        SET status = 'V',
            verifiedBy = ?
        WHERE mediaId = ?
          AND userId = ?
          AND mediaCatId = ?
      `,
      [adminUserId, parsed.data.mediaId, parsed.data.userId, mediaCategory.BLOG_IMAGES]
    );

    await execute("DELETE FROM user_media_profile_rejection WHERE mediaId = ?", [parsed.data.mediaId]);
  });
}

export async function rejectVerifyKnowledgeCentreImageAction(
  input: unknown
): Promise<AdminActionResult> {
  const parsed = singleMediaRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        INSERT INTO user_media_profile_rejection (mediaId, userId, comment, rejectedBy)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          userId = VALUES(userId),
          comment = VALUES(comment),
          rejectedBy = VALUES(rejectedBy)
      `,
      [parsed.data.mediaId, parsed.data.userId, parsed.data.reason, adminUserId]
    );

    await execute(
      `
        UPDATE user_media_profile
        SET status = 'E',
            verifiedBy = NULL
        WHERE mediaId = ?
          AND userId = ?
          AND mediaCatId = ?
      `,
      [parsed.data.mediaId, parsed.data.userId, mediaCategory.BLOG_IMAGES]
    );
  });
}

export async function acceptVerifyKnowledgeCentreCourseAction(
  input: unknown
): Promise<AdminActionResult> {
  const parsed = knowledgeCourseActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid Knowledge Centre course payload." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE knowledge_centre_course
        SET publicationStatus = 'A',
            rejectionReason = NULL,
            verifiedByUserId = ?,
            verifiedAt = UTC_TIMESTAMP()
        WHERE courseId = ?
      `,
      [adminUserId, parsed.data.courseId]
    );
  });
}

export async function rejectVerifyKnowledgeCentreCourseAction(
  input: unknown
): Promise<AdminActionResult> {
  const parsed = knowledgeCourseRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE knowledge_centre_course
        SET publicationStatus = 'R',
            rejectionReason = ?,
            verifiedByUserId = ?,
            verifiedAt = UTC_TIMESTAMP()
        WHERE courseId = ?
      `,
      [parsed.data.reason, adminUserId, parsed.data.courseId]
    );
  });
}

async function acceptAuthMedia(
  input: unknown,
  payloadName: string
): Promise<AdminActionResult> {
  const parsed = singleMediaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: `Invalid ${payloadName} payload.` };
  }

  return withActionSafety(async (adminUserId) => {
    const mediaCatId = await resolveAuthMediaCategory(parsed.data.mediaId, parsed.data.userId);
    if (!mediaCatId) {
      throw new Error("Media row could not be found.");
    }

    await execute(
      `
        UPDATE user_media_auth
        SET status = 'V',
            verifiedBy = ?
        WHERE mediaId = ?
          AND userId = ?
      `,
      [adminUserId, parsed.data.mediaId, parsed.data.userId]
    );

    await execute("DELETE FROM user_media_auth_rejection WHERE mediaId = ?", [parsed.data.mediaId]);
    await refreshAuthMediaFlag(parsed.data.userId, mediaCatId);
    await syncAuthVerificationStatus(parsed.data.userId, mediaCatId, true);
  });
}

async function rejectAuthMedia(
  input: unknown,
  payloadName: string
): Promise<AdminActionResult> {
  const parsed = singleMediaRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: `A reject reason is required for ${payloadName}.` };
  }

  return withActionSafety(async (adminUserId) => {
    const mediaCatId = await resolveAuthMediaCategory(parsed.data.mediaId, parsed.data.userId);
    if (!mediaCatId) {
      throw new Error("Media row could not be found.");
    }

    await execute(
      `
        INSERT INTO user_media_auth_rejection (mediaId, userId, comment, rejectedBy)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          userId = VALUES(userId),
          comment = VALUES(comment),
          rejectedBy = VALUES(rejectedBy)
      `,
      [parsed.data.mediaId, parsed.data.userId, parsed.data.reason, adminUserId]
    );

    await execute(
      `
        UPDATE user_media_auth
        SET status = 'E',
            verifiedBy = NULL
        WHERE mediaId = ?
          AND userId = ?
      `,
      [parsed.data.mediaId, parsed.data.userId]
    );

    await refreshAuthMediaFlag(parsed.data.userId, mediaCatId);
    await syncAuthVerificationStatus(parsed.data.userId, mediaCatId, false);
  });
}

export async function acceptVerifyProofOfIdAction(input: unknown): Promise<AdminActionResult> {
  return acceptAuthMedia(input, "proof of ID");
}

export async function rejectVerifyProofOfIdAction(input: unknown): Promise<AdminActionResult> {
  return rejectAuthMedia(input, "proof of ID");
}

export async function acceptVerifyAuthPhotoAction(input: unknown): Promise<AdminActionResult> {
  return acceptAuthMedia(input, "auth photo");
}

export async function rejectVerifyAuthPhotoAction(input: unknown): Promise<AdminActionResult> {
  return rejectAuthMedia(input, "auth photo");
}

export async function acceptVerifyProofOfAddressAction(input: unknown): Promise<AdminActionResult> {
  return acceptAuthMedia(input, "proof of address");
}

export async function rejectVerifyProofOfAddressAction(input: unknown): Promise<AdminActionResult> {
  return rejectAuthMedia(input, "proof of address");
}

export async function acceptVerifyAboutAction(input: unknown): Promise<AdminActionResult> {
  const parsed = aboutAcceptSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid about payload." };
  }

  return withActionSafety(async (adminUserId) => {
    const rows = await query<AboutRow>(
      "SELECT aboutYouNew, experienceNew, methodsNew FROM user_about_new WHERE userId = ? LIMIT 1",
      [parsed.data.userId]
    );

    const row = rows[0];
    if (!row) {
      throw new Error("Pending about content was not found.");
    }

    await execute(
      `
        INSERT INTO user_about (userId, aboutYou, experience, methods, verifiedBy)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          aboutYou = VALUES(aboutYou),
          experience = VALUES(experience),
          methods = VALUES(methods),
          verifiedBy = VALUES(verifiedBy)
      `,
      [
        parsed.data.userId,
        toText(row.aboutYouNew),
        toText(row.experienceNew),
        toText(row.methodsNew),
        adminUserId
      ]
    );

    await execute("DELETE FROM user_about_new WHERE userId = ?", [parsed.data.userId]);
    await execute("DELETE FROM user_about_error WHERE userId = ?", [parsed.data.userId]);
    await setVerificationFlag(parsed.data.userId, "about", await hasPendingAbout(parsed.data.userId));
  });
}

export async function rejectVerifyAboutAction(input: unknown): Promise<AdminActionResult> {
  const parsed = aboutRejectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "At least one rejection reason is required."
    };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        INSERT INTO user_about_error (userId, aboutYouError, experienceError, methodsError, verifiedBy)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          aboutYouError = VALUES(aboutYouError),
          experienceError = VALUES(experienceError),
          methodsError = VALUES(methodsError),
          verifiedBy = VALUES(verifiedBy)
      `,
      [
        parsed.data.userId,
        parsed.data.aboutYouError.length > 0 ? parsed.data.aboutYouError : null,
        parsed.data.experienceError.length > 0 ? parsed.data.experienceError : null,
        parsed.data.methodsError.length > 0 ? parsed.data.methodsError : null,
        adminUserId
      ]
    );

    await setVerificationFlag(parsed.data.userId, "about", await hasPendingAbout(parsed.data.userId));
  });
}

export async function acceptVerifyDbsGroupAction(input: unknown): Promise<AdminActionResult> {
  const parsed = dbsGroupAcceptSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid DBS payload." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE tutor_dbs_certificates
        SET status = 'approved',
            reviewed_at = NOW(),
            reviewed_by = ?,
            rejection_reason = NULL
        WHERE id = ?
          AND tutor_id = ?
      `,
      [adminUserId, parsed.data.certificateId, parsed.data.tutorId]
    );

    await refreshAuthMediaFlag(parsed.data.tutorId, mediaCategory.DBS);
    await syncAuthVerificationStatus(parsed.data.tutorId, mediaCategory.DBS, true);
  });
}

export async function rejectVerifyDbsGroupAction(input: unknown): Promise<AdminActionResult> {
  const parsed = dbsGroupRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE tutor_dbs_certificates
        SET status = 'rejected',
            reviewed_at = NOW(),
            reviewed_by = ?,
            rejection_reason = ?
        WHERE id = ?
          AND tutor_id = ?
      `,
      [adminUserId, parsed.data.reason, parsed.data.certificateId, parsed.data.tutorId]
    );

    await refreshAuthMediaFlag(parsed.data.tutorId, mediaCategory.DBS);
    await syncAuthVerificationStatus(
      parsed.data.tutorId,
      mediaCategory.DBS,
      await hasApprovedDbsCertificate(parsed.data.tutorId)
    );
  });
}

export async function acceptVerifyPhotoVsIdAction(input: unknown): Promise<AdminActionResult> {
  const parsed = photoVsIdAcceptSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid photo vs ID payload." };
  }

  return withActionSafety(async (adminUserId) => {
    const mediaIds = [parsed.data.proofOfIdMediaId, parsed.data.authPhotoMediaId];

    for (const mediaId of mediaIds) {
      await execute(
        `
          UPDATE user_media_auth
          SET status = 'V',
              verifiedBy = ?
          WHERE mediaId = ?
            AND userId = ?
            AND mediaCatId IN (?, ?)
        `,
        [adminUserId, mediaId, parsed.data.userId, mediaCategory.PROOF_OF_ID, mediaCategory.AUTH_PHOTO]
      );

      await execute("DELETE FROM user_media_auth_rejection WHERE mediaId = ?", [mediaId]);
    }

    await refreshAuthMediaFlag(parsed.data.userId, mediaCategory.PROOF_OF_ID);
    await refreshAuthMediaFlag(parsed.data.userId, mediaCategory.AUTH_PHOTO);
    await setPhotoIdentityVerificationStatus({
      userId: parsed.data.userId,
      idVerified: true,
      photoVerified: true,
      idPhotoVerified: true
    });
    await setVerificationFlag(parsed.data.userId, "photo_vs_photo_id", await hasPendingPhotoVsId(parsed.data.userId));
  });
}

export async function rejectVerifyPhotoVsIdAction(input: unknown): Promise<AdminActionResult> {
  const parsed = photoVsIdRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    const mediaIds = [parsed.data.proofOfIdMediaId, parsed.data.authPhotoMediaId];

    for (const mediaId of mediaIds) {
      await execute(
        `
          INSERT INTO user_media_auth_rejection (mediaId, userId, comment, rejectedBy)
          VALUES (?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            userId = VALUES(userId),
            comment = VALUES(comment),
            rejectedBy = VALUES(rejectedBy)
        `,
        [mediaId, parsed.data.userId, parsed.data.reason, adminUserId]
      );

      await execute(
        `
          UPDATE user_media_auth
          SET status = 'E',
              verifiedBy = NULL
          WHERE mediaId = ?
            AND userId = ?
            AND mediaCatId IN (?, ?)
        `,
        [mediaId, parsed.data.userId, mediaCategory.PROOF_OF_ID, mediaCategory.AUTH_PHOTO]
      );
    }

    await refreshAuthMediaFlag(parsed.data.userId, mediaCategory.PROOF_OF_ID);
    await refreshAuthMediaFlag(parsed.data.userId, mediaCategory.AUTH_PHOTO);
    await setPhotoIdentityVerificationStatus({
      userId: parsed.data.userId,
      idVerified: false,
      photoVerified: false,
      idPhotoVerified: false
    });
    await setVerificationFlag(parsed.data.userId, "photo_vs_photo_id", await hasPendingPhotoVsId(parsed.data.userId));
  });
}

export async function acceptVerifyCertificateAction(input: unknown): Promise<AdminActionResult> {
  const parsed = certificateAcceptSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid certificate payload." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE user_media_exam
        SET status = 'V',
            verifiedBy = ?
        WHERE mediaId = ?
          AND userId = ?
          AND mediaCatId = ?
      `,
      [adminUserId, parsed.data.mediaId, parsed.data.userId, mediaCategory.EXAM_CERTIFICATE]
    );

    await execute(
      `
        UPDATE user_exam_certificate
        SET valid = true,
            verifiedBy = ?
        WHERE certificateId = ?
          AND userId = ?
      `,
      [adminUserId, parsed.data.certificateId, parsed.data.userId]
    );

    await execute("DELETE FROM user_media_exam_rejection WHERE mediaId = ?", [parsed.data.mediaId]);
    await execute("DELETE FROM user_exam_certificate_error WHERE certificateId = ?", [
      parsed.data.certificateId
    ]);

    await setVerificationFlag(parsed.data.userId, "qualCert", await hasPendingCertificates(parsed.data.userId));
  });
}

export async function rejectVerifyCertificateAction(input: unknown): Promise<AdminActionResult> {
  const parsed = certificateRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        INSERT INTO user_media_exam_rejection (mediaId, userId, comment, rejectedBy)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          userId = VALUES(userId),
          comment = VALUES(comment),
          rejectedBy = VALUES(rejectedBy)
      `,
      [parsed.data.mediaId, parsed.data.userId, parsed.data.reason, adminUserId]
    );

    await execute(
      `
        UPDATE user_media_exam
        SET status = 'E',
            verifiedBy = NULL
        WHERE mediaId = ?
          AND userId = ?
          AND mediaCatId = ?
      `,
      [parsed.data.mediaId, parsed.data.userId, mediaCategory.EXAM_CERTIFICATE]
    );

    await execute(
      `
        INSERT INTO user_exam_certificate_error (certificateId, userId, comment, verifiedBy)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          userId = VALUES(userId),
          comment = VALUES(comment),
          verifiedBy = VALUES(verifiedBy)
      `,
      [parsed.data.certificateId, parsed.data.userId, parsed.data.reason, adminUserId]
    );

    await setVerificationFlag(parsed.data.userId, "qualCert", await hasPendingCertificates(parsed.data.userId));
  });
}

export async function acceptVerifyReferenceAction(input: unknown): Promise<AdminActionResult> {
  const parsed = referenceActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid reference payload." };
  }

  return withActionSafety(async (adminUserId) => {
    await execute(
      `
        UPDATE user_reference_requested
        SET status = 'V',
            verifiedBy = ?
        WHERE referenceId = ?
          AND userId = ?
      `,
      [adminUserId, parsed.data.referenceId, parsed.data.userId]
    );

    await execute("DELETE FROM user_reference_reject WHERE userId = ? AND referenceId = ?", [
      parsed.data.userId,
      parsed.data.referenceId
    ]);

    await syncReferenceVerificationState(parsed.data.userId);
  });
}

export async function rejectVerifyReferenceAction(input: unknown): Promise<AdminActionResult> {
  const parsed = referenceRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async () => {
    await execute(
      `
        INSERT INTO user_reference_reject (referenceId, userId, rejectReason)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
          userId = VALUES(userId),
          rejectReason = VALUES(rejectReason),
          createDate = CURRENT_TIMESTAMP
      `,
      [parsed.data.referenceId, parsed.data.userId, parsed.data.reason]
    );

    await execute(
      `
        UPDATE user_reference_requested
        SET status = 'N',
            verifiedBy = NULL
        WHERE referenceId = ?
          AND userId = ?
      `,
      [parsed.data.referenceId, parsed.data.userId]
    );

    await execute(
      "DELETE FROM user_reference_response WHERE referenceId = ? AND userId = ?",
      [parsed.data.referenceId, parsed.data.userId]
    );

    await syncReferenceVerificationState(parsed.data.userId);
  });
}

export async function acceptVerifyProfileTitleAction(input: unknown): Promise<AdminActionResult> {
  const parsed = profileTitleAcceptSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Invalid profile title payload." };
  }

  return withActionSafety(async () => {
    const pendingProfileTitle = await getPendingProfileTitleRow(parsed.data.userId);
    if (!pendingProfileTitle) {
      throw new Error("Pending profile title was not found.");
    }

    await execute(
      `
        UPDATE user_details
        SET profileTitle = ?
        WHERE userId = ?
      `,
      [toNullableText(pendingProfileTitle.profileTitleNew), parsed.data.userId]
    );

    await execute("DELETE FROM user_profile_title_new WHERE userId = ?", [parsed.data.userId]);
    await execute("DELETE FROM user_profile_title_error WHERE userId = ?", [parsed.data.userId]);
    await execute("DELETE FROM user_details_unverified WHERE userId = ?", [parsed.data.userId]);
    await setVerificationFlag(
      parsed.data.userId,
      "profileTitle",
      await hasPendingProfileTitle(parsed.data.userId)
    );
  });
}

export async function rejectVerifyProfileTitleAction(input: unknown): Promise<AdminActionResult> {
  const parsed = profileTitleRejectSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "A reject reason is required." };
  }

  return withActionSafety(async (adminUserId) => {
    const pendingProfileTitle = await getPendingProfileTitleRow(parsed.data.userId);
    if (!pendingProfileTitle) {
      throw new Error("Pending profile title was not found.");
    }

    await execute(
      `
        INSERT INTO user_profile_title_new (userId, profileTitleNew)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE
          profileTitleNew = VALUES(profileTitleNew)
      `,
      [parsed.data.userId, toNullableText(pendingProfileTitle.profileTitleNew)]
    );
    await execute("DELETE FROM user_details_unverified WHERE userId = ?", [parsed.data.userId]);

    await execute(
      `
        INSERT INTO user_profile_title_error (userId, profileTitleError, verifiedBy)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
          profileTitleError = VALUES(profileTitleError),
          verifiedBy = VALUES(verifiedBy)
      `,
      [parsed.data.userId, parsed.data.reason, adminUserId]
    );

    await setVerificationFlag(
      parsed.data.userId,
      "profileTitle",
      await hasPendingProfileTitle(parsed.data.userId)
    );
  });
}
