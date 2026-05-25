"use server";

import { getPool } from "@acme/db";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import { mediaCategory, mediaType, type MediaTypeId } from "@/lib/member/media-constants";
import { deleteMediaObject } from "@/lib/member/media-storage";
import { refreshTutorProfileSurfaces } from "@/lib/member/profile-revalidation";
import {
  qualificationSaveSchema,
  type QualificationSaveInput
} from "@/lib/member/qualification-schema";
import { normalizeFileSuffix, sanitizePositiveInteger } from "@/lib/member/media-validation";
import { getSessionMemberContext } from "@/lib/member/session-member";

type SaveQualificationResult =
  | { ok: true; certificateId: number }
  | { ok: false; message: string };

type DeleteQualificationResult =
  | { ok: true }
  | { ok: false; message: string };

type ExistingCertificateRow = RowDataPacket & {
  certificateId: number;
};

type ExistingMediaRow = RowDataPacket & {
  mediaId: number;
};

type CertificateDeleteRow = RowDataPacket & {
  certificateId: number | string;
  mediaId: number | string | null;
  mediaTypeId: number | string | null;
  fileSuffix: string | null;
};

function toSafeErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return "Unable to save qualification right now.";
}

export async function saveQualificationForSession(
  rawInput: QualificationSaveInput
): Promise<SaveQualificationResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return { ok: false, message: "You must be signed in." };
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    return { ok: false, message: "Tutor access is required." };
  }

  const parsed = qualificationSaveSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      message: firstIssue?.message ?? "Please correct the highlighted fields."
    };
  }

  const payload = parsed.data;
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [mediaRows] = await connection.query<ExistingMediaRow[]>(
      `
        SELECT mediaId
        FROM user_media_exam
        WHERE userId = ?
          AND mediaId = ?
          AND mediaCatId = ?
          AND mediaTypeId = ?
        LIMIT 1
      `,
      [
        sessionMember.userId,
        payload.mediaId,
        mediaCategory.EXAM_CERTIFICATE,
        mediaType.EXAM_CERTIFICATE
      ]
    );

    if (mediaRows.length === 0) {
      throw new Error("Certificate upload is required before saving.");
    }

    let targetCertificateId = payload.certificateId ?? null;

    if (targetCertificateId) {
      const [certificateRows] = await connection.query<ExistingCertificateRow[]>(
        `
          SELECT certificateId
          FROM user_exam_certificate
          WHERE userId = ?
            AND certificateId = ?
          LIMIT 1
        `,
        [sessionMember.userId, targetCertificateId]
      );

      if (certificateRows.length === 0) {
        throw new Error("Qualification record not found.");
      }

      await connection.execute(
        `
          UPDATE user_exam_certificate
          SET
            mediaId = ?,
            institute = ?,
            level = ?,
            certificateYear = ?,
            valid = true,
            verifiedBy = NULL
          WHERE userId = ?
            AND certificateId = ?
        `,
        [
          payload.mediaId,
          payload.institute,
          payload.level,
          payload.certificateYear,
          sessionMember.userId,
          targetCertificateId
        ]
      );

      await connection.execute(
        `
          DELETE FROM user_exam
          WHERE userId = ?
            AND certificateId = ?
        `,
        [sessionMember.userId, targetCertificateId]
      );

      await connection.execute(
        `
          DELETE FROM user_exam_certificate_error
          WHERE userId = ?
            AND certificateId = ?
        `,
        [sessionMember.userId, targetCertificateId]
      );
    } else {
      const [insertResult] = await connection.execute<ResultSetHeader>(
        `
          INSERT INTO user_exam_certificate (
            userId,
            mediaId,
            institute,
            level,
            certificateYear,
            valid,
            verifiedBy
          ) VALUES (?, ?, ?, ?, ?, true, NULL)
        `,
        [
          sessionMember.userId,
          payload.mediaId,
          payload.institute,
          payload.level,
          payload.certificateYear
        ]
      );

      targetCertificateId =
        typeof insertResult.insertId === "number" && insertResult.insertId > 0
          ? insertResult.insertId
          : null;

      if (!targetCertificateId) {
        throw new Error("Unable to create qualification record.");
      }
    }

    const exams = payload.exams.map((exam) => [sessionMember.userId, targetCertificateId, exam.subject, exam.grade]);
    const placeholders = exams.map(() => "(?, ?, ?, ?)").join(", ");

    await connection.execute(
      `
        UPDATE user_media_exam
        SET status = 'U',
            verifiedBy = NULL
        WHERE userId = ?
          AND mediaId = ?
          AND mediaCatId = ?
          AND mediaTypeId = ?
      `,
      [
        sessionMember.userId,
        payload.mediaId,
        mediaCategory.EXAM_CERTIFICATE,
        mediaType.EXAM_CERTIFICATE
      ]
    );

    await connection.execute(
      `
        DELETE FROM user_media_exam_rejection
        WHERE userId = ?
          AND mediaId = ?
      `,
      [sessionMember.userId, payload.mediaId]
    );

    await connection.execute(
      `
        INSERT INTO user_exam (
          userId,
          certificateId,
          subject,
          grade
        ) VALUES ${placeholders}
      `,
      exams.flat()
    );

    await connection.execute(
      `
        UPDATE user_verifications
        SET
          outstanding = true,
          qualCert = true
        WHERE userId = ?
      `,
      [sessionMember.userId]
    );

    await connection.commit();
    refreshTutorProfileSurfaces(sessionMember.userId, { sections: ["qualifications"], includeExams: true });

    return { ok: true, certificateId: targetCertificateId };
  } catch (error) {
    await connection.rollback();
    return {
      ok: false,
      message: toSafeErrorMessage(error)
    };
  } finally {
    connection.release();
  }
}

