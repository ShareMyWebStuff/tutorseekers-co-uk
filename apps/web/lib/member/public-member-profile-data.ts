import "server-only";

import { query, type DbRow } from "@acme/db";

import type { NormalizedAboutData } from "@/lib/member/about-data";
import type { UserLanguage } from "@/lib/member/language-data";
import { getUserLanguagesForMember } from "@/lib/member/language-data";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { createMediaDownloadSignedUrl } from "@/lib/member/media-storage";
import {
  AccountType,
  getProfileSectionVisibility,
  parseAccountType,
  type ProfileHeaderStat,
  type ProfileSectionVisibility
} from "@/lib/member/profile-ui";

type PublicMemberOverviewRow = DbRow & {
  userId?: unknown;
  accountType?: unknown;
  preferredName?: unknown;
  town?: unknown;
  location?: unknown;
  profileTitle?: unknown;
  photoMediaId?: unknown;
  createDate?: unknown;
  lastOnlineMinutes?: unknown;
};

type AboutRow = DbRow & {
  aboutYou?: unknown;
  experience?: unknown;
  methods?: unknown;
};

type ProfilePhotoRow = DbRow & {
  mediaId?: unknown;
  fileSuffix?: unknown;
};

export type PublicMemberProfileData = {
  memberUserId: number;
  accountType: AccountType;
  preferredName: string;
  profileTitle: string | null;
  statusText: string;
  headerStats: ProfileHeaderStat[];
  profilePhotoUrl: string | null;
  aboutData: NormalizedAboutData;
  languages: UserLanguage[];
  visibility: ProfileSectionVisibility;
};

function toPositiveInteger(value: unknown): number | null {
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

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function toNullableText(value: unknown): string | null {
  const text = toText(value);
  return text.length > 0 ? text : null;
}

function formatMonthYear(value: unknown): string {
  const date = value instanceof Date ? value : typeof value === "string" ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(date);
}

function formatLastOnlineLabel(value: unknown): string {
  const minutes = toNumber(value);
  if (minutes === null || minutes < 0) {
    return "Recently active";
  }

  if (minutes < 60) {
    const rounded = Math.max(1, Math.round(minutes));
    return `${rounded} min${rounded === 1 ? "" : "s"} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function toPublicAboutData(row: AboutRow | null | undefined): NormalizedAboutData {
  const aboutYou = toText(row?.aboutYou);
  const experience = toText(row?.experience);
  const methods = toText(row?.methods);
  const isBlank = aboutYou.length === 0 && experience.length === 0 && methods.length === 0;

  return {
    values: {
      aboutYou,
      experience,
      methods
    },
    errors: {
      aboutYou: "",
      experience: "",
      methods: ""
    },
    status: isBlank ? "empty" : "verified",
    hasVerifiedRow: !isBlank,
    hasPendingRow: false,
    hasErrorRow: false,
    hasRejectionErrors: false,
    rejectedFields: [],
    isBlank
  };
}

async function getPublicMemberOverviewRow(userId: number): Promise<PublicMemberOverviewRow | null> {
  const rows = await query<PublicMemberOverviewRow>(
    `
      SELECT
        u.userId,
        u.accountType,
        ud.preferredName,
        ud.town,
        gl.location,
        ud.profileTitle,
        ud.photoMediaId,
        ud.createDate,
        TIMESTAMPDIFF(MINUTE, ud.lastOnline, NOW()) AS lastOnlineMinutes
      FROM user u
      INNER JOIN user_details ud ON ud.userId = u.userId
      LEFT JOIN geo_locations gl ON gl.locationId = ud.searchLocationId
      WHERE u.userId = ?
      LIMIT 1
    `,
    [userId]
  );

  return rows[0] ?? null;
}

async function getLiveAbout(userId: number): Promise<NormalizedAboutData> {
  const rows = await query<AboutRow>(
    `
      SELECT aboutYou, experience, methods
      FROM user_about
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  return toPublicAboutData(rows[0] ?? null);
}

async function getVerifiedProfilePhotoUrl(
  userId: number,
  photoMediaId: number | null
): Promise<string | null> {
  const rows = await query<ProfilePhotoRow>(
    `
      SELECT mediaId, fileSuffix
      FROM user_media_profile
      WHERE userId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
        AND status = 'V'
        AND verifiedBy IS NOT NULL
      ORDER BY
        CASE WHEN mediaId = ? THEN 0 ELSE 1 END,
        slotNo DESC,
        mediaId DESC
      LIMIT 1
    `,
    [userId, mediaCategory.PROFILE_PHOTO, mediaType.PROFILE_PHOTO, photoMediaId]
  );

  const row = rows[0];
  const mediaId = toPositiveInteger(row?.mediaId);
  const fileSuffix = toNullableText(row?.fileSuffix);

  if (!mediaId || !fileSuffix) {
    return null;
  }

  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId: mediaCategory.PROFILE_PHOTO,
      userId,
      mediaTypeId: mediaType.PROFILE_PHOTO,
      mediaId,
      fileSuffix
    });
  } catch {
    return null;
  }
}

export async function getPublicMemberProfileData(userId: number): Promise<PublicMemberProfileData | null> {
  const overview = await getPublicMemberOverviewRow(userId);
  if (!overview) {
    return null;
  }

  const accountType = parseAccountType(toNullableText(overview.accountType) ?? undefined);
  if (accountType === AccountType.Tutor || accountType === AccountType.Other) {
    return null;
  }

  const photoMediaId = toPositiveInteger(overview.photoMediaId);
  const visibility = getProfileSectionVisibility(accountType);
  const [aboutData, profilePhotoUrl, languages] = await Promise.all([
    getLiveAbout(userId),
    getVerifiedProfilePhotoUrl(userId, photoMediaId),
    visibility.showLanguages ? getUserLanguagesForMember(userId) : Promise.resolve([])
  ]);

  const preferredName = toText(overview.preferredName) || `Member ${userId}`;
  const town = toText(overview.town);
  const location = toText(overview.location);

  return {
    memberUserId: userId,
    accountType,
    preferredName,
    profileTitle: toNullableText(overview.profileTitle),
    statusText: town.length > 0 ? town : location.length > 0 ? location : "Not set",
    headerStats: [
      { label: "Joined", value: formatMonthYear(overview.createDate) },
      { label: "Last Online", value: formatLastOnlineLabel(overview.lastOnlineMinutes) }
    ],
    profilePhotoUrl,
    aboutData,
    languages,
    visibility
  };
}
