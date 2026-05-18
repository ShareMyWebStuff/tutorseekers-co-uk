import "server-only";

import { execute, query, type DbRow } from "@acme/db";

import { syncTutorAccountVerifiedFlag } from "@/lib/member/account-verification-status";
import type {
  MemberReferenceRequest,
  PublicReferenceRequestContext,
  ReferenceProgress,
  ReferenceRequestState
} from "@/lib/member/reference-models";
import { MIN_REFERENCE_RESPONSES } from "@/lib/member/reference-schema";

type ReferenceRequestRow = DbRow & {
  referenceId: number | string;
  userId: number | string;
  title: string;
  firstname: string;
  lastname: string;
  email: string;
  relationship: string | null;
  status: string | null;
  lastSent: Date | string | null;
  sentCount: number | string | null;
  verifiedBy: number | string | null;
  rejectReason: string | null;
  responseReferenceId: number | string | null;
};

type ReferencePublicRow = DbRow & {
  referenceId: number | string;
  userId: number | string;
  title: string;
  firstname: string;
  lastname: string;
  email: string;
  preferredName: string | null;
  responseReferenceId: number | string | null;
};

export type {
  MemberReferenceRequest,
  PublicReferenceRequestContext,
  ReferenceProgress,
  ReferenceRequestState
} from "@/lib/member/reference-models";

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

function toNullableTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toTrimmedString(value: unknown): string {
  return toNullableTrimmedString(value) ?? "";
}

function toDisplayDateTime(value: unknown): string | null {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatter.format(value);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parsed = new Date(trimmed.replace(" ", "T"));
    if (!Number.isNaN(parsed.getTime())) {
      return formatter.format(parsed);
    }

    return trimmed;
  }

  return null;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parsed = new Date(trimmed.replace(" ", "T"));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

function toIsoDateTime(value: unknown): string | null {
  return toDate(value)?.toISOString() ?? null;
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
      ) VALUES (?, false, false, false, false, false, false, false, false, false, false, false, false, false, false)
      ON DUPLICATE KEY UPDATE userId = VALUES(userId)
    `,
    [userId]
  );
}

async function ensureAccountVerificationRow(userId: number): Promise<void> {
  await execute(
    `
      INSERT INTO user_account_verification_status (
        userId,
        validatedMobile,
        verified,
        idVerified,
        photoVerified,
        idPhotoVerified,
        addrVerified,
        dbsVerified,
        refsVerified
      ) VALUES (?, false, false, false, false, false, false, false, false)
      ON DUPLICATE KEY UPDATE userId = VALUES(userId)
    `,
    [userId]
  );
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

function toReferenceState(row: ReferenceRequestRow): ReferenceRequestState {
  if (toPositiveInteger(row.responseReferenceId)) {
    return "completed";
  }

  if (toNullableTrimmedString(row.rejectReason)) {
    return "rejected";
  }

  const sentCount = toPositiveInteger(row.sentCount) ?? 0;
  if (sentCount > 0 || row.lastSent) {
    return "sent";
  }

  return "draft";
}

function mapReferenceRequestRow(row: ReferenceRequestRow): MemberReferenceRequest | null {
  const referenceId = toPositiveInteger(row.referenceId);
  const userId = toPositiveInteger(row.userId);
  const firstName = toTrimmedString(row.firstname);
  const lastName = toTrimmedString(row.lastname);
  const email = toTrimmedString(row.email).toLowerCase();

  if (!referenceId || !userId || firstName.length === 0 || lastName.length === 0 || email.length === 0) {
    return null;
  }

  const state = toReferenceState(row);

  return {
    referenceId,
    userId,
    title: toTrimmedString(row.title),
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`.trim(),
    email,
    relationship: toTrimmedString(row.relationship),
    status: toNullableTrimmedString(row.status),
    state,
    lastSent: toDisplayDateTime(row.lastSent),
    lastSentAt: toIsoDateTime(row.lastSent),
    sentCount: toPositiveInteger(row.sentCount) ?? 0,
    verifiedBy: toPositiveInteger(row.verifiedBy),
    rejectReason: toNullableTrimmedString(row.rejectReason),
    hasResponse: state === "completed",
    isVerified: toPositiveInteger(row.verifiedBy) !== null
  };
}

export async function getReferenceRequestsForUser(userId: number): Promise<MemberReferenceRequest[]> {
  const rows = await query<ReferenceRequestRow>(
    `
      SELECT
        rr.referenceId,
        rr.userId,
        rr.title,
        rr.firstname,
        rr.lastname,
        rr.email,
        rr.relationship,
        rr.status,
        rr.lastSent,
        rr.sentCount,
        rr.verifiedBy,
        rj.rejectReason,
        rsp.referenceId AS responseReferenceId
      FROM user_reference_requested rr
      LEFT JOIN user_reference_reject rj
        ON rj.referenceId = rr.referenceId
       AND rj.userId = rr.userId
      LEFT JOIN user_reference_response rsp
        ON rsp.referenceId = rr.referenceId
       AND rsp.userId = rr.userId
      WHERE rr.userId = ?
      ORDER BY rr.referenceId ASC
    `,
    [userId]
  );

  return rows
    .map(mapReferenceRequestRow)
    .filter((row): row is MemberReferenceRequest => row !== null);
}

