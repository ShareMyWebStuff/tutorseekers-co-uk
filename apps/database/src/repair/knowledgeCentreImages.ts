import { execute, query, type DbRow } from "@acme/db";

import { logInfo, logSuccess } from "../logger.js";

const BLOG_IMAGES_MEDIA_CATEGORY_ID = 12;
const BLOG_IMAGE_MEDIA_TYPE_ID = 130;

type RepairCandidateRow = DbRow & {
  mediaId?: unknown;
  userId?: unknown;
  hasHeaderVariant?: unknown;
  hasCardVariant?: unknown;
  hasContentUsage?: unknown;
  hasHeaderUsage?: unknown;
};

type RepairCandidate = {
  mediaId: number;
  userId: number;
  allowHeader: boolean;
  allowContent: boolean;
  reason: string;
};

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function toBooleanFlag(value: unknown): boolean {
  if (value === true || value === 1 || value === "1") {
    return true;
  }

  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }

  return false;
}

function inferImageProfile(row: RepairCandidateRow): RepairCandidate | null {
  const mediaId = toPositiveInteger(row.mediaId);
  const userId = toPositiveInteger(row.userId);
  if (!mediaId || !userId) {
    return null;
  }

  const hasHeaderVariant = toBooleanFlag(row.hasHeaderVariant);
  const hasCardVariant = toBooleanFlag(row.hasCardVariant);
  const hasContentUsage = toBooleanFlag(row.hasContentUsage);
  const hasHeaderUsage = toBooleanFlag(row.hasHeaderUsage);
  const hasFullHeaderVariants = hasHeaderVariant && hasCardVariant;

  const allowHeader = hasFullHeaderVariants || hasHeaderUsage;
  const allowContent = hasContentUsage || !hasFullHeaderVariants;

  let reason = "content-only fallback for image without header variants";
  if (allowHeader && allowContent) {
    reason = "used in blog content and has header variants";
  } else if (allowHeader) {
    reason = "has header variants or header usage";
  } else if (hasContentUsage) {
    reason = "used in blog content";
  }

  return {
    mediaId,
    userId,
    allowHeader,
    allowContent,
    reason
  };
}

async function loadRepairCandidates(): Promise<RepairCandidate[]> {
  const rows = await query<RepairCandidateRow>(
    `
      SELECT
        mp.mediaId,
        mp.userId,
        MAX(CASE WHEN iv.variantType = 'header' THEN 1 ELSE 0 END) AS hasHeaderVariant,
        MAX(CASE WHEN iv.variantType = 'card' THEN 1 ELSE 0 END) AS hasCardVariant,
        MAX(CASE WHEN iu.usageKind = 'C' THEN 1 ELSE 0 END) AS hasContentUsage,
        MAX(CASE WHEN iu.usageKind IN ('H', 'R') THEN 1 ELSE 0 END) AS hasHeaderUsage
      FROM user_media_profile mp
      LEFT JOIN knowledge_centre_image_profile ip
        ON ip.mediaId = mp.mediaId
      LEFT JOIN knowledge_centre_image_variant iv
        ON iv.mediaId = mp.mediaId
      LEFT JOIN knowledge_centre_image_usage iu
        ON iu.mediaId = mp.mediaId
      WHERE mp.mediaCatId = ?
        AND mp.mediaTypeId = ?
        AND ip.mediaId IS NULL
      GROUP BY mp.mediaId, mp.userId
      ORDER BY mp.mediaId ASC
    `,
    [BLOG_IMAGES_MEDIA_CATEGORY_ID, BLOG_IMAGE_MEDIA_TYPE_ID]
  );

  return rows
    .map((row) => inferImageProfile(row))
    .filter((value): value is RepairCandidate => Boolean(value));
}

export async function runRepairKnowledgeCentreImagesCommand(options: {
  apply: boolean;
}): Promise<void> {
  const candidates = await loadRepairCandidates();

  if (candidates.length === 0) {
    logSuccess("No orphan Knowledge Centre image profiles were found.");
    return;
  }

  logInfo(`Found ${candidates.length} orphan Knowledge Centre image record(s) missing profile metadata.`);

  for (const candidate of candidates) {
    logInfo(
      `mediaId=${candidate.mediaId} userId=${candidate.userId} allowHeader=${candidate.allowHeader ? 1 : 0} allowContent=${candidate.allowContent ? 1 : 0} (${candidate.reason})`
    );
  }

  if (!options.apply) {
    logInfo("Dry run only. Re-run with --apply to insert the missing knowledge_centre_image_profile rows.");
    return;
  }

  for (const candidate of candidates) {
    await execute(
      `
        INSERT INTO knowledge_centre_image_profile (
          mediaId,
          allowHeader,
          allowContent
        ) VALUES (?, ?, ?)
      `,
      [candidate.mediaId, candidate.allowHeader ? 1 : 0, candidate.allowContent ? 1 : 0]
    );
  }

  logSuccess(`Inserted ${candidates.length} missing Knowledge Centre image profile row(s).`);
}
