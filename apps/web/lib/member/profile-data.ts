import "server-only";

import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import { sanitizePositiveInteger } from "@/lib/member/media-validation";

type ProfileDetailsProcedureRow = {
  photoMediaId?: unknown;
  photo_media_id?: unknown;
};

type ProfileHeaderDetailsProcedureRow = {
  preferredName?: unknown;
  profileTitle?: unknown;
  town?: unknown;
  location?: unknown;
  tutorsHome?: unknown;
  tutorTravels?: unknown;
  tutorOnline?: unknown;
  teacher?: unknown;
  student?: unknown;
  degree?: unknown;
  dbs?: unknown;
  dbsVerified?: unknown;
  joined_month?: unknown;
  joined_year?: unknown;
  last_online_mins?: unknown;
  avgRating?: unknown;
  noRatings?: unknown;
};

type ProfileMediaProcedureRow = {
  mediaId?: unknown;
  mediaCatId?: unknown;
  mediaTypeId?: unknown;
  fileSuffix?: unknown;
  verifiedBy?: unknown;
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function isProfileDetailsRow(value: unknown): value is ProfileDetailsProcedureRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  return "photoMediaId" in value || "photo_media_id" in value;
}

function isProfileHeaderDetailsRow(value: unknown): value is ProfileHeaderDetailsProcedureRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    "tutorsHome" in value ||
    "tutorTravels" in value ||
    "tutorOnline" in value ||
    "teacher" in value ||
    "student" in value ||
    "degree" in value
  );
}

function isProfileMediaRow(value: unknown): value is ProfileMediaProcedureRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    "mediaId" in value &&
    "mediaCatId" in value &&
    "mediaTypeId" in value &&
    "fileSuffix" in value
  );
}

function visitProcedureResult<T>(
  rawProcedureResult: unknown,
  predicate: (value: unknown) => value is T
): T[] {
  const rows: T[] = [];

  const visit = (node: unknown): void => {
    if (!Array.isArray(node)) {
      return;
    }

    for (const item of node) {
      if (predicate(item)) {
        rows.push(item);
        continue;
      }

      if (Array.isArray(item)) {
        visit(item);
      }
    }
  };

  visit(rawProcedureResult);
  return rows;
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function toPositiveInteger(value: unknown): number | null {
  const numeric = toNumber(value);
  if (numeric === null) {
    return null;
  }

  return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
}

function toFlagLabel(value: unknown): string {
  const numeric = toNumber(value);
  if (numeric === 2) {
    return "Yes";
  }

  if (numeric === 1) {
    return "No";
  }

  return "-";
}

function toTravelLabel(value: unknown): string {
  const numeric = toNumber(value);
  if (numeric === 0) {
    return "No travel";
  }

  if (numeric === 1) {
    return "1 Mile";
  }

  if (numeric === 3) {
    return "3 Miles";
  }

  if (numeric === 5) {
    return "5 Miles";
  }

  if (numeric === 7) {
    return "7 Miles";
  }

  if (numeric === 10) {
    return "10 Miles";
  }

  if (numeric === 99) {
    return "10 Miles +";
  }

  return "-";
}

function toJoinedLabel(monthValue: unknown, yearValue: unknown): string {
  const month = toPositiveInteger(monthValue);
  const year = toPositiveInteger(yearValue);

  if (!month || !year || month < 1 || month > 12) {
    return "-";
  }

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec"
  ];

  return `${monthNames[month - 1]} ${year}`;
}

function toLastOnlineLabel(value: unknown): string {
  const minutes = toPositiveInteger(value);
  if (!minutes && minutes !== 0) {
    return "-";
  }

  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export type ProfileHeaderData = {
  preferredName: string;
  profileTitle: string | null;
  statusText: string;
  rating: number;
  reviewCount: number;
  headerStats: Array<{ label: string; value: string }>;
};

export function getProfileHeaderData(rawProcedureResult: unknown): ProfileHeaderData {
  const rows = visitProcedureResult(rawProcedureResult, isProfileHeaderDetailsRow);
  const row = rows[0];

  if (!row) {
    return {
      preferredName: "",
      profileTitle: null,
      statusText: "Not set",
      rating: 0,
      reviewCount: 0,
      headerStats: []
    };
  }

  const preferredName = toText(row.preferredName);
  const profileTitleText = toText(row.profileTitle);
  const town = toText(row.town);
  const location = toText(row.location);
  const statusText = town.length > 0 ? town : location.length > 0 ? location : "Not set";

  const rating = toNumber(row.avgRating) ?? 0;
  const reviewCount = toPositiveInteger(row.noRatings) ?? 0;

  return {
    preferredName,
    profileTitle: profileTitleText.length > 0 ? profileTitleText : null,
    statusText,
    rating,
    reviewCount,
    headerStats: [
      { label: "Joined", value: toJoinedLabel(row.joined_month, row.joined_year) },
      { label: "Last online", value: toLastOnlineLabel(row.last_online_mins) },
      { label: "Home", value: toFlagLabel(row.tutorsHome) },
      { label: "Travel", value: toTravelLabel(row.tutorTravels) },
      { label: "Online", value: toFlagLabel(row.tutorOnline) },
      { label: "Teacher", value: toFlagLabel(row.teacher) },
      { label: "In Education", value: toFlagLabel(row.student) },
      { label: "Degree", value: toFlagLabel(row.degree) },
      { label: "DBS", value: toFlagLabel(row.dbs) },
      { label: "DBS Verified", value: toFlagLabel(row.dbsVerified) }
    ]
  };
}

export async function getVerifiedActiveProfilePhotoUrl(
  rawProcedureResult: unknown,
  userId: number
): Promise<string | null> {
  const profileRows = visitProcedureResult(rawProcedureResult, isProfileDetailsRow);
  const profileDetails = profileRows[0];
  const photoMediaId = sanitizePositiveInteger(
    profileDetails?.photoMediaId ?? profileDetails?.photo_media_id
  );

  if (!photoMediaId) {
    return null;
  }

  const mediaRows = visitProcedureResult(rawProcedureResult, isProfileMediaRow);
  const verifiedPhotoRows = mediaRows
    .map((row) => {
      const mediaId = sanitizePositiveInteger(row.mediaId);
      const mediaCatId = sanitizePositiveInteger(row.mediaCatId);
      const mediaTypeId = sanitizePositiveInteger(row.mediaTypeId);
      const verifiedBy = sanitizePositiveInteger(row.verifiedBy);
      const fileSuffix = toText(row.fileSuffix);

      if (
        mediaId === null ||
        mediaCatId !== mediaCategory.PROFILE_PHOTO ||
        mediaTypeId !== mediaType.PROFILE_PHOTO ||
        verifiedBy === null ||
        fileSuffix.length === 0
      ) {
        return null;
      }

      return {
        mediaId,
        fileSuffix,
        isActive: mediaId === photoMediaId
      };
    })
    .filter((row): row is { mediaId: number; fileSuffix: string; isActive: boolean } => row !== null)
    .sort((left, right) => {
      if (left.isActive !== right.isActive) {
        return left.isActive ? -1 : 1;
      }

      return right.mediaId - left.mediaId;
    });

  const activePhotoRow = verifiedPhotoRows[0] ?? null;

  if (!activePhotoRow) {
    return null;
  }

  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId: mediaCategory.PROFILE_PHOTO,
      userId,
      mediaTypeId: mediaType.PROFILE_PHOTO,
      mediaId: activePhotoRow.mediaId,
      fileSuffix: activePhotoRow.fileSuffix
    });
  } catch {
    return null;
  }
}