export async function getReferenceProgress(userId: number): Promise<ReferenceProgress> {
  const requests = await getReferenceRequestsForUser(userId);

  const completedCount = requests.filter((request) => request.state === "completed").length;
  const verifiedCount = requests.filter((request) => request.hasResponse && request.isVerified).length;
  const pendingReviewCount = requests.filter(
    (request) => request.hasResponse && !request.isVerified
  ).length;
  const sentCount = requests.filter((request) => request.state === "sent").length;
  const draftCount = requests.filter((request) => request.state === "draft").length;
  const rejectedCount = requests.filter((request) => request.state === "rejected").length;

  return {
    requests,
    completedCount,
    verifiedCount,
    pendingReviewCount,
    sentCount,
    draftCount,
    rejectedCount,
    requiredCount: MIN_REFERENCE_RESPONSES,
    hasEnoughSubmittedResponses: completedCount >= MIN_REFERENCE_RESPONSES,
    hasEnoughResponses: verifiedCount >= MIN_REFERENCE_RESPONSES
  };
}

export async function syncReferenceVerificationState(userId: number): Promise<void> {
  await ensureUserVerificationRow(userId);
  await ensureAccountVerificationRow(userId);

  const progress = await getReferenceProgress(userId);
  const referencePending = progress.pendingReviewCount > 0;

  await execute("UPDATE user_verifications SET reference = ? WHERE userId = ?", [
    referencePending ? 1 : 0,
    userId
  ]);
  await recomputeOutstandingFlag(userId);

  await execute("UPDATE user_account_verification_status SET refsVerified = ? WHERE userId = ?", [
    progress.hasEnoughResponses ? 1 : 0,
    userId
  ]);
  await syncTutorAccountVerifiedFlag(userId);
}

export async function getReferenceRequestForUser(
  userId: number,
  referenceId: number
): Promise<MemberReferenceRequest | null> {
  const rows = await query<ReferenceRequestRow>(
    `
      SELECT
        rr.referenceId,
        rr.userId,
        rr.title,
        rr.firstname,
        rr.lastname,
        rr.email,
        rr.relationship,
        rr.status,
        rr.lastSent,
        rr.sentCount,
        rr.verifiedBy,
        rj.rejectReason,
        rsp.referenceId AS responseReferenceId
      FROM user_reference_requested rr
      LEFT JOIN user_reference_reject rj
        ON rj.referenceId = rr.referenceId
       AND rj.userId = rr.userId
      LEFT JOIN user_reference_response rsp
        ON rsp.referenceId = rr.referenceId
       AND rsp.userId = rr.userId
      WHERE rr.userId = ?
        AND rr.referenceId = ?
      LIMIT 1
    `,
    [userId, referenceId]
  );

  return rows.length > 0 ? mapReferenceRequestRow(rows[0]) : null;
}

export async function getPublicReferenceRequestContext(
  referenceId: number
): Promise<PublicReferenceRequestContext | null> {
  const rows = await query<ReferencePublicRow>(
    `
      SELECT
        rr.referenceId,
        rr.userId,
        rr.title,
        rr.firstname,
        rr.lastname,
        rr.email,
        ud.preferredName,
        rsp.referenceId AS responseReferenceId
      FROM user_reference_requested rr
      LEFT JOIN user_details ud ON ud.userId = rr.userId
      LEFT JOIN user_reference_response rsp
        ON rsp.referenceId = rr.referenceId
       AND rsp.userId = rr.userId
      WHERE rr.referenceId = ?
      LIMIT 1
    `,
    [referenceId]
  );

  const row = rows[0];
  const normalizedReferenceId = toPositiveInteger(row?.referenceId);
  const normalizedUserId = toPositiveInteger(row?.userId);
  const firstName = toTrimmedString(row?.firstname);
  const lastName = toTrimmedString(row?.lastname);
  const email = toTrimmedString(row?.email).toLowerCase();

  if (
    !normalizedReferenceId ||
    !normalizedUserId ||
    firstName.length === 0 ||
    lastName.length === 0 ||
    email.length === 0
  ) {
    return null;
  }

  const tutorDisplayName = toNullableTrimmedString(row.preferredName) ?? "the tutor";

  return {
    referenceId: normalizedReferenceId,
    userId: normalizedUserId,
    title: toTrimmedString(row.title),
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`.trim(),
    email,
    tutorDisplayName,
    hasResponse: toPositiveInteger(row.responseReferenceId) !== null
  };
}
