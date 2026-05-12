import "server-only";

import { query, type DbRow } from "@acme/db";

import { mediaCategory, mediaType } from "@/lib/member/media-constants";

type ProfileTipsCountRow = DbRow & {
  totalCount?: unknown;
};

type ProfileTipsAboutRow = DbRow & {
  aboutYou?: unknown;
  methods?: unknown;
};

type ProfileTipsSubjectRow = DbRow & {
  totalCount?: unknown;
  pricedCount?: unknown;
};

export type TutorProfileChecklistKey =
  | "photo"
  | "about"
  | "subjects"
  | "qualifications"
  | "teaching"
  | "availability"
  | "video";

export type TutorProfileChecklistItem = {
  key: TutorProfileChecklistKey;
  label: string;
  complete: boolean;
  optional?: boolean;
  actionLabel: string;
};

export type TutorProfileTipsData = {
  checklist: TutorProfileChecklistItem[];
  profileStrengthPercent: number;
};

function toPositiveInteger(value: unknown): number {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
  }

  return 0;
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

async function hasVerifiedProfileMedia(
  userId: number,
  mediaCatId: number,
  mediaTypeId: number
): Promise<boolean> {
  const rows = await query<ProfileTipsCountRow>(
    `
      SELECT COUNT(*) AS totalCount
      FROM user_media_profile
      WHERE userId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
        AND status = 'V'
        AND verifiedBy IS NOT NULL
    `,
    [userId, mediaCatId, mediaTypeId]
  );

  return toPositiveInteger(rows[0]?.totalCount) > 0;
}

async function getAboutFlags(userId: number): Promise<{
  hasAbout: boolean;
  hasTeachingApproach: boolean;
}> {
  const rows = await query<ProfileTipsAboutRow>(
    `
      SELECT aboutYou, methods
      FROM user_about
      WHERE userId = ?
      UNION ALL
      SELECT aboutYouNew AS aboutYou, methodsNew AS methods
      FROM user_about_new
      WHERE userId = ?
    `,
    [userId, userId]
  );

  return rows.reduce<{ hasAbout: boolean; hasTeachingApproach: boolean }>(
    (flags, row) => ({
      hasAbout: flags.hasAbout || toText(row.aboutYou).length > 0,
      hasTeachingApproach: flags.hasTeachingApproach || toText(row.methods).length > 0
    }),
    { hasAbout: false, hasTeachingApproach: false }
  );
}

async function getSubjectFlags(userId: number): Promise<{
  hasSubjects: boolean;
}> {
  const rows = await query<ProfileTipsSubjectRow>(
    `
      SELECT
        COUNT(*) AS totalCount,
        SUM(
          CASE
            WHEN COALESCE(inPerson, 0) > 0 OR COALESCE(online, 0) > 0 THEN 1
            ELSE 0
          END
        ) AS pricedCount
      FROM user_subject
      WHERE userId = ?
    `,
    [userId]
  );

  return {
    hasSubjects: toPositiveInteger(rows[0]?.totalCount) > 0
  };
}

async function hasQualifications(userId: number): Promise<boolean> {
  const rows = await query<ProfileTipsCountRow>(
    `
      SELECT COUNT(*) AS totalCount
      FROM user_exam_certificate
      WHERE userId = ?
    `,
    [userId]
  );

  return toPositiveInteger(rows[0]?.totalCount) > 0;
}

async function hasAvailability(userId: number): Promise<boolean> {
  const rows = await query<ProfileTipsCountRow>(
    `
      SELECT SUM(totalCount) AS totalCount
      FROM (
        SELECT COUNT(*) AS totalCount
        FROM user_tutor_availability_rule
        WHERE userId = ?
          AND isActive = 1
        UNION ALL
        SELECT COUNT(*) AS totalCount
        FROM user_tutor_availability_block
        WHERE userId = ?
      ) availability_counts
    `,
    [userId, userId]
  );

  return toPositiveInteger(rows[0]?.totalCount) > 0;
}

export async function getTutorProfileTipsData(userId: number): Promise<TutorProfileTipsData> {
  const [
    hasProfilePhoto,
    hasProfileVideo,
    aboutFlags,
    subjectFlags,
    qualificationsComplete,
    availabilityComplete
  ] = await Promise.all([
    hasVerifiedProfileMedia(userId, mediaCategory.PROFILE_PHOTO, mediaType.PROFILE_PHOTO),
    hasVerifiedProfileMedia(userId, mediaCategory.TUTOR_VIDEO, mediaType.PROFILE_VIDEO),
    getAboutFlags(userId),
    getSubjectFlags(userId),
    hasQualifications(userId),
    hasAvailability(userId)
  ]);

  const checklist: TutorProfileChecklistItem[] = [
    {
      key: "photo",
      label: "Profile photo",
      complete: hasProfilePhoto,
      actionLabel: hasProfilePhoto ? "Complete" : "Add photo"
    },
    {
      key: "about",
      label: "About me",
      complete: aboutFlags.hasAbout,
      actionLabel: aboutFlags.hasAbout ? "Complete" : "Add about me"
    },
    {
      key: "subjects",
      label: "Subjects & levels",
      complete: subjectFlags.hasSubjects,
      actionLabel: subjectFlags.hasSubjects ? "Complete" : "Add subjects"
    },
    {
      key: "qualifications",
      label: "Qualifications",
      complete: qualificationsComplete,
      actionLabel: qualificationsComplete ? "Complete" : "Add qualifications"
    },
    {
      key: "teaching",
      label: "Teaching approach",
      complete: aboutFlags.hasTeachingApproach,
      actionLabel: aboutFlags.hasTeachingApproach ? "Complete" : "Add approach"
    },
    {
      key: "availability",
      label: "Availability",
      complete: availabilityComplete,
      actionLabel: availabilityComplete ? "Complete" : "Add availability"
    },
    {
      key: "video",
      label: "Video introduction",
      complete: hasProfileVideo,
      optional: true,
      actionLabel: hasProfileVideo ? "Complete" : "Optional"
    }
  ];

  const requiredItems = checklist.filter((item) => !item.optional);
  const completeRequiredCount = requiredItems.filter((item) => item.complete).length;
  const profileStrengthPercent = Math.round((completeRequiredCount / requiredItems.length) * 100);

  return {
    checklist,
    profileStrengthPercent
  };
}