export async function deleteQualificationForSession(
  certificateId: number
): Promise<DeleteQualificationResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return { ok: false, message: "You must be signed in." };
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    return { ok: false, message: "Tutor access is required." };
  }

  const normalizedCertificateId = sanitizePositiveInteger(certificateId);
  if (!normalizedCertificateId) {
    return { ok: false, message: "Invalid certificate." };
  }

  const connection = await getPool().getConnection();
  let mediaToDelete: {
    mediaId: number;
    mediaTypeId: MediaTypeId;
    fileSuffix: string;
  } | null = null;

  try {
    await connection.beginTransaction();

    const [certificateRows] = await connection.query<CertificateDeleteRow[]>(
      `
        SELECT
          ec.certificateId,
          ec.mediaId,
          me.mediaTypeId,
          me.fileSuffix
        FROM user_exam_certificate ec
        LEFT JOIN user_media_exam me
          ON me.userId = ec.userId
         AND me.mediaId = ec.mediaId
        WHERE ec.userId = ?
          AND ec.certificateId = ?
        LIMIT 1
      `,
      [sessionMember.userId, normalizedCertificateId]
    );

    if (certificateRows.length === 0) {
      throw new Error("Certificate not found.");
    }

    const mediaId = sanitizePositiveInteger(certificateRows[0]?.mediaId);
    const mediaTypeId =
      (sanitizePositiveInteger(certificateRows[0]?.mediaTypeId) ??
        mediaType.EXAM_CERTIFICATE) as MediaTypeId;
    const fileSuffix =
      typeof certificateRows[0]?.fileSuffix === "string" &&
      certificateRows[0].fileSuffix.trim().length > 0
        ? normalizeFileSuffix(certificateRows[0].fileSuffix)
        : null;

    if (mediaId && fileSuffix) {
      mediaToDelete = { mediaId, mediaTypeId, fileSuffix };
    }

    await connection.execute(
      `
        DELETE FROM user_exam
        WHERE userId = ?
          AND certificateId = ?
      `,
      [sessionMember.userId, normalizedCertificateId]
    );

    await connection.execute(
      `
        DELETE FROM user_exam_certificate_error
        WHERE userId = ?
          AND certificateId = ?
      `,
      [sessionMember.userId, normalizedCertificateId]
    );

    await connection.execute(
      `
        DELETE FROM user_exam_certificate
        WHERE userId = ?
          AND certificateId = ?
      `,
      [sessionMember.userId, normalizedCertificateId]
    );

    if (mediaId) {
      await connection.execute(
        `
          DELETE FROM user_media_exam_rejection
          WHERE userId = ?
            AND mediaId = ?
        `,
        [sessionMember.userId, mediaId]
      );

      await connection.execute(
        `
          DELETE FROM user_media_exam
          WHERE userId = ?
            AND mediaId = ?
        `,
        [sessionMember.userId, mediaId]
      );
    }

    const [remainingRows] = await connection.query<Array<RowDataPacket & { total: number | string }>>(
      `
        SELECT COUNT(*) AS total
        FROM user_exam_certificate
        WHERE userId = ?
      `,
      [sessionMember.userId]
    );

    const hasQualifications =
      (sanitizePositiveInteger(remainingRows[0]?.total) ?? 0) > 0 ? 1 : 0;

    await connection.execute(
      `
        UPDATE user_verifications
        SET
          qualCert = ?,
          outstanding = (
            profilePhoto OR profileVideo OR photo OR photoId OR addressId OR dbs OR reference OR ?
          )
        WHERE userId = ?
      `,
      [hasQualifications, hasQualifications, sessionMember.userId]
    );

    await connection.commit();
    refreshTutorProfileSurfaces(sessionMember.userId, { sections: ["qualifications"], includeExams: true });

    if (mediaToDelete) {
      await deleteMediaObject({
        mediaCatId: mediaCategory.EXAM_CERTIFICATE,
        userId: sessionMember.userId,
        mediaTypeId: mediaToDelete.mediaTypeId,
        mediaId: mediaToDelete.mediaId,
        fileSuffix: mediaToDelete.fileSuffix
      }).catch(() => undefined);
    }

    return { ok: true };
  } catch (error) {
    await connection.rollback();
    return {
      ok: false,
      message: toSafeErrorMessage(error)
    };
  } finally {
    connection.release();
  }
}
