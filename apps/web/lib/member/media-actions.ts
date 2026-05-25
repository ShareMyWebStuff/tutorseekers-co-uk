"use server";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  mediaCategory,
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import {
  createMediaUploadRequest,
  deleteMediaById,
  getMediaAuthRows,
  getMediaExamRows,
  getMediaProfileRows,
  setActiveProfileMedia,
  type AuthMediaFetchResult,
  type MediaExamRecord,
  type MediaProfileRecord
} from "@/lib/member/media-service";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { sanitizePositiveInteger } from "@/lib/member/media-validation";
import { refreshTutorProfileSurfaces } from "@/lib/member/profile-revalidation";

type MediaMutationResult =
  | { ok: true; message?: string }
  | { ok: false; message: string };

type MediaUploadMutationResult =
  | {
      ok: true;
      mediaId: number;
      slotNo: number;
      bucket: string;
      key: string;
      uploadUrl: string;
    }
  | { ok: false; message: string };

async function requireTutorSessionMember(): Promise<{ userId: number }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    throw new Error("Tutor access is required.");
  }

  return { userId: sessionMember.userId };
}

async function requireProfileMediaSessionMember(params: {
  mediaCatId?: MediaCategoryId;
  mediaTypeId?: MediaTypeId;
}): Promise<{ userId: number }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  const isProfilePhotoRequest =
    (params.mediaCatId === undefined || params.mediaCatId === mediaCategory.PROFILE_PHOTO) &&
    (params.mediaTypeId === undefined || params.mediaTypeId === mediaType.PROFILE_PHOTO) &&
    (params.mediaCatId === mediaCategory.PROFILE_PHOTO || params.mediaTypeId === mediaType.PROFILE_PHOTO);

  if (!roleFlags.isTutor && !isProfilePhotoRequest) {
    throw new Error("Tutor access is required.");
  }

  return { userId: sessionMember.userId };
}

export async function mediaProfileGet(
  mediaTypeId: MediaTypeId,
  mediaCatId?: MediaCategoryId
): Promise<MediaProfileRecord[]> {
  const { userId } = await requireProfileMediaSessionMember({ mediaCatId, mediaTypeId });
  return getMediaProfileRows(userId, mediaTypeId, mediaCatId);
}

export async function mediaAuthGet(mediaCatId: MediaCategoryId): Promise<AuthMediaFetchResult> {
  const { userId } = await requireTutorSessionMember();
  return getMediaAuthRows(userId, mediaCatId);
}

export async function mediaExamsGet(certificateId?: number): Promise<MediaExamRecord[]> {
  const { userId } = await requireTutorSessionMember();
  return getMediaExamRows(userId, certificateId);
}

export async function mediaPhotoDelete(
  mediaId: number,
  mediaCatId: MediaCategoryId
): Promise<MediaMutationResult> {
  try {
    const { userId } = await requireProfileMediaSessionMember({ mediaCatId });
    const normalizedMediaId = sanitizePositiveInteger(mediaId);
    if (!normalizedMediaId) {
      return { ok: false, message: "Invalid media id." };
    }

    await deleteMediaById({
      userId,
      mediaId: normalizedMediaId,
      mediaCatId
    });

    refreshTutorProfileSurfaces(userId, { sections: ["overview"] });

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete media."
    };
  }
}

export async function mediaAuthDelete(
  mediaId: number,
  mediaCatId: MediaCategoryId
): Promise<MediaMutationResult> {
  try {
    const { userId } = await requireTutorSessionMember();
    const normalizedMediaId = sanitizePositiveInteger(mediaId);
    if (!normalizedMediaId) {
      return { ok: false, message: "Invalid media id." };
    }

    await deleteMediaById({
      userId,
      mediaId: normalizedMediaId,
      mediaCatId,
      requireUnverified: true
    });

    refreshTutorProfileSurfaces(userId, { sections: ["overview"] });

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete media."
    };
  }
}

export async function mediaExamsDelete(
  mediaId: number,
  mediaCatId: MediaCategoryId
): Promise<MediaMutationResult> {
  try {
    const { userId } = await requireTutorSessionMember();
    const normalizedMediaId = sanitizePositiveInteger(mediaId);
    if (!normalizedMediaId) {
      return { ok: false, message: "Invalid media id." };
    }

    await deleteMediaById({
      userId,
      mediaId: normalizedMediaId,
      mediaCatId,
      requireUnverified: true
    });

    refreshTutorProfileSurfaces(userId, { sections: ["qualifications"], includeExams: true });

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete exam media."
    };
  }
}

