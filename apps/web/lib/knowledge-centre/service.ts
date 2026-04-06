import "server-only";

import { execute, getPool, query, type DbRow } from "@acme/db";
import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { getMemberAccountTypeLabel, getMemberRoleFlags } from "@/lib/member/account-type";
import {
  createMediaDownloadSignedUrl,
  resolveMediaBucketName
} from "@/lib/member/media-storage";
import { createMediaUploadRequest, deleteMediaById } from "@/lib/member/media-service";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import type { SessionMemberContext } from "@/lib/member/session-member";
import { getSubjectLevelsBySubjectId } from "@/lib/db/subjects";
import {
  collectKnowledgeContentImageIds,
  createEmptyKnowledgeContent,
  hydrateKnowledgeContentImageSources,
  parseKnowledgeContentJson,
  sanitizeKnowledgeContentForStorage,
  stringifyKnowledgeContent
} from "@/lib/knowledge-centre/content";
import {
  hasKnowledgeCentreSubscriberAccess,
  isKnowledgeCentreReviewer
} from "@/lib/knowledge-centre/access";
import {
  buildKnowledgeCentreImageVariantObjectKey,
  isKnowledgeCentreImageVariantType,
  knowledgeCentreImageVariantType,
  type KnowledgeCentreImageVariantType
} from "@/lib/knowledge-centre/image-variants";
import {
  getKnowledgeCentrePublicationStatusLabel,
  knowledgeCentreImagePurpose,
  knowledgeCentreImageUsageKind,
  knowledgeCentrePublicationStatus,
  knowledgeCentreSearchContentType,
  knowledgeCentreVisibility,
  type KnowledgeCentrePublicationStatus,
  type KnowledgeCentreVisibilityScope
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreImageSearchSchema,
  knowledgeCentreImageTagSchema,
  knowledgeCentreReplySchema,
  knowledgeCentreReviewSchema,
  knowledgeCentreSearchSchema
} from "@/lib/knowledge-centre/schema";
import {
  formatKnowledgeCentreDate,
  normalizeKnowledgeTag,
  parseKeywordSearchInput,
  uniqueKnowledgeTags
} from "@/lib/knowledge-centre/shared";
import { getSeededCourseHeaderImageUrl } from "@/lib/knowledge-centre/seeded-course-header-images";
import type {
  KnowledgeCentreBlogDetailData,
  KnowledgeCentreBlogEditorData,
  KnowledgeCentreBlogListItem,
  KnowledgeCentreBlogReview,
  KnowledgeCentreBlogShareMember,
  KnowledgeCentreCourseDetailData,
  KnowledgeCentreCourseEditorData,
  KnowledgeCentreCourseListItem,
  KnowledgeCentreCourseReview,
  KnowledgeCentreCourseSectionDraft,
  KnowledgeCentreCourseSummary,
  KnowledgeCentreImageLibraryItem,
  KnowledgeCentreLevelOption,
  KnowledgeCentreRichContent,
  KnowledgeCentreSearchCriteria,
  KnowledgeCentreSubjectSelection
} from "@/lib/knowledge-centre/types";
import { knowledgeCentreBlogRoute } from "@/lib/knowledge-centre/routes";
import { sendMailMessageForUser } from "@/lib/mail/service";
import { deleteObject, getPresignedGetUrl, getPresignedPutUrl } from "@/src/lib/uploads/presign";

type SubjectRow = DbRow & {
  subjectId?: unknown;
  subject?: unknown;
};

type BlogRow = DbRow & {
  blogId?: unknown;
  createdByUserId?: unknown;
  courseId?: unknown;
  courseSectionId?: unknown;
  subjectId?: unknown;
  subject?: unknown;
  headerImageMediaId?: unknown;
  effectiveHeaderImageMediaId?: unknown;
  title?: unknown;
  shortDescription?: unknown;
  contentJson?: unknown;
  visibilityScope?: unknown;
  publicationStatus?: unknown;
  courseSortOrder?: unknown;
  publishedAt?: unknown;
  averageRating?: unknown;
  numberOfRatings?: unknown;
  numberOfViews?: unknown;
  courseTitle?: unknown;
  sharedWithViewer?: unknown;
  imageUserId?: unknown;
  imageFileSuffix?: unknown;
  imageStatus?: unknown;
};

type CourseRow = DbRow & {
  courseId?: unknown;
  createdByUserId?: unknown;
  subjectId?: unknown;
  subject?: unknown;
  headerImageMediaId?: unknown;
  title?: unknown;
  shortDescription?: unknown;
  visibilityScope?: unknown;
  publicationStatus?: unknown;
  rejectionReason?: unknown;
  averageRating?: unknown;
  numberOfRatings?: unknown;
  numberOfViews?: unknown;
  numberOfBlogsContained?: unknown;
  imageUserId?: unknown;
  imageFileSuffix?: unknown;
  imageStatus?: unknown;
};

type CourseSectionRow = DbRow & {
  courseSectionId?: unknown;
  sectionTitle?: unknown;
  sortOrder?: unknown;
};

type TagRow = DbRow & {
  contentId?: unknown;
  tagValue?: unknown;
};

type LevelLabelRow = DbRow & {
  contentId?: unknown;
  levelItem?: unknown;
};

type ImageLibraryRow = DbRow & {
  mediaId?: unknown;
  userId?: unknown;
  fileSuffix?: unknown;
  status?: unknown;
};

type ImageVariantRow = DbRow & {
  mediaId?: unknown;
  variantType?: unknown;
  fileSuffix?: unknown;
  width?: unknown;
  height?: unknown;
};

type ImageProfileRow = DbRow & {
  mediaId?: unknown;
  allowHeader?: unknown;
  allowContent?: unknown;
};

type ReviewRow = DbRow & {
  reviewId?: unknown;
  reviewerUserId?: unknown;
  rating?: unknown;
  comment?: unknown;
  createdAt?: unknown;
  replyId?: unknown;
  repliedByUserId?: unknown;
  replyComment?: unknown;
  replyCreatedAt?: unknown;
  reviewerPreferredName?: unknown;
};

type BlogShareRow = DbRow & {
  blogId?: unknown;
  sharedUserId?: unknown;
  accountType?: unknown;
  preferredName?: unknown;
  firstname?: unknown;
  lastname?: unknown;
  name?: unknown;
  email?: unknown;
  town?: unknown;
};

type ViewerContext = {
  sessionMember: SessionMemberContext | null;
  viewerUserId: number | null;
  isAdmin: boolean;
  isTutor: boolean;
  hasSubscriberAccess: boolean;
};

type KnowledgeCentreImageVariantInfo = {
  variantType: KnowledgeCentreImageVariantType;
  fileSuffix: string;
  width: number;
  height: number;
};

export type KnowledgeCentreSearchPageData = {
  criteria: KnowledgeCentreSearchCriteria;
  selectedSubject: KnowledgeCentreSubjectSelection | null;
  levelOptions: KnowledgeCentreLevelOption[];
  keywordInput: string;
  blogResults: KnowledgeCentreBlogListItem[];
  courseResults: KnowledgeCentreCourseListItem[];
  canCreate: boolean;
  blogShareTargets: KnowledgeCentreBlogShareMember[];
};

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function toText(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function toNullableText(value: unknown): string | null {
  const text = toText(value).trim();
  return text.length > 0 ? text : null;
}

function getDisplayNameFromRow(row: {
  preferredName?: unknown;
  firstname?: unknown;
  lastname?: unknown;
  name?: unknown;
  userId?: unknown;
}): string {
  const preferredName = toNullableText(row.preferredName);
  if (preferredName) {
    return preferredName;
  }

  const fullName = [toNullableText(row.firstname), toNullableText(row.lastname)]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .trim();
  if (fullName.length > 0) {
    return fullName;
  }

  const name = toNullableText(row.name);
  if (name) {
    return name;
  }

  const userId = toPositiveInteger(row.userId);
  return userId ? `User ${userId}` : "User";
}

function getUserSubtitle(row: { email?: unknown; town?: unknown }): string | null {
  const town = toNullableText(row.town);
  const email = toNullableText(row.email);
  if (town && email) {
    return `${town} - ${email}`;
  }

  return town ?? email ?? null;
}

function toDateTimeString(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }

  return toNullableText(value);
}

function toBooleanFlag(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value > 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true" || normalized === "y";
  }

  return false;
}

function normalizeSearchValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value.find((item) => item.trim().length > 0)?.trim();
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  return undefined;
}

async function resolveViewerContext(
  sessionMember: SessionMemberContext | null
): Promise<ViewerContext> {
  const roleFlags = getMemberRoleFlags(sessionMember?.accountType);

  return {
    sessionMember,
    viewerUserId: sessionMember?.userId ?? null,
    isAdmin: roleFlags.isAdmin,
    isTutor: roleFlags.isTutor,
    hasSubscriberAccess: await hasKnowledgeCentreSubscriberAccess(sessionMember?.userId ?? null)
  };
}

async function getSubjectById(subjectId: number | null): Promise<KnowledgeCentreSubjectSelection | null> {
  if (!subjectId) {
    return null;
  }

  const rows = await query<SubjectRow>(
    "SELECT subjectId, subject FROM sub_subject WHERE subjectId = ? LIMIT 1",
    [subjectId]
  );
  const row = rows[0];
  const resolvedSubjectId = toPositiveInteger(row?.subjectId);
  const subject = toNullableText(row?.subject);
  return resolvedSubjectId && subject ? { subjectId: resolvedSubjectId, subject } : null;
}

async function getLevelOptionsForSubject(subjectId: number | null): Promise<KnowledgeCentreLevelOption[]> {
  if (!subjectId) {
    return [];
  }

  const data = await getSubjectLevelsBySubjectId(subjectId);
  if (!data) {
    return [];
  }

  return data.levels.flatMap((level) =>
    level.items.map((item) => ({
      subLevelId: item.levelItemId,
      levelItem: item.levelItemTitle,
      levelId: level.levelId,
      levelTitle: level.levelTitle,
      order: item.order
    }))
  );
}

function mapKnowledgeCentreShareMember(row: BlogShareRow): KnowledgeCentreBlogShareMember | null {
  const userId = toPositiveInteger(row.sharedUserId);
  if (!userId) {
    return null;
  }

  return {
    userId,
    label: getDisplayNameFromRow({ ...row, userId }),
    subtitle: getUserSubtitle(row),
    accountTypeLabel: getMemberAccountTypeLabel(row.accountType)
  };
}

async function getKnowledgeCentreBlogShareTargets(
  tutorUserId: number
): Promise<KnowledgeCentreBlogShareMember[]> {
  const rows = await query<BlogShareRow>(
    `
      SELECT
        participants.sharedUserId,
        u.accountType,
        u.name,
        details.preferredName,
        details.firstname,
        details.lastname,
        u.email,
        details.town
      FROM (
        SELECT requesterUserId AS sharedUserId
        FROM user_block_booking_request
        WHERE tutorUserId = ?
          AND bookingStatus = 'A'

        UNION

        SELECT studentUserId AS sharedUserId
        FROM user_block_booking_request
        WHERE tutorUserId = ?
          AND bookingStatus = 'A'
          AND studentUserId IS NOT NULL
      ) AS participants
      INNER JOIN user u ON u.userId = participants.sharedUserId
      LEFT JOIN user_details details ON details.userId = u.userId
      WHERE participants.sharedUserId IS NOT NULL
        AND participants.sharedUserId <> ?
      ORDER BY details.preferredName ASC, details.firstname ASC, details.lastname ASC, u.name ASC
    `,
    [tutorUserId, tutorUserId, tutorUserId]
  );

  return rows
    .map((row) => mapKnowledgeCentreShareMember(row))
    .filter((value): value is KnowledgeCentreBlogShareMember => value !== null);
}

async function getKnowledgeCentrePrivateShareMap(
  blogIds: number[]
): Promise<Map<number, KnowledgeCentreBlogShareMember[]>> {
  if (blogIds.length === 0) {
    return new Map();
  }

  const placeholders = blogIds.map(() => "?").join(", ");
  const rows = await query<BlogShareRow>(
    `
      SELECT
        share.blogId,
        share.sharedUserId,
        u.accountType,
        u.name,
        details.preferredName,
        details.firstname,
        details.lastname,
        u.email,
        details.town
      FROM knowledge_centre_blog_share share
      INNER JOIN user u ON u.userId = share.sharedUserId
      LEFT JOIN user_details details ON details.userId = u.userId
      WHERE share.blogId IN (${placeholders})
      ORDER BY share.blogId ASC, details.preferredName ASC, details.firstname ASC, details.lastname ASC, u.name ASC
    `,
    [...blogIds]
  );

  const mapped = new Map<number, KnowledgeCentreBlogShareMember[]>();

  for (const row of rows) {
    const blogId = toPositiveInteger(row.blogId);
    const member = mapKnowledgeCentreShareMember(row);
    if (!blogId || !member) {
      continue;
    }

    const current = mapped.get(blogId) ?? [];
    current.push(member);
    mapped.set(blogId, current);
  }

  return mapped;
}

async function hasKnowledgeCentrePrivateShare(
  blogId: number,
  viewerUserId: number | null
): Promise<boolean> {
  if (!viewerUserId) {
    return false;
  }

  const rows = await query<DbRow & { total?: unknown }>(
    `
      SELECT COUNT(*) AS total
      FROM knowledge_centre_blog_share
      WHERE blogId = ?
        AND sharedUserId = ?
    `,
    [blogId, viewerUserId]
  );

  return toNumber(rows[0]?.total) > 0;
}

