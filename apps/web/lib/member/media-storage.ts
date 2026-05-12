import "server-only";

import { env } from "@/src/config/env";
import {
  deleteObject,
  getPresignedDeleteUrl,
  getPresignedGetUrl,
  getPresignedPutUrl
} from "@/src/lib/uploads/presign";
import {
  mediaCategory,
  mediaType,
  type MediaCategoryId
} from "@/lib/member/media-constants";
import {
  buildMediaObjectKey as buildMediaObjectKeyPath,
  type MediaObjectPathInput
} from "@/lib/member/media-storage-key";

export function resolveMediaBucketName(mediaCatId: MediaCategoryId): string {
  switch (mediaCatId) {
    case mediaCategory.PROFILE_PHOTO:
    case mediaCategory.TUTOR_VIDEO:
    case mediaCategory.BLOG_IMAGES:
      return env.buckets.public;
    case mediaCategory.PROOF_OF_ID:
    case mediaCategory.PROOF_OF_ADDRESS:
    case mediaCategory.DBS:
    case mediaCategory.AUTH_PHOTO:
    case mediaCategory.REFERENCES:
    case mediaCategory.EXAM_CERTIFICATE:
      return env.buckets.sensitive;
    case mediaCategory.RECEIPTS:
      return env.buckets.privateDocs;
    case mediaCategory.TRAINING_VIDEOS:
    case mediaCategory.TRAINING_PHOTOS:
      return env.buckets.trainingVideos;
    default:
      return env.buckets.privateDocs;
  }
}

export function buildMediaObjectKey(input: MediaObjectPathInput): string {
  return buildMediaObjectKeyPath(input);
}

export async function createMediaUploadSignedUrl(
  input: MediaObjectPathInput & { contentType: string; expiresInSeconds?: number }
): Promise<{ bucket: string; key: string; uploadUrl: string }> {
  const bucket = resolveMediaBucketName(input.mediaCatId);
  const key = buildMediaObjectKey(input);
  const uploadUrl = await getPresignedPutUrl(
    bucket,
    key,
    input.contentType,
    input.expiresInSeconds ?? 900
  );

  return { bucket, key, uploadUrl };
}

export async function createMediaDownloadSignedUrl(
  input: MediaObjectPathInput & { expiresInSeconds?: number }
): Promise<string> {
  if (
    input.mediaCatId === mediaCategory.PROFILE_PHOTO &&
    input.mediaTypeId === mediaType.PROFILE_PHOTO &&
    input.fileSuffix === "seed"
  ) {
    const variant = String((input.userId % 10) + 1).padStart(2, "0");
    return `/seed-profile-photos/${variant}.png`;
  }

  const bucket = resolveMediaBucketName(input.mediaCatId);
  const key = buildMediaObjectKey(input);
  return getPresignedGetUrl(bucket, key, input.expiresInSeconds ?? 900);
}

export async function createMediaDeleteSignedUrl(
  input: MediaObjectPathInput & { expiresInSeconds?: number }
): Promise<{ bucket: string; key: string; deleteUrl: string }> {
  const bucket = resolveMediaBucketName(input.mediaCatId);
  const key = buildMediaObjectKey(input);
  const deleteUrl = await getPresignedDeleteUrl(bucket, key, input.expiresInSeconds ?? 900);
  return { bucket, key, deleteUrl };
}

export async function deleteMediaObject(input: MediaObjectPathInput): Promise<void> {
  const bucket = resolveMediaBucketName(input.mediaCatId);
  const key = buildMediaObjectKey(input);
  await deleteObject(bucket, key);
}
