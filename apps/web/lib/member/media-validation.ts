import {
  MEDIA_CATEGORY_ALLOWED_TYPES,
  MEDIA_CATEGORY_SLOT_LIMITS,
  mediaCategory,
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "./media-constants";

export function isMediaCategoryId(value: unknown): value is MediaCategoryId {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= mediaCategory.PROFILE_PHOTO &&
    value <= mediaCategory.TRAINING_PHOTOS
  );
}

export function isMediaTypeId(value: unknown): value is MediaTypeId {
  return typeof value === "number" && Number.isInteger(value) && value >= 10 && value <= 120;
}

export function getAllowedTypesForCategory(mediaCatId: MediaCategoryId): readonly MediaTypeId[] {
  return MEDIA_CATEGORY_ALLOWED_TYPES[mediaCatId] ?? [];
}

export function isMediaTypeAllowedForCategory(
  mediaCatId: MediaCategoryId,
  mediaTypeId: MediaTypeId
): boolean {
  return getAllowedTypesForCategory(mediaCatId).includes(mediaTypeId);
}

export function getSlotLimitForCategory(mediaCatId: MediaCategoryId): number | null {
  return MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId] ?? null;
}

export function canAddMediaToCategory(mediaCatId: MediaCategoryId, currentCount: number): boolean {
  const slotLimit = getSlotLimitForCategory(mediaCatId);
  if (slotLimit === null) {
    return true;
  }

  return currentCount < slotLimit;
}

export function getBlockedDrivingLicenceTypeForCategory(
  mediaCatId: MediaCategoryId
): MediaTypeId | null {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return mediaType.ID_DRIVING_LICENCE;
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return mediaType.ADDR_DRIVING_LICENCE;
  }

  return null;
}

export function getOppositeDrivingLicencePair(
  mediaTypeId: MediaTypeId
): { categoryId: MediaCategoryId; mediaTypeId: MediaTypeId } | null {
  if (mediaTypeId === mediaType.ID_DRIVING_LICENCE) {
    return {
      categoryId: mediaCategory.PROOF_OF_ADDRESS,
      mediaTypeId: mediaType.ADDR_DRIVING_LICENCE
    };
  }

  if (mediaTypeId === mediaType.ADDR_DRIVING_LICENCE) {
    return {
      categoryId: mediaCategory.PROOF_OF_ID,
      mediaTypeId: mediaType.ID_DRIVING_LICENCE
    };
  }

  return null;
}

export function normalizeFileSuffix(fileNameOrSuffix: string): string {
  const raw = fileNameOrSuffix.trim().toLowerCase();
  const withoutDots = raw.replace(/^\.+/, "");

  if (withoutDots.length === 0) {
    return "bin";
  }

  if (withoutDots.includes(".")) {
    const parts = withoutDots.split(".");
    return parts[parts.length - 1] || "bin";
  }

  return withoutDots;
}

export function sanitizePositiveInteger(value: unknown): number | null {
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