function canReadKnowledgeContent(
  viewer: ViewerContext,
  values: {
    createdByUserId: number;
    visibilityScope: KnowledgeCentreVisibilityScope;
    publicationStatus: KnowledgeCentrePublicationStatus;
  },
  options?: {
    isSharedWithViewer?: boolean;
  }
): boolean {
  if (viewer.isAdmin) {
    return true;
  }

  if (viewer.viewerUserId !== null && viewer.viewerUserId === values.createdByUserId) {
    return true;
  }

  if (values.publicationStatus !== knowledgeCentrePublicationStatus.APPROVED) {
    return false;
  }

  if (values.visibilityScope === knowledgeCentreVisibility.PUBLIC) {
    return true;
  }

  if (values.visibilityScope === knowledgeCentreVisibility.PRIVATE) {
    return options?.isSharedWithViewer ?? false;
  }

  return viewer.hasSubscriberAccess;
}

async function buildKnowledgeImagePreviewUrl(params: {
  mediaId: number | null;
  mediaUserId: number | null;
  fileSuffix: string | null;
  status: string | null;
  viewer: ViewerContext;
  contentOwnerUserId: number;
}): Promise<string | null> {
  if (!params.mediaId || !params.mediaUserId || !params.fileSuffix) {
    return null;
  }

  const isApproved = params.status === "V";
  const canUseUnapproved =
    params.viewer.isAdmin ||
    (params.viewer.viewerUserId !== null && params.viewer.viewerUserId === params.contentOwnerUserId);

  if (!isApproved && !canUseUnapproved) {
    return null;
  }

  try {
    return await createMediaDownloadSignedUrl({
      mediaCatId: mediaCategory.BLOG_IMAGES,
      userId: params.mediaUserId,
      mediaTypeId: mediaType.BLOG_IMAGE,
      mediaId: params.mediaId,
      fileSuffix: params.fileSuffix
    });
  } catch {
    return null;
  }
}

async function getKnowledgeCentreImageVariantMap(
  mediaIds: number[]
): Promise<Map<number, Partial<Record<KnowledgeCentreImageVariantType, KnowledgeCentreImageVariantInfo>>>> {
  if (mediaIds.length === 0) {
    return new Map();
  }

  const placeholders = mediaIds.map(() => "?").join(", ");
  const rows = await query<ImageVariantRow>(
    `
      SELECT mediaId, variantType, fileSuffix, width, height
      FROM knowledge_centre_image_variant
      WHERE mediaId IN (${placeholders})
    `,
    [...mediaIds]
  );

  const result = new Map<
    number,
    Partial<Record<KnowledgeCentreImageVariantType, KnowledgeCentreImageVariantInfo>>
  >();

  for (const row of rows) {
    const mediaId = toPositiveInteger(row.mediaId);
    const variantType = isKnowledgeCentreImageVariantType(row.variantType) ? row.variantType : null;
    const fileSuffix = toNullableText(row.fileSuffix);
    if (!mediaId || !variantType || !fileSuffix) {
      continue;
    }

    const existing = result.get(mediaId) ?? {};
    existing[variantType] = {
      variantType,
      fileSuffix,
      width: toPositiveInteger(row.width) ?? 0,
      height: toPositiveInteger(row.height) ?? 0
    };
    result.set(mediaId, existing);
  }

  return result;
}

async function createKnowledgeCentreImageVariantUploadSignedUrl(params: {
  mediaId: number;
  userId: number;
  variantType: KnowledgeCentreImageVariantType;
  fileSuffix: string;
  contentType: string;
  expiresInSeconds?: number;
}): Promise<{ bucket: string; key: string; uploadUrl: string }> {
  const bucket = resolveMediaBucketName(mediaCategory.BLOG_IMAGES);
  const key = buildKnowledgeCentreImageVariantObjectKey({
    userId: params.userId,
    mediaId: params.mediaId,
    variantType: params.variantType,
    fileSuffix: params.fileSuffix
  });

  return {
    bucket,
    key,
    uploadUrl: await getPresignedPutUrl(
      bucket,
      key,
      params.contentType,
      params.expiresInSeconds ?? 900
    )
  };
}

async function createKnowledgeCentreImageVariantDownloadSignedUrl(params: {
  mediaId: number;
  userId: number;
  variantType: KnowledgeCentreImageVariantType;
  fileSuffix: string;
  expiresInSeconds?: number;
}): Promise<string> {
  const bucket = resolveMediaBucketName(mediaCategory.BLOG_IMAGES);
  const key = buildKnowledgeCentreImageVariantObjectKey({
    userId: params.userId,
    mediaId: params.mediaId,
    variantType: params.variantType,
    fileSuffix: params.fileSuffix
  });

  return getPresignedGetUrl(bucket, key, params.expiresInSeconds ?? 900);
}

async function deleteKnowledgeCentreImageVariantObject(params: {
  mediaId: number;
  userId: number;
  variantType: KnowledgeCentreImageVariantType;
  fileSuffix: string;
}): Promise<void> {
  const bucket = resolveMediaBucketName(mediaCategory.BLOG_IMAGES);
  const key = buildKnowledgeCentreImageVariantObjectKey({
    userId: params.userId,
    mediaId: params.mediaId,
    variantType: params.variantType,
    fileSuffix: params.fileSuffix
  });

  await deleteObject(bucket, key);
}

async function buildKnowledgeImageVariantPreviewUrl(params: {
  mediaId: number | null;
  mediaUserId: number | null;
  status: string | null;
  viewer: ViewerContext;
  contentOwnerUserId: number;
  variant: KnowledgeCentreImageVariantInfo | null;
  fallbackFileSuffix: string | null;
}): Promise<string | null> {
  if (!params.mediaId || !params.mediaUserId) {
    return null;
  }

  const isApproved = params.status === "V";
  const canUseUnapproved =
    params.viewer.isAdmin ||
    (params.viewer.viewerUserId !== null && params.viewer.viewerUserId === params.contentOwnerUserId);

  if (!isApproved && !canUseUnapproved) {
    return null;
  }

  if (params.variant) {
    try {
      return await createKnowledgeCentreImageVariantDownloadSignedUrl({
        mediaId: params.mediaId,
        userId: params.mediaUserId,
        variantType: params.variant.variantType,
        fileSuffix: params.variant.fileSuffix
      });
    } catch {
      return buildKnowledgeImagePreviewUrl({
        mediaId: params.mediaId,
        mediaUserId: params.mediaUserId,
        fileSuffix: params.fallbackFileSuffix,
        status: params.status,
        viewer: params.viewer,
        contentOwnerUserId: params.contentOwnerUserId
      });
    }
  }

  return buildKnowledgeImagePreviewUrl({
    mediaId: params.mediaId,
    mediaUserId: params.mediaUserId,
    fileSuffix: params.fallbackFileSuffix,
    status: params.status,
    viewer: params.viewer,
    contentOwnerUserId: params.contentOwnerUserId
  });
}

async function resolveKnowledgeHeaderImageUrl(params: {
  mediaId: number | null;
  mediaUserId: number | null;
  status: string | null;
  viewer: ViewerContext;
  contentOwnerUserId: number;
  variant: KnowledgeCentreImageVariantInfo | null;
  fallbackFileSuffix: string | null;
  seededCourseTitle?: string | null;
}): Promise<string | null> {
  const uploadedImageUrl = await buildKnowledgeImageVariantPreviewUrl(params);
  return uploadedImageUrl ?? getSeededCourseHeaderImageUrl(params.seededCourseTitle ?? null);
}

async function getBlogTagsByIds(blogIds: number[]): Promise<Map<number, string[]>> {
  if (blogIds.length === 0) {
    return new Map();
  }

  const placeholders = blogIds.map(() => "?").join(", ");
  const rows = await query<TagRow>(
    `
      SELECT blogId AS contentId, tagValue
      FROM knowledge_centre_blog_tag
      WHERE blogId IN (${placeholders})
      ORDER BY tagValue ASC
    `,
    [...blogIds]
  );

  const result = new Map<number, string[]>();
  for (const row of rows) {
    const blogId = toPositiveInteger(row.contentId);
    const tagValue = toNullableText(row.tagValue);
    if (!blogId || !tagValue) {
      continue;
    }

    const existing = result.get(blogId) ?? [];
    existing.push(tagValue);
    result.set(blogId, existing);
  }

  return result;
}

async function getCourseTagsByIds(courseIds: number[]): Promise<Map<number, string[]>> {
  if (courseIds.length === 0) {
    return new Map();
  }

  const placeholders = courseIds.map(() => "?").join(", ");
  const rows = await query<TagRow>(
    `
      SELECT courseId AS contentId, tagValue
      FROM knowledge_centre_course_tag
      WHERE courseId IN (${placeholders})
      ORDER BY tagValue ASC
    `,
    [...courseIds]
  );

  const result = new Map<number, string[]>();
  for (const row of rows) {
    const courseId = toPositiveInteger(row.contentId);
    const tagValue = toNullableText(row.tagValue);
    if (!courseId || !tagValue) {
      continue;
    }

    const existing = result.get(courseId) ?? [];
    existing.push(tagValue);
    result.set(courseId, existing);
  }

  return result;
}

async function getBlogLevelLabelsByIds(blogIds: number[]): Promise<Map<number, string[]>> {
  if (blogIds.length === 0) {
    return new Map();
  }

  const placeholders = blogIds.map(() => "?").join(", ");
  const rows = await query<LevelLabelRow>(
    `
      SELECT bl.blogId AS contentId, sli.levelItem
      FROM knowledge_centre_blog_level bl
      INNER JOIN sub_level_item sli ON sli.subLevelId = bl.subLevelId
      WHERE bl.blogId IN (${placeholders})
      ORDER BY sli.orderAsc ASC, sli.levelItem ASC
    `,
    [...blogIds]
  );

  const result = new Map<number, string[]>();
  for (const row of rows) {
    const blogId = toPositiveInteger(row.contentId);
    const levelItem = toNullableText(row.levelItem);
    if (!blogId || !levelItem) {
      continue;
    }

    const existing = result.get(blogId) ?? [];
    existing.push(levelItem);
    result.set(blogId, existing);
  }

  return result;
}

async function getCourseLevelLabelsByIds(courseIds: number[]): Promise<Map<number, string[]>> {
  if (courseIds.length === 0) {
    return new Map();
  }

  const placeholders = courseIds.map(() => "?").join(", ");
  const rows = await query<LevelLabelRow>(
    `
      SELECT cl.courseId AS contentId, sli.levelItem
      FROM knowledge_centre_course_level cl
      INNER JOIN sub_level_item sli ON sli.subLevelId = cl.subLevelId
      WHERE cl.courseId IN (${placeholders})
      ORDER BY sli.orderAsc ASC, sli.levelItem ASC
    `,
    [...courseIds]
  );

  const result = new Map<number, string[]>();
  for (const row of rows) {
    const courseId = toPositiveInteger(row.contentId);
    const levelItem = toNullableText(row.levelItem);
    if (!courseId || !levelItem) {
      continue;
    }

    const existing = result.get(courseId) ?? [];
    existing.push(levelItem);
    result.set(courseId, existing);
  }

  return result;
}

async function hydrateKnowledgeContent(params: {
  content: KnowledgeCentreRichContent;
  viewer: ViewerContext;
  contentOwnerUserId: number;
}): Promise<KnowledgeCentreRichContent> {
  const imageIds = collectKnowledgeContentImageIds(params.content);

  if (imageIds.length === 0) {
    return params.content;
  }

  const placeholders = imageIds.map(() => "?").join(", ");
  const rows = await query<ImageLibraryRow>(
    `
      SELECT mediaId, userId, fileSuffix, status
      FROM user_media_profile
      WHERE mediaId IN (${placeholders})
        AND mediaCatId = ?
        AND mediaTypeId = ?
    `,
    [...imageIds, mediaCategory.BLOG_IMAGES, mediaType.BLOG_IMAGE]
  );

  const previewUrlByMediaId = new Map<number, string | null>();
  await Promise.all(
    rows.map(async (row) => {
      const mediaId = toPositiveInteger(row.mediaId);
      if (!mediaId) {
        return;
      }

      previewUrlByMediaId.set(
        mediaId,
        await buildKnowledgeImagePreviewUrl({
          mediaId,
          mediaUserId: toPositiveInteger(row.userId),
          fileSuffix: toNullableText(row.fileSuffix),
          status: toNullableText(row.status),
          viewer: params.viewer,
          contentOwnerUserId: params.contentOwnerUserId
        })
      );
    })
  );

  return hydrateKnowledgeContentImageSources(params.content, previewUrlByMediaId);
}

function mapSearchCriteria(rawSearchParams: Record<string, string | string[] | undefined>): {
  criteria: KnowledgeCentreSearchCriteria;
  keywordInput: string;
} {
  const contentType =
    normalizeSearchValue(rawSearchParams.contentType) ?? knowledgeCentreSearchContentType.BLOGS;
  const subjectId = toPositiveInteger(normalizeSearchValue(rawSearchParams.subjectId));
  const levelId = toPositiveInteger(normalizeSearchValue(rawSearchParams.levelId));
  const keywordInput = normalizeSearchValue(rawSearchParams.keywords) ?? "";
  const parsed = knowledgeCentreSearchSchema.parse({
    contentType,
    subjectId,
    levelId,
    keywords: parseKeywordSearchInput(keywordInput)
  });

  return { criteria: parsed, keywordInput };
}