export async function mediaPhotoSetActive(
  mediaId: number | null,
  mediaTypeId: MediaTypeId
): Promise<MediaMutationResult> {
  try {
    const { userId } = await requireProfileMediaSessionMember({ mediaTypeId });
    const normalizedMediaId = mediaId === null ? null : sanitizePositiveInteger(mediaId);
    if (mediaId !== null && !normalizedMediaId) {
      return { ok: false, message: "Invalid media id." };
    }

    await setActiveProfileMedia({
      userId,
      mediaId: normalizedMediaId,
      mediaTypeId
    });

    refreshTutorProfileSurfaces(userId, { sections: ["overview"] });

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to set active media."
    };
  }
}

export async function mediaRequestUpload(params: {
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  fileSuffix: string;
  contentType: string;
  issCtryId?: number | null;
  passportNo?: string | null;
  dbsNo?: string | null;
  issueExpiryDt?: string | null;
}): Promise<MediaUploadMutationResult> {
  function isFutureIsoDate(value: string): boolean {
    const parsed = new Date(`${value}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return false;
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return parsed > today;
  }

  try {
    const { userId } = await requireProfileMediaSessionMember({
      mediaCatId: params.mediaCatId,
      mediaTypeId: params.mediaTypeId
    });
    const normalizedCountryId = sanitizePositiveInteger(params.issCtryId ?? null);
    const normalizedDbsNo =
      typeof params.dbsNo === "string" && params.dbsNo.trim().length > 0
        ? params.dbsNo.trim()
        : null;
    const normalizedPassportNo =
      typeof params.passportNo === "string" && params.passportNo.trim().length > 0
        ? params.passportNo.trim().toUpperCase()
        : null;
    const normalizedExpiry =
      typeof params.issueExpiryDt === "string" && params.issueExpiryDt.trim().length > 0
        ? params.issueExpiryDt.trim()
        : null;

    if (
      params.mediaCatId === mediaCategory.PROOF_OF_ID ||
      params.mediaCatId === mediaCategory.PROOF_OF_ADDRESS
    ) {
      if (!normalizedCountryId) {
        return { ok: false, message: "Issuing country is required." };
      }
    }

    if (params.mediaCatId === mediaCategory.PROOF_OF_ID) {
      if (params.mediaTypeId === mediaType.ID_PASSPORT) {
        if (!normalizedPassportNo) {
          return { ok: false, message: "Passport number is required" };
        }

        if (!/^[A-Z0-9]{6,10}$/.test(normalizedPassportNo)) {
          return {
            ok: false,
            message: "Enter a valid passport number (6-10 letters or numbers, no spaces)"
          };
        }
      }

      if (!normalizedExpiry || !isFutureIsoDate(normalizedExpiry)) {
        return { ok: false, message: "Expiry date must be a valid future date." };
      }
    }

    if (
      params.mediaCatId === mediaCategory.PROOF_OF_ADDRESS &&
      params.mediaTypeId === mediaType.ADDR_DRIVING_LICENCE
    ) {
      if (!normalizedExpiry || !isFutureIsoDate(normalizedExpiry)) {
        return { ok: false, message: "Expiry date must be a valid future date." };
      }
    }

    if (params.mediaCatId === mediaCategory.DBS) {
      if (!normalizedDbsNo || !/^\d{12}$/.test(normalizedDbsNo)) {
        return { ok: false, message: "DBS Number must be exactly 12 digits." };
      }
      if (!normalizedExpiry || !isFutureIsoDate(normalizedExpiry)) {
        return { ok: false, message: "Expiry date must be a valid future date." };
      }
    }

    const upload = await createMediaUploadRequest({
      userId,
      mediaCatId: params.mediaCatId,
      mediaTypeId: params.mediaTypeId,
      fileSuffix: params.fileSuffix,
      contentType: params.contentType,
      issCtryId: normalizedCountryId,
      dbsNo: normalizedDbsNo,
      issueExpiryDt: normalizedExpiry
    });

    return {
      ok: true,
      mediaId: upload.mediaId,
      slotNo: upload.slotNo,
      bucket: upload.bucket,
      key: upload.key,
      uploadUrl: upload.uploadUrl
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to prepare upload."
    };
  }
}
