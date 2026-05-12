"use client";

import {
  mediaRequestUpload
} from "@/lib/member/media-actions";
import type {
  MediaCategoryId,
  MediaTypeId
} from "@/lib/member/media-constants";

type UploadPayload = {
  file: Blob;
  fileName: string;
  contentType: string;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  issCtryId?: number | null;
  passportNo?: string | null;
  dbsNo?: string | null;
  issueExpiryDt?: string | null;
};

export function getFileSuffix(fileName: string): string {
  const parts = fileName.split(".");
  return parts.length > 1 ? (parts[parts.length - 1] || "bin").toLowerCase() : "bin";
}

export async function uploadMediaFile(payload: UploadPayload): Promise<{
  ok: true;
} | {
  ok: false;
  message: string;
}> {
  const request = await mediaRequestUpload({
    mediaCatId: payload.mediaCatId,
    mediaTypeId: payload.mediaTypeId,
    fileSuffix: getFileSuffix(payload.fileName),
    contentType: payload.contentType || "application/octet-stream",
    issCtryId: payload.issCtryId ?? null,
    passportNo: payload.passportNo ?? null,
    dbsNo: payload.dbsNo ?? null,
    issueExpiryDt: payload.issueExpiryDt ?? null
  });

  if (!request.ok) {
    return { ok: false, message: request.message };
  }

  const uploadResponse = await fetch(request.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": payload.contentType || "application/octet-stream"
    },
    body: payload.file
  });

  if (!uploadResponse.ok) {
    return { ok: false, message: "Upload failed. Please try again." };
  }

  return { ok: true };
}