async function getKnowledgeCentreSearchRows(
  criteria: KnowledgeCentreSearchCriteria,
  viewer: ViewerContext
): Promise<KnowledgeCentreBlogListItem[]> {
  const params: Array<number | string> = [];
  const where: string[] = [];

  if (criteria.subjectId) {
    where.push("b.subjectId = ?");
    params.push(criteria.subjectId);
  }

  if (criteria.levelId) {
    where.push(
      "EXISTS (SELECT 1 FROM knowledge_centre_blog_level bl2 WHERE bl2.blogId = b.blogId AND bl2.subLevelId = ?)"
    );
    params.push(criteria.levelId);
  }

  if (criteria.keywords.length > 0) {
    const keywordWhere: string[] = [];
    for (const keyword of criteria.keywords) {
      keywordWhere.push(
        "EXISTS (SELECT 1 FROM knowledge_centre_blog_tag bt2 WHERE bt2.blogId = b.blogId AND bt2.tagNormalized LIKE ?)"
      );
      params.push(`%${normalizeKnowledgeTag(keyword)}%`);
    }

    where.push(`(${keywordWhere.join(" OR ")})`);
  }

  if (viewer.isAdmin) {
    where.push("1 = 1");
  } else {
    const visibilityWhere: string[] = [
      "(b.publicationStatus = 'A' AND (b.visibilityScope = 'P'" +
        (viewer.hasSubscriberAccess ? " OR b.visibilityScope = 'S'" : "") +
        (viewer.viewerUserId
          ? " OR (b.visibilityScope = 'R' AND EXISTS (SELECT 1 FROM knowledge_centre_blog_share share WHERE share.blogId = b.blogId AND share.sharedUserId = ?))"
          : "") +
        "))"
    ];

    if (viewer.viewerUserId) {
      params.push(viewer.viewerUserId);
    }

    if (viewer.viewerUserId) {
      visibilityWhere.push("b.createdByUserId = ?");
      params.push(viewer.viewerUserId);
    }

    where.push(`(${visibilityWhere.join(" OR ")})`);
  }

  const rows = await query<BlogRow>(
    `
      SELECT
        b.blogId,
        b.createdByUserId,
        b.courseId,
        b.subjectId,
        ss.subject,
        CASE
          WHEN b.courseId IS NULL THEN b.headerImageMediaId
          ELSE c.headerImageMediaId
        END AS effectiveHeaderImageMediaId,
        b.title,
        b.shortDescription,
        b.visibilityScope,
        b.publicationStatus,
        c.title AS courseTitle,
        img.userId AS imageUserId,
        img.fileSuffix AS imageFileSuffix,
        img.status AS imageStatus
      FROM knowledge_centre_blog b
      INNER JOIN sub_subject ss ON ss.subjectId = b.subjectId
      LEFT JOIN knowledge_centre_course c ON c.courseId = b.courseId
      LEFT JOIN user_media_profile img
        ON img.mediaId = CASE
          WHEN b.courseId IS NULL THEN b.headerImageMediaId
          ELSE c.headerImageMediaId
        END
      ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY
        CASE WHEN b.createdByUserId = ? THEN 0 ELSE 1 END,
        CASE WHEN b.publicationStatus = 'A' THEN 0 ELSE 1 END,
        b.updatedAt DESC,
        b.blogId DESC
      LIMIT 60
    `,
    [...params, viewer.viewerUserId ?? 0]
  );

  const blogIds = rows
    .map((row) => toPositiveInteger(row.blogId))
    .filter((value): value is number => Boolean(value));
  const effectiveHeaderMediaIds = rows
    .map((row) => toPositiveInteger(row.effectiveHeaderImageMediaId))
    .filter((value): value is number => Boolean(value));
  const [tagsByBlogId, levelsByBlogId] = await Promise.all([
    getBlogTagsByIds(blogIds),
    getBlogLevelLabelsByIds(blogIds)
  ]);
  const variantsByMediaId = await getKnowledgeCentreImageVariantMap(effectiveHeaderMediaIds);
  const privateShareMap =
    viewer.isTutor && viewer.viewerUserId
      ? await getKnowledgeCentrePrivateShareMap(
          rows
            .filter(
              (row) =>
                toPositiveInteger(row.createdByUserId) === viewer.viewerUserId &&
                toNullableText(row.visibilityScope) === knowledgeCentreVisibility.PRIVATE
            )
            .map((row) => toPositiveInteger(row.blogId))
            .filter((value): value is number => Boolean(value))
        )
      : new Map<number, KnowledgeCentreBlogShareMember[]>();

  return Promise.all(
    rows.map(async (row) => {
      const blogId = toPositiveInteger(row.blogId) ?? 0;
      const createdByUserId = toPositiveInteger(row.createdByUserId) ?? 0;
      const visibilityScope =
        (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
        knowledgeCentreVisibility.PUBLIC;
      const publicationStatus =
        (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
        knowledgeCentrePublicationStatus.DRAFT;
      const isSharedWithViewer =
        visibilityScope === knowledgeCentreVisibility.PRIVATE &&
        viewer.viewerUserId !== null &&
        viewer.viewerUserId !== createdByUserId &&
        !viewer.isAdmin;

      const seededCourseTitle = toNullableText(row.courseTitle);

      return {
        blogId,
        title: toText(row.title),
        shortDescription: toText(row.shortDescription),
        visibilityScope,
        publicationStatus,
        tags: tagsByBlogId.get(blogId) ?? [],
        levels: levelsByBlogId.get(blogId) ?? [],
        subjectLabel: toText(row.subject),
        headerImageUrl: await resolveKnowledgeHeaderImageUrl({
          mediaId: toPositiveInteger(row.effectiveHeaderImageMediaId),
          mediaUserId: toPositiveInteger(row.imageUserId),
          status: toNullableText(row.imageStatus),
          viewer,
          contentOwnerUserId: createdByUserId,
          variant:
            variantsByMediaId.get(toPositiveInteger(row.effectiveHeaderImageMediaId) ?? 0)?.[
              knowledgeCentreImageVariantType.HEADER
            ] ?? null,
          fallbackFileSuffix: toNullableText(row.imageFileSuffix),
          seededCourseTitle
        }),
        cardImageUrl: await resolveKnowledgeHeaderImageUrl({
          mediaId: toPositiveInteger(row.effectiveHeaderImageMediaId),
          mediaUserId: toPositiveInteger(row.imageUserId),
          status: toNullableText(row.imageStatus),
          viewer,
          contentOwnerUserId: createdByUserId,
          variant:
            variantsByMediaId.get(toPositiveInteger(row.effectiveHeaderImageMediaId) ?? 0)?.[
              knowledgeCentreImageVariantType.CARD
            ] ?? null,
          fallbackFileSuffix: toNullableText(row.imageFileSuffix),
          seededCourseTitle
        }),
        course:
          toPositiveInteger(row.courseId) && toNullableText(row.courseTitle)
            ? {
                courseId: toPositiveInteger(row.courseId) ?? 0,
                title: toText(row.courseTitle)
              }
            : null,
        canView: canReadKnowledgeContent(viewer, {
          createdByUserId,
          visibilityScope,
          publicationStatus
        }, { isSharedWithViewer }),
        canEdit:
          viewer.isAdmin || (viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId),
        canManageSharing:
          viewer.isTutor && viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId,
        createdByCurrentUser:
          viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId,
        activePrivateShares: privateShareMap.get(blogId) ?? []
      };
    })
  );
}

async function getKnowledgeCentreCourseSearchRows(
  criteria: KnowledgeCentreSearchCriteria,
  viewer: ViewerContext
): Promise<KnowledgeCentreCourseListItem[]> {
  const params: Array<number | string> = [];
  const where: string[] = [];

  if (criteria.subjectId) {
    where.push("c.subjectId = ?");
    params.push(criteria.subjectId);
  }

  if (criteria.levelId) {
    where.push(
      "EXISTS (SELECT 1 FROM knowledge_centre_course_level cl2 WHERE cl2.courseId = c.courseId AND cl2.subLevelId = ?)"
    );
    params.push(criteria.levelId);
  }

  if (criteria.keywords.length > 0) {
    const keywordWhere: string[] = [];
    for (const keyword of criteria.keywords) {
      keywordWhere.push(
        "EXISTS (SELECT 1 FROM knowledge_centre_course_tag ct2 WHERE ct2.courseId = c.courseId AND ct2.tagNormalized LIKE ?)"
      );
      params.push(`%${normalizeKnowledgeTag(keyword)}%`);
    }

    where.push(`(${keywordWhere.join(" OR ")})`);
  }

  if (viewer.isAdmin) {
    where.push("1 = 1");
  } else {
    const visibilityWhere: string[] = [
      "(c.publicationStatus = 'A' AND (c.visibilityScope = 'P'" +
        (viewer.hasSubscriberAccess ? " OR c.visibilityScope = 'S'" : "") +
        "))"
    ];

    if (viewer.viewerUserId) {
      visibilityWhere.push("c.createdByUserId = ?");
      params.push(viewer.viewerUserId);
    }

    where.push(`(${visibilityWhere.join(" OR ")})`);
  }

  const rows = await query<CourseRow>(
    `
      SELECT
        c.courseId,
        c.createdByUserId,
        c.subjectId,
        ss.subject,
        c.headerImageMediaId,
        c.title,
        c.shortDescription,
        c.visibilityScope,
        c.publicationStatus,
        c.numberOfBlogsContained,
        img.userId AS imageUserId,
        img.fileSuffix AS imageFileSuffix,
        img.status AS imageStatus
      FROM knowledge_centre_course c
      INNER JOIN sub_subject ss ON ss.subjectId = c.subjectId
      LEFT JOIN user_media_profile img ON img.mediaId = c.headerImageMediaId
      ${where.length > 0 ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY
        CASE WHEN c.createdByUserId = ? THEN 0 ELSE 1 END,
        CASE WHEN c.publicationStatus = 'A' THEN 0 ELSE 1 END,
        c.updatedAt DESC,
        c.courseId DESC
      LIMIT 60
    `,
    [...params, viewer.viewerUserId ?? 0]
  );

  const courseIds = rows
    .map((row) => toPositiveInteger(row.courseId))
    .filter((value): value is number => Boolean(value));
  const headerMediaIds = rows
    .map((row) => toPositiveInteger(row.headerImageMediaId))
    .filter((value): value is number => Boolean(value));
  const [tagsByCourseId, levelsByCourseId, variantsByMediaId] = await Promise.all([
    getCourseTagsByIds(courseIds),
    getCourseLevelLabelsByIds(courseIds),
    getKnowledgeCentreImageVariantMap(headerMediaIds)
  ]);

  return Promise.all(
    rows.map(async (row) => {
      const courseId = toPositiveInteger(row.courseId) ?? 0;
      const createdByUserId = toPositiveInteger(row.createdByUserId) ?? 0;
      const visibilityScope =
        (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
        knowledgeCentreVisibility.PUBLIC;
      const publicationStatus =
        (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
        knowledgeCentrePublicationStatus.DRAFT;
      const headerImageMediaId = toPositiveInteger(row.headerImageMediaId);

      const seededCourseTitle = toText(row.title);

      return {
        courseId,
        title: toText(row.title),
        shortDescription: toText(row.shortDescription),
        visibilityScope,
        publicationStatus,
        tags: tagsByCourseId.get(courseId) ?? [],
        levels: levelsByCourseId.get(courseId) ?? [],
        subjectLabel: toText(row.subject),
        headerImageUrl: await resolveKnowledgeHeaderImageUrl({
          mediaId: headerImageMediaId,
          mediaUserId: toPositiveInteger(row.imageUserId),
          status: toNullableText(row.imageStatus),
          viewer,
          contentOwnerUserId: createdByUserId,
          variant:
            variantsByMediaId.get(headerImageMediaId ?? 0)?.[
              knowledgeCentreImageVariantType.HEADER
            ] ?? null,
          fallbackFileSuffix: toNullableText(row.imageFileSuffix),
          seededCourseTitle
        }),
        numberOfBlogsContained: toPositiveInteger(row.numberOfBlogsContained) ?? 0,
        canView: canReadKnowledgeContent(viewer, {
          createdByUserId,
          visibilityScope,
          publicationStatus
        }),
        canEdit:
          viewer.isAdmin || (viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId),
        createdByCurrentUser:
          viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId
      };
    })
  );
}

export async function getKnowledgeCentreSearchPageData(
  rawSearchParams: Record<string, string | string[] | undefined>,
  sessionMember: SessionMemberContext | null
): Promise<KnowledgeCentreSearchPageData> {
  const viewer = await resolveViewerContext(sessionMember);
  const parsed = mapSearchCriteria(rawSearchParams);
  const selectedSubject = await getSubjectById(parsed.criteria.subjectId);
  const levelOptions = await getLevelOptionsForSubject(selectedSubject?.subjectId ?? null);
  const validLevelIds = new Set(levelOptions.map((option) => option.subLevelId));
  const criteria = {
    ...parsed.criteria,
    levelId:
      parsed.criteria.levelId && validLevelIds.has(parsed.criteria.levelId)
        ? parsed.criteria.levelId
        : null
  };
  const blogResults =
    criteria.contentType === knowledgeCentreSearchContentType.BLOGS
      ? await getKnowledgeCentreSearchRows(criteria, viewer)
      : [];
  const courseResults =
    criteria.contentType === knowledgeCentreSearchContentType.COURSES
      ? await getKnowledgeCentreCourseSearchRows(criteria, viewer)
      : [];

  return {
    criteria,
    selectedSubject,
    levelOptions,
    keywordInput: parsed.keywordInput,
    blogResults,
    courseResults,
    canCreate: Boolean(sessionMember?.userId),
    blogShareTargets:
      viewer.isTutor && viewer.viewerUserId
        ? await getKnowledgeCentreBlogShareTargets(viewer.viewerUserId)
        : []
  };
}

export async function searchKnowledgeCentreImages(
  input: unknown,
  sessionMember: SessionMemberContext
): Promise<KnowledgeCentreImageLibraryItem[]> {
  const parsed = knowledgeCentreImageSearchSchema.parse(input);
  const viewer = await resolveViewerContext(sessionMember);
  const params: Array<number | string> = [
    mediaCategory.BLOG_IMAGES,
    mediaType.BLOG_IMAGE,
    sessionMember.userId
  ];
  const where = ["mp.mediaCatId = ?", "mp.mediaTypeId = ?", "mp.userId = ?"];

  if (parsed.keywords.length > 0) {
    for (const keyword of parsed.keywords) {
      where.push(
        "EXISTS (SELECT 1 FROM knowledge_centre_image_tag it WHERE it.mediaId = mp.mediaId AND it.tagNormalized LIKE ?)"
      );
      params.push(`%${normalizeKnowledgeTag(keyword)}%`);
    }
  }

  const rows = await query<ImageLibraryRow>(
    `
      SELECT mp.mediaId, mp.userId, mp.fileSuffix, mp.status
      FROM user_media_profile mp
      WHERE ${where.join(" AND ")}
      ORDER BY
        CASE WHEN mp.userId = ? THEN 0 ELSE 1 END,
        CASE WHEN mp.status = 'V' THEN 0 ELSE 1 END,
        mp.mediaId DESC
      LIMIT 80
    `,
    [...params, sessionMember.userId]
  );

  const mediaIds = rows
    .map((row) => toPositiveInteger(row.mediaId))
    .filter((value): value is number => Boolean(value));

  const tagsByMediaId = new Map<number, string[]>();
  if (mediaIds.length > 0) {
    const placeholders = mediaIds.map(() => "?").join(", ");
    const tagRows = await query<DbRow & { mediaId?: unknown; tagValue?: unknown }>(
      `
        SELECT mediaId, tagValue
        FROM knowledge_centre_image_tag
        WHERE mediaId IN (${placeholders})
        ORDER BY tagValue ASC
      `,
      [...mediaIds]
    );

    for (const tagRow of tagRows) {
      const mediaId = toPositiveInteger(tagRow.mediaId);
      const tagValue = toNullableText(tagRow.tagValue);
      if (!mediaId || !tagValue) {
        continue;
      }

      const existing = tagsByMediaId.get(mediaId) ?? [];
      existing.push(tagValue);
      tagsByMediaId.set(mediaId, existing);
    }
  }

  const variantsByMediaId = await getKnowledgeCentreImageVariantMap(mediaIds);
  const imageProfileByMediaId = new Map<number, { allowHeader: boolean; allowContent: boolean }>();

  if (mediaIds.length > 0) {
    const placeholders = mediaIds.map(() => "?").join(", ");
    const profileRows = await query<ImageProfileRow>(
      `
        SELECT mediaId, allowHeader, allowContent
        FROM knowledge_centre_image_profile
        WHERE mediaId IN (${placeholders})
      `,
      [...mediaIds]
    );

    for (const row of profileRows) {
      const mediaId = toPositiveInteger(row.mediaId);
      if (!mediaId) {
        continue;
      }

      imageProfileByMediaId.set(mediaId, {
        allowHeader: toBooleanFlag(row.allowHeader),
        allowContent: toBooleanFlag(row.allowContent)
      });
    }
  }

  const allItems = await Promise.all(
    rows.map(async (row) => {
      const mediaId = toPositiveInteger(row.mediaId) ?? 0;
      const uploaderUserId = toPositiveInteger(row.userId) ?? 0;
      let previewUrl: string | null = null;

      try {
        previewUrl = await createMediaDownloadSignedUrl({
          mediaCatId: mediaCategory.BLOG_IMAGES,
          userId: uploaderUserId,
          mediaTypeId: mediaType.BLOG_IMAGE,
          mediaId,
          fileSuffix: toText(row.fileSuffix)
        });
      } catch {
        previewUrl = null;
      }

      const status = toText(row.status);
      const variantInfo = variantsByMediaId.get(mediaId) ?? {};
      const explicitProfile = imageProfileByMediaId.get(mediaId) ?? null;
      const fallbackProfile = explicitProfile ?? {
        allowHeader:
          Boolean(variantInfo[knowledgeCentreImageVariantType.HEADER]) &&
          Boolean(variantInfo[knowledgeCentreImageVariantType.CARD]),
        allowContent: false
      };

      return {
        mediaId,
        uploaderUserId,
        fileSuffix: toText(row.fileSuffix),
        status,
        previewUrl,
        headerPreviewUrl: await buildKnowledgeImageVariantPreviewUrl({
          mediaId,
          mediaUserId: uploaderUserId,
          status,
          viewer,
          contentOwnerUserId: uploaderUserId,
          variant: variantInfo[knowledgeCentreImageVariantType.HEADER] ?? null,
          fallbackFileSuffix: toText(row.fileSuffix)
        }),
        cardPreviewUrl: await buildKnowledgeImageVariantPreviewUrl({
          mediaId,
          mediaUserId: uploaderUserId,
          status,
          viewer,
          contentOwnerUserId: uploaderUserId,
          variant: variantInfo[knowledgeCentreImageVariantType.CARD] ?? null,
          fallbackFileSuffix: toText(row.fileSuffix)
        }),
        tags: tagsByMediaId.get(mediaId) ?? [],
        isApproved: status === "V",
        isOwnedByCurrentUser: uploaderUserId === sessionMember.userId,
        allowHeader: fallbackProfile.allowHeader,
        allowContent: fallbackProfile.allowContent
      };
    })
  );

  return allItems.filter((item) => {
    if (parsed.purpose === knowledgeCentreImagePurpose.HEADER) {
      return item.allowHeader;
    }

    if (parsed.purpose === knowledgeCentreImagePurpose.CONTENT) {
      return item.allowContent;
    }

    return true;
  });
}

export async function saveKnowledgeCentreImageTags(
  input: unknown,
  sessionMember: SessionMemberContext
): Promise<void> {
  const parsed = knowledgeCentreImageTagSchema.parse(input);
  const viewer = await resolveViewerContext(sessionMember);
  const rows = await query<ImageLibraryRow>(
    `
      SELECT mediaId, userId
      FROM user_media_profile
      WHERE mediaId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
      LIMIT 1
    `,
    [parsed.mediaId, mediaCategory.BLOG_IMAGES, mediaType.BLOG_IMAGE]
  );

  const ownerUserId = toPositiveInteger(rows[0]?.userId);
  if (!ownerUserId) {
    throw new Error("Blog image could not be found.");
  }

  if (!viewer.isAdmin && ownerUserId !== sessionMember.userId) {
    throw new Error("You can only update tags for your own images.");
  }

  const allTags = uniqueKnowledgeTags(parsed.tags);
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute("DELETE FROM knowledge_centre_image_tag WHERE mediaId = ?", [parsed.mediaId]);

    for (const tag of allTags) {
      await connection.execute(
        `
          INSERT INTO knowledge_centre_image_tag (mediaId, userId, tagValue, tagNormalized)
          VALUES (?, ?, ?, ?)
        `,
        [parsed.mediaId, ownerUserId, tag, normalizeKnowledgeTag(tag)]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function requestKnowledgeCentreImageUpload(
  params: {
    allowHeader: boolean;
    allowContent: boolean;
    original: {
      fileSuffix: string;
      contentType: string;
    };
    variants: Array<{
      variantType: KnowledgeCentreImageVariantType;
      fileSuffix: string;
      contentType: string;
      width: number;
      height: number;
    }>;
  },
  sessionMember: SessionMemberContext
): Promise<{
  mediaId: number;
  slotNo: number;
  original: {
    bucket: string;
    key: string;
    uploadUrl: string;
  };
  variants: Partial<
    Record<
      KnowledgeCentreImageVariantType,
      {
        bucket: string;
        key: string;
        uploadUrl: string;
        width: number;
        height: number;
      }
    >
  >;
}> {
  const created = await createMediaUploadRequest({
    userId: sessionMember.userId,
    mediaCatId: mediaCategory.BLOG_IMAGES,
    mediaTypeId: mediaType.BLOG_IMAGE,
    fileSuffix: params.original.fileSuffix,
    contentType: params.original.contentType
  });

  try {
    await execute(
      `
        INSERT INTO knowledge_centre_image_profile (
          mediaId,
          allowHeader,
          allowContent
        ) VALUES (?, ?, ?)
      `,
      [created.mediaId, params.allowHeader ? 1 : 0, params.allowContent ? 1 : 0]
    );

    const variantUploads: Partial<
      Record<
        KnowledgeCentreImageVariantType,
        {
          bucket: string;
          key: string;
          uploadUrl: string;
          width: number;
          height: number;
        }
      >
    > = {};

    for (const variant of params.variants) {
      await execute(
        `
          INSERT INTO knowledge_centre_image_variant (
            mediaId,
            variantType,
            fileSuffix,
            width,
            height
          ) VALUES (?, ?, ?, ?, ?)
        `,
        [created.mediaId, variant.variantType, variant.fileSuffix, variant.width, variant.height]
      );

      const signed = await createKnowledgeCentreImageVariantUploadSignedUrl({
        mediaId: created.mediaId,
        userId: sessionMember.userId,
        variantType: variant.variantType,
        fileSuffix: variant.fileSuffix,
        contentType: variant.contentType
      });

      variantUploads[variant.variantType] = {
        ...signed,
        width: variant.width,
        height: variant.height
      };
    }

    return {
      mediaId: created.mediaId,
      slotNo: created.slotNo,
      original: {
        bucket: created.bucket,
        key: created.key,
        uploadUrl: created.uploadUrl
      },
      variants: variantUploads
    };
  } catch (error) {
    await execute("DELETE FROM knowledge_centre_image_profile WHERE mediaId = ?", [created.mediaId]).catch(
      () => undefined
    );
    await execute("DELETE FROM knowledge_centre_image_variant WHERE mediaId = ?", [created.mediaId]).catch(
      () => undefined
    );
    await deleteMediaById({
      userId: sessionMember.userId,
      mediaId: created.mediaId,
      mediaCatId: mediaCategory.BLOG_IMAGES
    }).catch(() => undefined);
    throw error;
  }
}

async function getOwnedCourseSummaries(userId: number): Promise<KnowledgeCentreCourseSummary[]> {
  const rows = await query<CourseRow>(
    `
      SELECT courseId, subjectId, title, publicationStatus, visibilityScope
      FROM knowledge_centre_course
      WHERE createdByUserId = ?
      ORDER BY updatedAt DESC, courseId DESC
    `,
    [userId]
  );

  const courseIds = rows
    .map((row) => toPositiveInteger(row.courseId))
    .filter((value): value is number => Boolean(value));

  const levelIdsByCourseId = new Map<number, number[]>();
  if (courseIds.length > 0) {
    const placeholders = courseIds.map(() => "?").join(", ");
    const levelRows = await query<DbRow & { courseId?: unknown; subLevelId?: unknown }>(
      `
        SELECT courseId, subLevelId
        FROM knowledge_centre_course_level
        WHERE courseId IN (${placeholders})
      `,
      [...courseIds]
    );

    for (const row of levelRows) {
      const courseId = toPositiveInteger(row.courseId);
      const subLevelId = toPositiveInteger(row.subLevelId);
      if (!courseId || !subLevelId) {
        continue;
      }

      const existing = levelIdsByCourseId.get(courseId) ?? [];
      existing.push(subLevelId);
      levelIdsByCourseId.set(courseId, existing);
    }
  }

  return rows
    .map((row) => {
      const courseId = toPositiveInteger(row.courseId);
      const title = toNullableText(row.title);
      const subjectId = toPositiveInteger(row.subjectId);
      if (!courseId || !title || !subjectId) {
        return null;
      }

      return {
        courseId,
        title,
        publicationStatus:
          (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
          knowledgeCentrePublicationStatus.DRAFT,
        visibilityScope:
          (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
          knowledgeCentreVisibility.PUBLIC,
        subjectId,
        levels: levelIdsByCourseId.get(courseId) ?? []
      };
    })
    .filter((value): value is KnowledgeCentreCourseSummary => value !== null);
}

export async function getKnowledgeCentreBlogEditorData(
  blogId: number | null,
  sessionMember: SessionMemberContext,
  prefill?: {
    courseId?: number | null;
    courseSectionId?: number | null;
  }
): Promise<{
  blog: KnowledgeCentreBlogEditorData;
  ownedCourses: Array<KnowledgeCentreCourseSummary & { sections: KnowledgeCentreCourseSectionDraft[] }>;
  imageLibrary: KnowledgeCentreImageLibraryItem[];
}> {
  const viewer = await resolveViewerContext(sessionMember);
  const ownedCourses = await getOwnedCourseSummaries(sessionMember.userId);
  const courseSectionsMap = new Map<number, KnowledgeCentreCourseSectionDraft[]>();

  if (ownedCourses.length > 0) {
    const placeholders = ownedCourses.map(() => "?").join(", ");
    const rows = await query<CourseSectionRow>(
      `
        SELECT courseSectionId, courseId, sectionTitle, sortOrder
        FROM knowledge_centre_course_section
        WHERE courseId IN (${placeholders})
        ORDER BY sortOrder ASC, courseSectionId ASC
      `,
      ownedCourses.map((course) => course.courseId)
    );

    for (const row of rows) {
      const courseId = toPositiveInteger((row as DbRow & { courseId?: unknown }).courseId);
      const courseSectionId = toPositiveInteger(row.courseSectionId);
      const sectionTitle = toNullableText(row.sectionTitle);
      if (!courseId || !courseSectionId || !sectionTitle) {
        continue;
      }

      const existing = courseSectionsMap.get(courseId) ?? [];
      existing.push({
        key: `section-${courseSectionId}`,
        courseSectionId,
        title: sectionTitle,
        sortOrder: toPositiveInteger(row.sortOrder) ?? 1
      });
      courseSectionsMap.set(courseId, existing);
    }
  }

  const imageLibrary = await searchKnowledgeCentreImages({ keywords: [], purpose: null }, sessionMember);
  const ownedCoursesWithSections = ownedCourses.map((course) => ({
    ...course,
    sections: courseSectionsMap.get(course.courseId) ?? []
  }));

  if (!blogId) {
    const prefilledCourse =
      prefill?.courseId
        ? ownedCoursesWithSections.find((course) => course.courseId === prefill.courseId) ?? null
        : null;
    const prefilledCourseSectionId =
      prefilledCourse && prefill?.courseSectionId
        ? (prefilledCourse.sections.some(
            (section) => section.courseSectionId === prefill.courseSectionId
          )
            ? prefill.courseSectionId
            : null)
        : null;
    const prefilledSubject = prefilledCourse
      ? await getSubjectById(prefilledCourse.subjectId)
      : null;

    return {
      blog: {
        blogId: null,
        title: "",
        shortDescription: "",
        subject: prefilledSubject,
        levelIds: prefilledCourse?.levels ?? [],
        tags: [],
        visibilityScope: knowledgeCentreVisibility.PUBLIC,
        publicationStatus: knowledgeCentrePublicationStatus.DRAFT,
        headerImageMediaId: null,
        courseId: prefilledCourse?.courseId ?? null,
        courseSectionId: prefilledCourseSectionId,
        content: createEmptyKnowledgeContent()
      },
      ownedCourses: ownedCoursesWithSections,
      imageLibrary
    };
  }

  const rows = await query<BlogRow>(
    `
      SELECT
        b.blogId,
        b.createdByUserId,
        b.courseId,
        b.courseSectionId,
        b.subjectId,
        ss.subject,
        b.headerImageMediaId,
        b.title,
        b.shortDescription,
        b.contentJson,
        b.visibilityScope,
        b.publicationStatus
      FROM knowledge_centre_blog b
      INNER JOIN sub_subject ss ON ss.subjectId = b.subjectId
      WHERE b.blogId = ?
      LIMIT 1
    `,
    [blogId]
  );

  const row = rows[0];
  const ownerUserId = toPositiveInteger(row?.createdByUserId);
  if (!ownerUserId) {
    throw new Error("Blog could not be found.");
  }

  if (!viewer.isAdmin && ownerUserId !== sessionMember.userId) {
    throw new Error("You can only edit your own blogs.");
  }

  const [levelRows, tagRows] = await Promise.all([
    query<DbRow & { subLevelId?: unknown }>(
      "SELECT subLevelId FROM knowledge_centre_blog_level WHERE blogId = ?",
      [blogId]
    ),
    query<TagRow>(
      "SELECT blogId AS contentId, tagValue FROM knowledge_centre_blog_tag WHERE blogId = ? ORDER BY tagValue ASC",
      [blogId]
    )
  ]);

  const courseId = toPositiveInteger(row.courseId);
  const content = await hydrateKnowledgeContent({
    content: parseKnowledgeContentJson(toNullableText(row.contentJson)),
    viewer,
    contentOwnerUserId: ownerUserId
  });

  return {
    blog: {
      blogId,
      title: toText(row.title),
      shortDescription: toText(row.shortDescription),
      subject: {
        subjectId: toPositiveInteger(row.subjectId) ?? 0,
        subject: toText(row.subject)
      },
      levelIds: levelRows
        .map((levelRow) => toPositiveInteger(levelRow.subLevelId))
        .filter((value): value is number => Boolean(value)),
      tags: tagRows
        .map((tagRow) => toNullableText(tagRow.tagValue))
        .filter((value): value is string => Boolean(value)),
      visibilityScope:
        (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
        knowledgeCentreVisibility.PUBLIC,
      publicationStatus:
        (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
        knowledgeCentrePublicationStatus.DRAFT,
      headerImageMediaId: courseId ? null : toPositiveInteger(row.headerImageMediaId),
      courseId,
      courseSectionId: toPositiveInteger(row.courseSectionId),
      content
    },
    ownedCourses: ownedCoursesWithSections,
    imageLibrary
  };
}

export async function getKnowledgeCentreCourseEditorData(
  courseId: number | null,
  sessionMember: SessionMemberContext
): Promise<{
  course: KnowledgeCentreCourseEditorData;
  ownedBlogs: Array<{ blogId: number; title: string; subjectId: number; publicationStatus: string }>;
  imageLibrary: KnowledgeCentreImageLibraryItem[];
}> {
  const viewer = await resolveViewerContext(sessionMember);
  const imageLibrary = await searchKnowledgeCentreImages({ keywords: [], purpose: null }, sessionMember);
  const ownedBlogsRows = await query<BlogRow>(
    `
      SELECT blogId, title, subjectId, publicationStatus
      FROM knowledge_centre_blog
      WHERE createdByUserId = ?
      ORDER BY updatedAt DESC, blogId DESC
    `,
    [sessionMember.userId]
  );

  const ownedBlogs = ownedBlogsRows
    .map((row) => {
      const blogId = toPositiveInteger(row.blogId);
      const title = toNullableText(row.title);
      const subjectId = toPositiveInteger(row.subjectId);
      if (!blogId || !title || !subjectId) {
        return null;
      }

      return {
        blogId,
        title,
        subjectId,
        publicationStatus: toText(row.publicationStatus)
      };
    })
    .filter((value): value is { blogId: number; title: string; subjectId: number; publicationStatus: string } => value !== null);

  if (!courseId) {
    return {
      course: {
        courseId: null,
        title: "",
        shortDescription: "",
        subject: null,
        levelIds: [],
        tags: [],
        visibilityScope: knowledgeCentreVisibility.PUBLIC,
        publicationStatus: knowledgeCentrePublicationStatus.DRAFT,
        headerImageMediaId: null,
        rejectionReason: null,
        sections: [],
        blogAssignments: []
      },
      ownedBlogs,
      imageLibrary
    };
  }

  const rows = await query<CourseRow>(
    `
      SELECT kc.courseId, kc.createdByUserId, kc.subjectId, ss.subject, kc.headerImageMediaId, kc.title,
             kc.shortDescription, kc.visibilityScope, kc.publicationStatus, kc.rejectionReason
      FROM knowledge_centre_course kc
      INNER JOIN sub_subject ss ON ss.subjectId = kc.subjectId
      WHERE kc.courseId = ?
      LIMIT 1
    `,
    [courseId]
  );

  const row = rows[0];
  const ownerUserId = toPositiveInteger(row?.createdByUserId);
  if (!ownerUserId) {
    throw new Error("Course could not be found.");
  }

  if (!viewer.isAdmin && ownerUserId !== sessionMember.userId) {
    throw new Error("You can only edit your own courses.");
  }

  const [levelRows, sectionRows, assignmentRows, tagRows] = await Promise.all([
    query<DbRow & { subLevelId?: unknown }>(
      "SELECT subLevelId FROM knowledge_centre_course_level WHERE courseId = ?",
      [courseId]
    ),
    query<CourseSectionRow>(
      `
        SELECT courseSectionId, sectionTitle, sortOrder
        FROM knowledge_centre_course_section
        WHERE courseId = ?
        ORDER BY sortOrder ASC, courseSectionId ASC
      `,
      [courseId]
    ),
    query<BlogRow>(
      `
        SELECT blogId, courseSectionId, courseSortOrder
        FROM knowledge_centre_blog
        WHERE courseId = ?
        ORDER BY courseSectionId IS NOT NULL DESC, courseSortOrder ASC, blogId ASC
      `,
      [courseId]
    ),
    query<TagRow>(
      "SELECT courseId AS contentId, tagValue FROM knowledge_centre_course_tag WHERE courseId = ? ORDER BY tagValue ASC",
      [courseId]
    )
  ]);

  const mappedSections: KnowledgeCentreCourseSectionDraft[] = [];
  for (const sectionRow of sectionRows) {
    const courseSectionId = toPositiveInteger(sectionRow.courseSectionId);
    const sectionTitle = toNullableText(sectionRow.sectionTitle);
    if (!courseSectionId || !sectionTitle) {
      continue;
    }

    mappedSections.push({
      key: `section-${courseSectionId}`,
      courseSectionId,
      title: sectionTitle,
      sortOrder: toPositiveInteger(sectionRow.sortOrder) ?? 1
    });
  }

  const mappedAssignments: Array<{ blogId: number; sectionKey: string | null; sortOrder: number }> = [];
  for (const assignmentRow of assignmentRows) {
    const blogId = toPositiveInteger(assignmentRow.blogId);
    if (!blogId) {
      continue;
    }

    const courseSectionId = toPositiveInteger(assignmentRow.courseSectionId);
    mappedAssignments.push({
      blogId,
      sectionKey: courseSectionId ? `section-${courseSectionId}` : null,
      sortOrder: toPositiveInteger(assignmentRow.courseSortOrder) ?? 1
    });
  }

  return {
    course: {
      courseId,
      title: toText(row.title),
      shortDescription: toText(row.shortDescription),
      subject: {
        subjectId: toPositiveInteger(row.subjectId) ?? 0,
        subject: toText(row.subject)
      },
      levelIds: levelRows
        .map((levelRow) => toPositiveInteger(levelRow.subLevelId))
        .filter((value): value is number => Boolean(value)),
      tags: tagRows
        .map((tagRow) => toNullableText(tagRow.tagValue))
        .filter((value): value is string => Boolean(value)),
      visibilityScope:
        (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
        knowledgeCentreVisibility.PUBLIC,
      publicationStatus:
        (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
        knowledgeCentrePublicationStatus.DRAFT,
      headerImageMediaId: toPositiveInteger(row.headerImageMediaId),
      rejectionReason: toNullableText(row.rejectionReason),
      sections: mappedSections,
      blogAssignments: mappedAssignments
    },
    ownedBlogs,
    imageLibrary
  };
}

async function getBlogReviews(blogId: number): Promise<KnowledgeCentreBlogReview[]> {
  const rows = await query<ReviewRow>(
    `
      SELECT
        r.blogReviewId AS reviewId,
        r.reviewerUserId,
        r.rating,
        r.comment,
        r.createdAt,
        rr.blogReviewReplyId AS replyId,
        rr.repliedByUserId,
        rr.comment AS replyComment,
        rr.createdAt AS replyCreatedAt,
        COALESCE(ud.preferredName, CONCAT('User ', r.reviewerUserId)) AS reviewerPreferredName
      FROM knowledge_centre_blog_review r
      LEFT JOIN knowledge_centre_blog_review_reply rr ON rr.blogReviewId = r.blogReviewId
      LEFT JOIN user_details ud ON ud.userId = r.reviewerUserId
      WHERE r.blogId = ?
      ORDER BY r.createdAt DESC
    `,
    [blogId]
  );

  return rows.map((row) => ({
    reviewId: toPositiveInteger(row.reviewId) ?? 0,
    reviewerUserId: toPositiveInteger(row.reviewerUserId) ?? 0,
    reviewerLabel: toText(row.reviewerPreferredName),
    rating: toPositiveInteger(row.rating) ?? 0,
    comment: toText(row.comment),
    createdAt: formatKnowledgeCentreDate(toDateTimeString(row.createdAt) ?? ""),
    reply: toPositiveInteger(row.replyId)
      ? {
          replyId: toPositiveInteger(row.replyId) ?? 0,
          repliedByUserId: toPositiveInteger(row.repliedByUserId) ?? 0,
          comment: toText(row.replyComment),
          createdAt: formatKnowledgeCentreDate(toDateTimeString(row.replyCreatedAt) ?? "")
        }
      : null
  }));
}

async function getCourseReviews(courseId: number): Promise<KnowledgeCentreCourseReview[]> {
  const rows = await query<ReviewRow>(
    `
      SELECT
        r.courseReviewId AS reviewId,
        r.reviewerUserId,
        r.rating,
        r.comment,
        r.createdAt,
        rr.courseReviewReplyId AS replyId,
        rr.repliedByUserId,
        rr.comment AS replyComment,
        rr.createdAt AS replyCreatedAt,
        COALESCE(ud.preferredName, CONCAT('User ', r.reviewerUserId)) AS reviewerPreferredName
      FROM knowledge_centre_course_review r
      LEFT JOIN knowledge_centre_course_review_reply rr ON rr.courseReviewId = r.courseReviewId
      LEFT JOIN user_details ud ON ud.userId = r.reviewerUserId
      WHERE r.courseId = ?
      ORDER BY r.createdAt DESC
    `,
    [courseId]
  );

  return rows.map((row) => ({
    reviewId: toPositiveInteger(row.reviewId) ?? 0,
    reviewerUserId: toPositiveInteger(row.reviewerUserId) ?? 0,
    reviewerLabel: toText(row.reviewerPreferredName),
    rating: toPositiveInteger(row.rating) ?? 0,
    comment: toText(row.comment),
    createdAt: formatKnowledgeCentreDate(toDateTimeString(row.createdAt) ?? ""),
    reply: toPositiveInteger(row.replyId)
      ? {
          replyId: toPositiveInteger(row.replyId) ?? 0,
          repliedByUserId: toPositiveInteger(row.repliedByUserId) ?? 0,
          comment: toText(row.replyComment),
          createdAt: formatKnowledgeCentreDate(toDateTimeString(row.replyCreatedAt) ?? "")
        }
      : null
  }));
}

export async function getKnowledgeCentreBlogDetailData(
  blogId: number,
  sessionMember: SessionMemberContext | null
): Promise<KnowledgeCentreBlogDetailData | null> {
  const viewer = await resolveViewerContext(sessionMember);
  const rows = await query<BlogRow>(
    `
      SELECT
        b.blogId,
        b.createdByUserId,
        b.courseId,
        ss.subject,
        CASE
          WHEN b.courseId IS NULL THEN b.headerImageMediaId
          ELSE c.headerImageMediaId
        END AS effectiveHeaderImageMediaId,
        b.title,
        b.shortDescription,
        b.contentJson,
        b.visibilityScope,
        b.publicationStatus,
        b.averageRating,
        b.numberOfRatings,
        b.numberOfViews,
        c.title AS courseTitle,
        img.userId AS imageUserId,
        img.fileSuffix AS imageFileSuffix,
        img.status AS imageStatus
      FROM knowledge_centre_blog b
      INNER JOIN sub_subject ss ON ss.subjectId = b.subjectId
      LEFT JOIN knowledge_centre_course c ON c.courseId = b.courseId
      LEFT JOIN user_media_profile img
        ON img.mediaId = CASE
          WHEN b.courseId IS NULL THEN b.headerImageMediaId
          ELSE c.headerImageMediaId
        END
      WHERE b.blogId = ?
      LIMIT 1
    `,
    [blogId]
  );

  const row = rows[0];
  const createdByUserId = toPositiveInteger(row?.createdByUserId);
  if (!createdByUserId) {
    return null;
  }

  const visibilityScope =
    (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
    knowledgeCentreVisibility.PUBLIC;
  const publicationStatus =
    (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
    knowledgeCentrePublicationStatus.DRAFT;
  const isSharedWithViewer =
    visibilityScope === knowledgeCentreVisibility.PRIVATE
      ? await hasKnowledgeCentrePrivateShare(blogId, viewer.viewerUserId)
      : false;

  if (!canReadKnowledgeContent(viewer, { createdByUserId, visibilityScope, publicationStatus }, { isSharedWithViewer })) {
    return null;
  }

  await execute(
    "UPDATE knowledge_centre_blog SET numberOfViews = numberOfViews + 1 WHERE blogId = ?",
    [blogId]
  );

  const [tagsByBlogId, levelsByBlogId, reviews] = await Promise.all([
    getBlogTagsByIds([blogId]),
    getBlogLevelLabelsByIds([blogId]),
    getBlogReviews(blogId)
  ]);
  const effectiveHeaderMediaId = toPositiveInteger(row.effectiveHeaderImageMediaId);
  const variantsByMediaId = await getKnowledgeCentreImageVariantMap(
    effectiveHeaderMediaId ? [effectiveHeaderMediaId] : []
  );

  const canEdit =
    viewer.isAdmin || (viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId);
  const canManageSharing =
    viewer.isTutor && viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId;
  const [shareTargets, privateShareMap] = canManageSharing
    ? await Promise.all([
        getKnowledgeCentreBlogShareTargets(createdByUserId),
        getKnowledgeCentrePrivateShareMap([blogId])
      ])
    : [[], new Map<number, KnowledgeCentreBlogShareMember[]>()];

  const seededCourseTitle = toNullableText(row.courseTitle);

  return {
    blogId,
    createdByUserId,
    title: toText(row.title),
    shortDescription: toText(row.shortDescription),
    subjectLabel: toText(row.subject),
    levelLabels: levelsByBlogId.get(blogId) ?? [],
    tags: tagsByBlogId.get(blogId) ?? [],
    visibilityScope,
    publicationStatus,
    publicationStatusLabel: getKnowledgeCentrePublicationStatusLabel(publicationStatus),
    headerImageUrl: await resolveKnowledgeHeaderImageUrl({
      mediaId: effectiveHeaderMediaId,
      mediaUserId: toPositiveInteger(row.imageUserId),
      status: toNullableText(row.imageStatus),
      viewer,
      contentOwnerUserId: createdByUserId,
      variant:
        variantsByMediaId.get(effectiveHeaderMediaId ?? 0)?.[knowledgeCentreImageVariantType.HEADER] ??
        null,
      fallbackFileSuffix: toNullableText(row.imageFileSuffix),
      seededCourseTitle
    }),
    content: await hydrateKnowledgeContent({
      content: parseKnowledgeContentJson(toNullableText(row.contentJson)),
      viewer,
      contentOwnerUserId: createdByUserId
    }),
    course:
      toPositiveInteger(row.courseId) && toNullableText(row.courseTitle)
        ? {
            courseId: toPositiveInteger(row.courseId) ?? 0,
            title: toText(row.courseTitle)
          }
        : null,
    reviews,
    numberOfRatings: toPositiveInteger(row.numberOfRatings) ?? 0,
    averageRating: toNumber(row.averageRating),
    numberOfViews: (toPositiveInteger(row.numberOfViews) ?? 0) + 1,
    canEdit,
    canManageSharing,
    canReplyToReviews: canEdit,
    canReview: Boolean(
      sessionMember && isKnowledgeCentreReviewer(sessionMember) && sessionMember.userId !== createdByUserId
    ),
    shareTargets,
    activePrivateShares: privateShareMap.get(blogId) ?? []
  };
}

export async function getKnowledgeCentreCourseDetailData(
  courseId: number,
  sessionMember: SessionMemberContext | null
): Promise<KnowledgeCentreCourseDetailData | null> {
  const viewer = await resolveViewerContext(sessionMember);
  const rows = await query<CourseRow>(
    `
      SELECT
        kc.courseId,
        kc.createdByUserId,
        ss.subject,
        kc.headerImageMediaId,
        kc.title,
        kc.shortDescription,
        kc.visibilityScope,
        kc.publicationStatus,
        kc.averageRating,
        kc.numberOfRatings,
        kc.numberOfViews,
        img.userId AS imageUserId,
        img.fileSuffix AS imageFileSuffix,
        img.status AS imageStatus
      FROM knowledge_centre_course kc
      INNER JOIN sub_subject ss ON ss.subjectId = kc.subjectId
      LEFT JOIN user_media_profile img ON img.mediaId = kc.headerImageMediaId
      WHERE kc.courseId = ?
      LIMIT 1
    `,
    [courseId]
  );

  const row = rows[0];
  const createdByUserId = toPositiveInteger(row?.createdByUserId);
  if (!createdByUserId) {
    return null;
  }

  const visibilityScope =
    (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
    knowledgeCentreVisibility.PUBLIC;
  const publicationStatus =
    (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
    knowledgeCentrePublicationStatus.DRAFT;

  if (!canReadKnowledgeContent(viewer, { createdByUserId, visibilityScope, publicationStatus })) {
    return null;
  }

  await execute(
    "UPDATE knowledge_centre_course SET numberOfViews = numberOfViews + 1 WHERE courseId = ?",
    [courseId]
  );

  const [tagsByCourseId, levelsByCourseId, reviews, blogRows, sectionRows] = await Promise.all([
    getCourseTagsByIds([courseId]),
    getCourseLevelLabelsByIds([courseId]),
    getCourseReviews(courseId),
    query<BlogRow>(
      `
        SELECT blogId, title, shortDescription, courseSectionId, courseSortOrder
        FROM knowledge_centre_blog
        WHERE courseId = ?
          AND publicationStatus = 'A'
        ORDER BY blogId ASC
      `,
      [courseId]
    ),
    query<CourseSectionRow>(
      `
        SELECT courseSectionId, sectionTitle, sortOrder
        FROM knowledge_centre_course_section
        WHERE courseId = ?
        ORDER BY sortOrder ASC, courseSectionId ASC
      `,
      [courseId]
    )
  ]);
  const headerMediaId = toPositiveInteger(row.headerImageMediaId);
  const variantsByMediaId = await getKnowledgeCentreImageVariantMap(headerMediaId ? [headerMediaId] : []);

  const sectionMeta = new Map<number, { title: string; sortOrder: number }>();
  for (const sectionRow of sectionRows) {
    const courseSectionId = toPositiveInteger(sectionRow.courseSectionId);
    const sectionTitle = toNullableText(sectionRow.sectionTitle);
    if (courseSectionId && sectionTitle) {
      sectionMeta.set(courseSectionId, {
        title: sectionTitle,
        sortOrder: toPositiveInteger(sectionRow.sortOrder) ?? 1
      });
    }
  }

  const canEdit =
    viewer.isAdmin || (viewer.viewerUserId !== null && viewer.viewerUserId === createdByUserId);

  const seededCourseTitle = toText(row.title);

  return {
    courseId,
    createdByUserId,
    title: toText(row.title),
    shortDescription: toText(row.shortDescription),
    subjectLabel: toText(row.subject),
    levelLabels: levelsByCourseId.get(courseId) ?? [],
    tags: tagsByCourseId.get(courseId) ?? [],
    visibilityScope,
    publicationStatus,
    publicationStatusLabel: getKnowledgeCentrePublicationStatusLabel(publicationStatus),
    headerImageUrl: await resolveKnowledgeHeaderImageUrl({
      mediaId: headerMediaId,
      mediaUserId: toPositiveInteger(row.imageUserId),
      status: toNullableText(row.imageStatus),
      viewer,
      contentOwnerUserId: createdByUserId,
      variant:
        variantsByMediaId.get(headerMediaId ?? 0)?.[knowledgeCentreImageVariantType.HEADER] ?? null,
      fallbackFileSuffix: toNullableText(row.imageFileSuffix),
      seededCourseTitle
    }),
    blogs: blogRows
      .map((blogRow) => {
        const blogId = toPositiveInteger(blogRow.blogId);
        const title = toNullableText(blogRow.title);
        if (!blogId || !title) {
          return null;
        }

        const courseSectionId = toPositiveInteger(blogRow.courseSectionId);
        return {
          blogId,
          title,
          shortDescription: toText(blogRow.shortDescription),
          courseSortOrder: toPositiveInteger(blogRow.courseSortOrder) ?? 1,
          courseSectionId,
          sectionTitle: courseSectionId ? sectionMeta.get(courseSectionId)?.title ?? null : null
        };
      })
      .filter((value): value is { blogId: number; title: string; shortDescription: string; courseSortOrder: number; courseSectionId: number | null; sectionTitle: string | null } => value !== null)
      .sort((left, right) => {
        const leftIsDirect = left.courseSectionId === null;
        const rightIsDirect = right.courseSectionId === null;

        if (leftIsDirect !== rightIsDirect) {
          return leftIsDirect ? 1 : -1;
        }

        const leftSectionOrder = left.courseSectionId
          ? (sectionMeta.get(left.courseSectionId)?.sortOrder ?? Number.MAX_SAFE_INTEGER)
          : Number.MAX_SAFE_INTEGER;
        const rightSectionOrder = right.courseSectionId
          ? (sectionMeta.get(right.courseSectionId)?.sortOrder ?? Number.MAX_SAFE_INTEGER)
          : Number.MAX_SAFE_INTEGER;

        if (leftSectionOrder !== rightSectionOrder) {
          return leftSectionOrder - rightSectionOrder;
        }

        if (left.courseSortOrder !== right.courseSortOrder) {
          return left.courseSortOrder - right.courseSortOrder;
        }

        return left.blogId - right.blogId;
      })
      .map(({ courseSortOrder: _courseSortOrder, ...blog }) => blog),
    reviews,
    numberOfRatings: toPositiveInteger(row.numberOfRatings) ?? 0,
    averageRating: toNumber(row.averageRating),
    numberOfViews: (toPositiveInteger(row.numberOfViews) ?? 0) + 1,
    canEdit,
    canReplyToReviews: canEdit,
    canReview: Boolean(
      sessionMember && isKnowledgeCentreReviewer(sessionMember) && sessionMember.userId !== createdByUserId
    )
  };
}

async function replaceRows(
  connection: PoolConnection,
  deleteSql: string,
  deleteParams: unknown[],
  insertSql: string | null,
  values: unknown[][]
): Promise<void> {
  await connection.execute(deleteSql, deleteParams);
  if (!insertSql || values.length === 0) {
    return;
  }

  for (const rowValues of values) {
    await connection.execute(insertSql, rowValues);
  }
}

async function getCourseLevelIds(connection: PoolConnection, courseId: number): Promise<number[]> {
  const [rows] = await connection.query<RowDataPacket[]>(
    "SELECT subLevelId FROM knowledge_centre_course_level WHERE courseId = ?",
    [courseId]
  );

  return rows
    .map((row) => toPositiveInteger(row.subLevelId))
    .filter((value): value is number => Boolean(value));
}

async function assertImageOwnershipOrApproval(
  connection: PoolConnection,
  params: {
    mediaId: number | null;
    actorUserId: number;
    isAdmin: boolean;
  }
): Promise<void> {
  if (!params.mediaId) {
    return;
  }

  const [rows] = await connection.query<RowDataPacket[]>(
    `
      SELECT userId, status
      FROM user_media_profile
      WHERE mediaId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
      LIMIT 1
    `,
    [params.mediaId, mediaCategory.BLOG_IMAGES, mediaType.BLOG_IMAGE]
  );

  const ownerUserId = toPositiveInteger(rows[0]?.userId);
  const status = toText(rows[0]?.status);
  if (!ownerUserId) {
    throw new Error("Selected image could not be found.");
  }

  if (params.isAdmin || ownerUserId === params.actorUserId || status === "V") {
    return;
  }

  throw new Error("Only approved images from other users can be used.");
}

async function updateKnowledgeCentreImageUsageForBlog(
  connection: PoolConnection,
  params: {
    blogId: number;
    headerImageMediaId: number | null;
    contentImageIds: number[];
  }
): Promise<void> {
  await connection.execute("DELETE FROM knowledge_centre_image_usage WHERE blogId = ?", [params.blogId]);

  if (params.headerImageMediaId) {
    await connection.execute(
      `
        INSERT INTO knowledge_centre_image_usage (mediaId, blogId, courseId, usageKind)
        VALUES (?, ?, NULL, ?)
      `,
      [params.headerImageMediaId, params.blogId, knowledgeCentreImageUsageKind.BLOG_HEADER]
    );
  }

  for (const mediaId of params.contentImageIds) {
    await connection.execute(
      `
        INSERT INTO knowledge_centre_image_usage (mediaId, blogId, courseId, usageKind)
        VALUES (?, ?, NULL, ?)
      `,
      [mediaId, params.blogId, knowledgeCentreImageUsageKind.BLOG_CONTENT]
    );
  }
}

async function updateKnowledgeCentreImageUsageForCourse(
  connection: PoolConnection,
  params: {
    courseId: number;
    headerImageMediaId: number | null;
  }
): Promise<void> {
  await connection.execute(
    `
      DELETE FROM knowledge_centre_image_usage
      WHERE courseId = ?
        AND usageKind = ?
    `,
    [params.courseId, knowledgeCentreImageUsageKind.COURSE_HEADER]
  );

  if (!params.headerImageMediaId) {
    return;
  }

  await connection.execute(
    `
      INSERT INTO knowledge_centre_image_usage (mediaId, blogId, courseId, usageKind)
      VALUES (?, NULL, ?, ?)
    `,
    [params.headerImageMediaId, params.courseId, knowledgeCentreImageUsageKind.COURSE_HEADER]
  );
}

async function refreshBlogRatingSummary(connection: PoolConnection, blogId: number): Promise<void> {
  const [rows] = await connection.query<RowDataPacket[]>(
    `
      SELECT COUNT(*) AS totalRatings, COALESCE(AVG(rating), 0) AS averageRating
      FROM knowledge_centre_blog_review
      WHERE blogId = ?
    `,
    [blogId]
  );

  await connection.execute(
    `
      UPDATE knowledge_centre_blog
      SET numberOfRatings = ?, averageRating = ?
      WHERE blogId = ?
    `,
    [toPositiveInteger(rows[0]?.totalRatings) ?? 0, toNumber(rows[0]?.averageRating), blogId]
  );
}

async function refreshCourseRatingSummary(connection: PoolConnection, courseId: number): Promise<void> {
  const [rows] = await connection.query<RowDataPacket[]>(
    `
      SELECT COUNT(*) AS totalRatings, COALESCE(AVG(rating), 0) AS averageRating
      FROM knowledge_centre_course_review
      WHERE courseId = ?
    `,
    [courseId]
  );

  await connection.execute(
    `
      UPDATE knowledge_centre_course
      SET numberOfRatings = ?, averageRating = ?
      WHERE courseId = ?
    `,
    [toPositiveInteger(rows[0]?.totalRatings) ?? 0, toNumber(rows[0]?.averageRating), courseId]
  );
}

async function refreshCourseBlogCount(connection: PoolConnection, courseId: number): Promise<void> {
  const [rows] = await connection.query<RowDataPacket[]>(
    `
      SELECT COUNT(*) AS totalBlogs
      FROM knowledge_centre_blog
      WHERE courseId = ?
    `,
    [courseId]
  );

  await connection.execute(
    `
      UPDATE knowledge_centre_course
      SET numberOfBlogsContained = ?
      WHERE courseId = ?
    `,
    [toPositiveInteger(rows[0]?.totalBlogs) ?? 0, courseId]
  );
}

export async function saveKnowledgeCentreBlog(
  input: {
    blogId: number | null;
    title: string;
    shortDescription: string;
    subjectId: number;
    levelIds: number[];
    tags: string[];
    visibilityScope: KnowledgeCentreVisibilityScope;
    publicationStatus: KnowledgeCentrePublicationStatus;
    headerImageMediaId: number | null;
    courseId: number | null;
    courseSectionId: number | null;
    content: KnowledgeCentreRichContent;
  },
  sessionMember: SessionMemberContext
): Promise<number> {
  const viewer = await resolveViewerContext(sessionMember);
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    let previousCourseId: number | null = null;
    if (input.blogId) {
      const [rows] = await connection.query<RowDataPacket[]>(
        "SELECT createdByUserId, courseId FROM knowledge_centre_blog WHERE blogId = ? LIMIT 1",
        [input.blogId]
      );
      const ownerUserId = toPositiveInteger(rows[0]?.createdByUserId);
      if (!ownerUserId) {
        throw new Error("Blog could not be found.");
      }

      if (!viewer.isAdmin && ownerUserId !== sessionMember.userId) {
        throw new Error("You can only edit your own blogs.");
      }

      previousCourseId = toPositiveInteger(rows[0]?.courseId);
    }

    if (input.courseId) {
      const [courseRows] = await connection.query<RowDataPacket[]>(
        "SELECT createdByUserId, subjectId FROM knowledge_centre_course WHERE courseId = ? LIMIT 1",
        [input.courseId]
      );
      const courseOwnerUserId = toPositiveInteger(courseRows[0]?.createdByUserId);
      const courseSubjectId = toPositiveInteger(courseRows[0]?.subjectId);
      if (!courseOwnerUserId || !courseSubjectId) {
        throw new Error("Selected course could not be found.");
      }

      if (!viewer.isAdmin && courseOwnerUserId !== sessionMember.userId) {
        throw new Error("You can only link blogs to your own courses.");
      }

      if (courseSubjectId !== input.subjectId) {
        throw new Error("The selected course must use the same subject as the blog.");
      }

      const courseLevelIds = await getCourseLevelIds(connection, input.courseId);
      for (const levelId of input.levelIds) {
        if (!courseLevelIds.includes(levelId)) {
          throw new Error("All selected blog levels must exist on the linked course.");
        }
      }
    }

    const effectiveHeaderImageMediaId = input.courseId ? null : input.headerImageMediaId;
    const sanitizedContent = sanitizeKnowledgeContentForStorage(input.content);

    await assertImageOwnershipOrApproval(connection, {
      mediaId: effectiveHeaderImageMediaId,
      actorUserId: sessionMember.userId,
      isAdmin: viewer.isAdmin
    });

    const contentImageIds = collectKnowledgeContentImageIds(sanitizedContent);
    for (const mediaId of contentImageIds) {
      await assertImageOwnershipOrApproval(connection, {
        mediaId,
        actorUserId: sessionMember.userId,
        isAdmin: viewer.isAdmin
      });
    }

    let blogId = input.blogId;
    let courseSortOrder: number | null = null;
    if (input.courseId) {
      const [sortRows] = await connection.query<RowDataPacket[]>(
        `
          SELECT COALESCE(MAX(courseSortOrder), 0) + 1 AS nextSortOrder
          FROM knowledge_centre_blog
          WHERE courseId = ?
            AND (? IS NULL OR blogId <> ?)
        `,
        [input.courseId, input.blogId, input.blogId]
      );
      courseSortOrder = toPositiveInteger(sortRows[0]?.nextSortOrder) ?? 1;
    }

    if (blogId) {
      await connection.execute(
        `
          UPDATE knowledge_centre_blog
          SET
            courseId = ?,
            courseSectionId = ?,
            subjectId = ?,
            headerImageMediaId = ?,
            title = ?,
            shortDescription = ?,
            contentJson = ?,
            visibilityScope = ?,
            publicationStatus = ?,
            courseSortOrder = ?,
            publishedAt = CASE WHEN ? = 'A' THEN COALESCE(publishedAt, UTC_TIMESTAMP()) ELSE NULL END
          WHERE blogId = ?
        `,
        [
          input.courseId,
          input.courseSectionId,
          input.subjectId,
          effectiveHeaderImageMediaId,
          input.title,
          input.shortDescription,
          stringifyKnowledgeContent(sanitizedContent),
          input.visibilityScope,
          input.publicationStatus,
          courseSortOrder,
          input.publicationStatus,
          blogId
        ]
      );
    } else {
      const [insertResult] = await connection.execute<ResultSetHeader>(
        `
          INSERT INTO knowledge_centre_blog (
            createdByUserId,
            courseId,
            courseSectionId,
            subjectId,
            headerImageMediaId,
            title,
            shortDescription,
            contentJson,
            visibilityScope,
            publicationStatus,
            courseSortOrder,
            publishedAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'A' THEN UTC_TIMESTAMP() ELSE NULL END)
        `,
        [
          sessionMember.userId,
          input.courseId,
          input.courseSectionId,
          input.subjectId,
          effectiveHeaderImageMediaId,
          input.title,
          input.shortDescription,
          stringifyKnowledgeContent(sanitizedContent),
          input.visibilityScope,
          input.publicationStatus,
          courseSortOrder,
          input.publicationStatus
        ]
      );
      blogId = toPositiveInteger(insertResult.insertId);
    }

    if (!blogId) {
      throw new Error("Unable to save blog.");
    }

    await replaceRows(
      connection,
      "DELETE FROM knowledge_centre_blog_level WHERE blogId = ?",
      [blogId],
      "INSERT INTO knowledge_centre_blog_level (blogId, subLevelId) VALUES (?, ?)",
      input.levelIds.map((levelId) => [blogId, levelId])
    );

    await replaceRows(
      connection,
      "DELETE FROM knowledge_centre_blog_tag WHERE blogId = ?",
      [blogId],
      "INSERT INTO knowledge_centre_blog_tag (blogId, tagValue, tagNormalized) VALUES (?, ?, ?)",
      uniqueKnowledgeTags(input.tags).map((tag) => [blogId, tag, normalizeKnowledgeTag(tag)])
    );

    await updateKnowledgeCentreImageUsageForBlog(connection, {
      blogId,
      headerImageMediaId: effectiveHeaderImageMediaId,
      contentImageIds
    });

    if (input.courseId) {
      await refreshCourseBlogCount(connection, input.courseId);
    }

    if (previousCourseId && previousCourseId !== input.courseId) {
      await refreshCourseBlogCount(connection, previousCourseId);
    }

    await connection.commit();
    return blogId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function saveKnowledgeCentreCourse(
  input: {
    courseId: number | null;
    title: string;
    shortDescription: string;
    subjectId: number;
    levelIds: number[];
    tags: string[];
    visibilityScope: KnowledgeCentreVisibilityScope;
    publicationStatus: KnowledgeCentrePublicationStatus;
    headerImageMediaId: number | null;
    sections: KnowledgeCentreCourseSectionDraft[];
    blogAssignments: Array<{ blogId: number; sectionKey: string | null; sortOrder: number }>;
  },
  sessionMember: SessionMemberContext
): Promise<{ courseId: number; sectionIdByKey: Record<string, number> }> {
  const viewer = await resolveViewerContext(sessionMember);
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    if (input.courseId) {
      const [rows] = await connection.query<RowDataPacket[]>(
        "SELECT createdByUserId FROM knowledge_centre_course WHERE courseId = ? LIMIT 1",
        [input.courseId]
      );
      const ownerUserId = toPositiveInteger(rows[0]?.createdByUserId);
      if (!ownerUserId) {
        throw new Error("Course could not be found.");
      }

      if (!viewer.isAdmin && ownerUserId !== sessionMember.userId) {
        throw new Error("You can only edit your own courses.");
      }
    }

    await assertImageOwnershipOrApproval(connection, {
      mediaId: input.headerImageMediaId,
      actorUserId: sessionMember.userId,
      isAdmin: viewer.isAdmin
    });

    let courseId = input.courseId;
    if (courseId) {
      await connection.execute(
        `
          UPDATE knowledge_centre_course
          SET
            subjectId = ?,
            headerImageMediaId = ?,
            title = ?,
            shortDescription = ?,
            visibilityScope = ?,
            publicationStatus = ?,
            rejectionReason = CASE WHEN ? = 'P' THEN NULL ELSE rejectionReason END,
            submittedAt = CASE WHEN ? = 'P' THEN UTC_TIMESTAMP() ELSE submittedAt END,
            verifiedByUserId = CASE WHEN ? = 'P' THEN NULL ELSE verifiedByUserId END,
            verifiedAt = CASE WHEN ? = 'P' THEN NULL ELSE verifiedAt END
          WHERE courseId = ?
        `,
        [
          input.subjectId,
          input.headerImageMediaId,
          input.title,
          input.shortDescription,
          input.visibilityScope,
          input.publicationStatus,
          input.publicationStatus,
          input.publicationStatus,
          input.publicationStatus,
          input.publicationStatus,
          courseId
        ]
      );
    } else {
      const [insertResult] = await connection.execute<ResultSetHeader>(
        `
          INSERT INTO knowledge_centre_course (
            createdByUserId,
            subjectId,
            headerImageMediaId,
            title,
            shortDescription,
            visibilityScope,
            publicationStatus,
            submittedAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'P' THEN UTC_TIMESTAMP() ELSE NULL END)
        `,
        [
          sessionMember.userId,
          input.subjectId,
          input.headerImageMediaId,
          input.title,
          input.shortDescription,
          input.visibilityScope,
          input.publicationStatus,
          input.publicationStatus
        ]
      );
      courseId = toPositiveInteger(insertResult.insertId);
    }

    if (!courseId) {
      throw new Error("Unable to save course.");
    }

    await replaceRows(
      connection,
      "DELETE FROM knowledge_centre_course_level WHERE courseId = ?",
      [courseId],
      "INSERT INTO knowledge_centre_course_level (courseId, subLevelId) VALUES (?, ?)",
      input.levelIds.map((levelId) => [courseId, levelId])
    );

    await replaceRows(
      connection,
      "DELETE FROM knowledge_centre_course_tag WHERE courseId = ?",
      [courseId],
      "INSERT INTO knowledge_centre_course_tag (courseId, tagValue, tagNormalized) VALUES (?, ?, ?)",
      uniqueKnowledgeTags(input.tags).map((tag) => [courseId, tag, normalizeKnowledgeTag(tag)])
    );

    const sectionKeyToId = new Map<string, number>();
    const incomingSectionIds = new Set<number>();
    const sortedSections = [...input.sections].sort((left, right) => left.sortOrder - right.sortOrder);

    for (const section of sortedSections) {
      if (section.courseSectionId) {
        await connection.execute(
          `
            UPDATE knowledge_centre_course_section
            SET sectionTitle = ?, sortOrder = ?
            WHERE courseSectionId = ?
              AND courseId = ?
          `,
          [section.title, section.sortOrder, section.courseSectionId, courseId]
        );
        sectionKeyToId.set(section.key, section.courseSectionId);
        incomingSectionIds.add(section.courseSectionId);
      } else {
        const [insertResult] = await connection.execute<ResultSetHeader>(
          `
            INSERT INTO knowledge_centre_course_section (courseId, sectionTitle, sortOrder)
            VALUES (?, ?, ?)
          `,
          [courseId, section.title, section.sortOrder]
        );
        const insertedId = toPositiveInteger(insertResult.insertId);
        if (!insertedId) {
          throw new Error("Unable to save course section.");
        }
        sectionKeyToId.set(section.key, insertedId);
        incomingSectionIds.add(insertedId);
      }
    }

    const [existingSectionRows] = await connection.query<RowDataPacket[]>(
      "SELECT courseSectionId FROM knowledge_centre_course_section WHERE courseId = ?",
      [courseId]
    );

    for (const row of existingSectionRows) {
      const existingSectionId = toPositiveInteger(row.courseSectionId);
      if (!existingSectionId || incomingSectionIds.has(existingSectionId)) {
        continue;
      }

      await connection.execute(
        `
          UPDATE knowledge_centre_blog
          SET courseSectionId = NULL
          WHERE courseId = ?
            AND courseSectionId = ?
        `,
        [courseId, existingSectionId]
      );

      await connection.execute(
        "DELETE FROM knowledge_centre_course_section WHERE courseId = ? AND courseSectionId = ?",
        [courseId, existingSectionId]
      );
    }

    const [assignedRows] = await connection.query<RowDataPacket[]>(
      "SELECT blogId FROM knowledge_centre_blog WHERE courseId = ?",
      [courseId]
    );
    const incomingBlogIds = new Set(input.blogAssignments.map((assignment) => assignment.blogId));

    for (const row of assignedRows) {
      const blogId = toPositiveInteger(row.blogId);
      if (!blogId || incomingBlogIds.has(blogId)) {
        continue;
      }

      await connection.execute(
        `
          UPDATE knowledge_centre_blog
          SET courseId = NULL,
              courseSectionId = NULL,
              courseSortOrder = NULL
          WHERE blogId = ?
            AND courseId = ?
        `,
        [blogId, courseId]
      );
    }

    for (const assignment of input.blogAssignments) {
      const [blogRows] = await connection.query<RowDataPacket[]>(
        "SELECT createdByUserId, subjectId FROM knowledge_centre_blog WHERE blogId = ? LIMIT 1",
        [assignment.blogId]
      );
      const ownerUserId = toPositiveInteger(blogRows[0]?.createdByUserId);
      const subjectId = toPositiveInteger(blogRows[0]?.subjectId);
      if (!ownerUserId || !subjectId) {
        throw new Error("Assigned blog could not be found.");
      }

      if (!viewer.isAdmin && ownerUserId !== sessionMember.userId) {
        throw new Error("You can only assign your own blogs to a course.");
      }

      if (subjectId !== input.subjectId) {
        throw new Error("Assigned blogs must use the same subject as the course.");
      }

      const [levelRows] = await connection.query<RowDataPacket[]>(
        "SELECT subLevelId FROM knowledge_centre_blog_level WHERE blogId = ?",
        [assignment.blogId]
      );

      const blogLevelIds = levelRows
        .map((levelRow) => toPositiveInteger(levelRow.subLevelId))
        .filter((value): value is number => Boolean(value));

      for (const levelId of blogLevelIds) {
        if (!input.levelIds.includes(levelId)) {
          throw new Error("Assigned blog levels must exist on the course.");
        }
      }

      await connection.execute(
        `
          UPDATE knowledge_centre_blog
          SET courseId = ?,
              courseSectionId = ?,
              courseSortOrder = ?
          WHERE blogId = ?
        `,
        [
          courseId,
          assignment.sectionKey ? sectionKeyToId.get(assignment.sectionKey) ?? null : null,
          assignment.sortOrder,
          assignment.blogId
        ]
      );
    }

    await refreshCourseBlogCount(connection, courseId);
    await updateKnowledgeCentreImageUsageForCourse(connection, {
      courseId,
      headerImageMediaId: input.headerImageMediaId
    });

    await connection.commit();
    return {
      courseId,
      sectionIdByKey: Object.fromEntries(sectionKeyToId.entries())
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function loadBlogForShareUpdate(
  connection: PoolConnection,
  blogId: number
): Promise<{
  createdByUserId: number;
  title: string;
  visibilityScope: KnowledgeCentreVisibilityScope;
  publicationStatus: KnowledgeCentrePublicationStatus;
}> {
  const [rows] = await connection.query<BlogRow[]>(
    `
      SELECT blogId, createdByUserId, title, visibilityScope, publicationStatus
      FROM knowledge_centre_blog
      WHERE blogId = ?
      LIMIT 1
      FOR UPDATE
    `,
    [blogId]
  );

  const row = rows[0];
  const createdByUserId = toPositiveInteger(row?.createdByUserId);
  if (!createdByUserId) {
    throw new Error("Blog could not be found.");
  }

  return {
    createdByUserId,
    title: toText(row.title),
    visibilityScope:
      (toNullableText(row.visibilityScope) as KnowledgeCentreVisibilityScope | null) ??
      knowledgeCentreVisibility.PUBLIC,
    publicationStatus:
      (toNullableText(row.publicationStatus) as KnowledgeCentrePublicationStatus | null) ??
      knowledgeCentrePublicationStatus.DRAFT
  };
}

export async function shareKnowledgeCentreBlog(
  blogId: number,
  recipientUserId: number,
  sessionMember: SessionMemberContext
): Promise<void> {
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    throw new Error("Only tutors can share blogs.");
  }

  const shareTargets = await getKnowledgeCentreBlogShareTargets(sessionMember.userId);
  if (!shareTargets.some((target) => target.userId === recipientUserId)) {
    throw new Error("Choose one of your current students or parents.");
  }

  const connection = await getPool().getConnection();
  let blogTitle = "Blog";
  let visibilityScope: KnowledgeCentreVisibilityScope = knowledgeCentreVisibility.PUBLIC;

  try {
    await connection.beginTransaction();

    const blog = await loadBlogForShareUpdate(connection, blogId);
    blogTitle = blog.title;
    visibilityScope = blog.visibilityScope;

    if (blog.createdByUserId !== sessionMember.userId) {
      throw new Error("You can only share your own blogs.");
    }

    if (blog.publicationStatus !== knowledgeCentrePublicationStatus.APPROVED) {
      throw new Error("Only approved blogs can be shared.");
    }

    if (
      blog.visibilityScope !== knowledgeCentreVisibility.PUBLIC &&
      blog.visibilityScope !== knowledgeCentreVisibility.PRIVATE
    ) {
      throw new Error("Only public or private blogs can be shared this way.");
    }

    if (blog.visibilityScope === knowledgeCentreVisibility.PRIVATE) {
      await connection.execute(
        `
          INSERT INTO knowledge_centre_blog_share (
            blogId,
            sharedUserId,
            sharedByUserId
          ) VALUES (?, ?, ?)
          ON DUPLICATE KEY UPDATE
            sharedByUserId = VALUES(sharedByUserId),
            updatedAt = CURRENT_TIMESTAMP
        `,
        [blogId, recipientUserId, sessionMember.userId]
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const visibilityLabel =
    visibilityScope === knowledgeCentreVisibility.PRIVATE ? "private blog" : "blog";
  await sendMailMessageForUser({
    senderUserId: sessionMember.userId,
    recipientId: recipientUserId,
    recipientKind: "user",
    message:
      `A tutor has shared the ${visibilityLabel} "${blogTitle}" with you.` +
      `\n\nOpen blog: ${knowledgeCentreBlogRoute(blogId)}`
  });
}

export async function revokeKnowledgeCentrePrivateBlogShare(
  blogId: number,
  sharedUserId: number,
  sessionMember: SessionMemberContext
): Promise<void> {
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    throw new Error("Only tutors can revoke blog access.");
  }

  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const blog = await loadBlogForShareUpdate(connection, blogId);
    if (blog.createdByUserId !== sessionMember.userId) {
      throw new Error("You can only manage sharing for your own blogs.");
    }

    if (blog.visibilityScope !== knowledgeCentreVisibility.PRIVATE) {
      throw new Error("Only private blogs can revoke shared access.");
    }

    await connection.execute(
      `
        DELETE FROM knowledge_centre_blog_share
        WHERE blogId = ?
          AND sharedUserId = ?
      `,
      [blogId, sharedUserId]
    );

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function saveKnowledgeCentreBlogReview(
  blogId: number,
  input: unknown,
  sessionMember: SessionMemberContext
): Promise<void> {
  const parsed = knowledgeCentreReviewSchema.parse(input);
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<RowDataPacket[]>(
      "SELECT createdByUserId FROM knowledge_centre_blog WHERE blogId = ? LIMIT 1",
      [blogId]
    );
    const ownerUserId = toPositiveInteger(rows[0]?.createdByUserId);
    if (!ownerUserId) {
      throw new Error("Blog could not be found.");
    }

    if (ownerUserId === sessionMember.userId) {
      throw new Error("You cannot review your own blog.");
    }

    await connection.execute(
      `
        INSERT INTO knowledge_centre_blog_review (blogId, reviewerUserId, rating, comment)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          rating = VALUES(rating),
          comment = VALUES(comment),
          updatedAt = CURRENT_TIMESTAMP
      `,
      [blogId, sessionMember.userId, parsed.rating, parsed.comment]
    );

    await refreshBlogRatingSummary(connection, blogId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function saveKnowledgeCentreCourseReview(
  courseId: number,
  input: unknown,
  sessionMember: SessionMemberContext
): Promise<void> {
  const parsed = knowledgeCentreReviewSchema.parse(input);
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<RowDataPacket[]>(
      "SELECT createdByUserId FROM knowledge_centre_course WHERE courseId = ? LIMIT 1",
      [courseId]
    );
    const ownerUserId = toPositiveInteger(rows[0]?.createdByUserId);
    if (!ownerUserId) {
      throw new Error("Course could not be found.");
    }

    if (ownerUserId === sessionMember.userId) {
      throw new Error("You cannot review your own course.");
    }

    await connection.execute(
      `
        INSERT INTO knowledge_centre_course_review (courseId, reviewerUserId, rating, comment)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          rating = VALUES(rating),
          comment = VALUES(comment),
          updatedAt = CURRENT_TIMESTAMP
      `,
      [courseId, sessionMember.userId, parsed.rating, parsed.comment]
    );

    await refreshCourseRatingSummary(connection, courseId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function saveKnowledgeCentreBlogReviewReply(
  reviewId: number,
  input: unknown,
  sessionMember: SessionMemberContext
): Promise<void> {
  const parsed = knowledgeCentreReplySchema.parse(input);
  const rows = await query<DbRow & { createdByUserId?: unknown }>(
    `
      SELECT b.createdByUserId
      FROM knowledge_centre_blog_review r
      INNER JOIN knowledge_centre_blog b ON b.blogId = r.blogId
      WHERE r.blogReviewId = ?
      LIMIT 1
    `,
    [reviewId]
  );

  const ownerUserId = toPositiveInteger(rows[0]?.createdByUserId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!ownerUserId) {
    throw new Error("Review could not be found.");
  }

  if (!roleFlags.isAdmin && ownerUserId !== sessionMember.userId) {
    throw new Error("Only the content creator or an admin can reply to this review.");
  }

  await execute(
    `
      INSERT INTO knowledge_centre_blog_review_reply (blogReviewId, repliedByUserId, comment)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
        repliedByUserId = VALUES(repliedByUserId),
        comment = VALUES(comment),
        updatedAt = CURRENT_TIMESTAMP
    `,
    [reviewId, sessionMember.userId, parsed.comment]
  );
}

export async function saveKnowledgeCentreCourseReviewReply(
  reviewId: number,
  input: unknown,
  sessionMember: SessionMemberContext
): Promise<void> {
  const parsed = knowledgeCentreReplySchema.parse(input);
  const rows = await query<DbRow & { createdByUserId?: unknown }>(
    `
      SELECT c.createdByUserId
      FROM knowledge_centre_course_review r
      INNER JOIN knowledge_centre_course c ON c.courseId = r.courseId
      WHERE r.courseReviewId = ?
      LIMIT 1
    `,
    [reviewId]
  );

  const ownerUserId = toPositiveInteger(rows[0]?.createdByUserId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!ownerUserId) {
    throw new Error("Review could not be found.");
  }

  if (!roleFlags.isAdmin && ownerUserId !== sessionMember.userId) {
    throw new Error("Only the content creator or an admin can reply to this review.");
  }

  await execute(
    `
      INSERT INTO knowledge_centre_course_review_reply (courseReviewId, repliedByUserId, comment)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
        repliedByUserId = VALUES(repliedByUserId),
        comment = VALUES(comment),
        updatedAt = CURRENT_TIMESTAMP
    `,
    [reviewId, sessionMember.userId, parsed.comment]
  );
}

export async function deleteKnowledgeCentreImage(
  mediaId: number,
  sessionMember: SessionMemberContext
): Promise<void> {
  const viewer = await resolveViewerContext(sessionMember);
  const rows = await query<ImageLibraryRow>(
    `
      SELECT mediaId, userId
      FROM user_media_profile
      WHERE mediaId = ?
        AND mediaCatId = ?
        AND mediaTypeId = ?
      LIMIT 1
    `,
    [mediaId, mediaCategory.BLOG_IMAGES, mediaType.BLOG_IMAGE]
  );

  const ownerUserId = toPositiveInteger(rows[0]?.userId);
  if (!ownerUserId) {
    throw new Error("Blog image could not be found.");
  }

  if (!viewer.isAdmin && ownerUserId !== sessionMember.userId) {
    throw new Error("You can only delete your own images.");
  }

  const usageRows = await query<DbRow & { total?: unknown }>(
    "SELECT COUNT(*) AS total FROM knowledge_centre_image_usage WHERE mediaId = ?",
    [mediaId]
  );

  if ((toPositiveInteger(usageRows[0]?.total) ?? 0) > 0) {
    throw new Error("This image cannot be deleted while it is used by a blog or course.");
  }

  const variantRows = await query<ImageVariantRow>(
    `
      SELECT variantType, fileSuffix
      FROM knowledge_centre_image_variant
      WHERE mediaId = ?
    `,
    [mediaId]
  );

  await execute("DELETE FROM knowledge_centre_image_tag WHERE mediaId = ?", [mediaId]);
  await execute("DELETE FROM knowledge_centre_image_profile WHERE mediaId = ?", [mediaId]);
  await execute("DELETE FROM knowledge_centre_image_variant WHERE mediaId = ?", [mediaId]);
  await deleteMediaById({
    userId: ownerUserId,
    mediaId,
    mediaCatId: mediaCategory.BLOG_IMAGES
  });

  await Promise.all(
    variantRows.map(async (row) => {
      const variantType = isKnowledgeCentreImageVariantType(row.variantType) ? row.variantType : null;
      const fileSuffix = toNullableText(row.fileSuffix);
      if (!variantType || !fileSuffix) {
        return;
      }

      await deleteKnowledgeCentreImageVariantObject({
        mediaId,
        userId: ownerUserId,
        variantType,
        fileSuffix
      }).catch(() => undefined);
    })
  );
}
