import {
  mediaCategory,
  type MediaCategoryId,
  type MediaTypeId
} from "./media-constants";
import { normalizeFileSuffix } from "./media-validation";

export type MediaObjectPathInput = {
  mediaCatId: MediaCategoryId;
  userId: number;
  mediaTypeId: MediaTypeId;
  mediaId: number;
  fileSuffix: string;
};

export function getCategoryPrefix(mediaCatId: MediaCategoryId): string {
  switch (mediaCatId) {
    case mediaCategory.PROFILE_PHOTO:
      return "photo";
    case mediaCategory.TUTOR_VIDEO:
      return "video";
    case mediaCategory.PROOF_OF_ID:
      return "proofOfId";
    case mediaCategory.PROOF_OF_ADDRESS:
      return "proofOfAddress";
    case mediaCategory.DBS:
      return "dbs";
    case mediaCategory.AUTH_PHOTO:
      return "authPhoto";
    case mediaCategory.REFERENCES:
      return "references";
    case mediaCategory.EXAM_CERTIFICATE:
      return "examCertificates";
    case mediaCategory.RECEIPTS:
      return "receipts";
    case mediaCategory.TRAINING_VIDEOS:
      return "videos";
    case mediaCategory.TRAINING_PHOTOS:
      return "photos";
    case mediaCategory.BLOG_IMAGES:
      return "blogImages";
    default:
      return "media";
  }
}

export function buildMediaObjectKey(input: MediaObjectPathInput): string {
  const suffix = normalizeFileSuffix(input.fileSuffix);
  const prefix = getCategoryPrefix(input.mediaCatId);
  return `${prefix}/${input.userId}/${input.mediaTypeId}_${input.mediaId}.${suffix}`;
}
