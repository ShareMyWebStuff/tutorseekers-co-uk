import type { DbRow } from "@acme/db";

import { logInfo, logSuccess, logWarn } from "../../../logger.js";
import { knowledgeCentreSeedCourses } from "../content/knowledge-centre/index.js";
import type {
  KnowledgeCentreSeedCourse,
  KnowledgeCentreSeedLesson,
  KnowledgeCentreSeedSection
} from "../content/knowledge-centre/index.js";
import type { SeedConfig, SeedDb } from "../types.js";
import { tableExists } from "../utils/db.js";

const KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID = 999999;

type SubjectRow = DbRow & {
  subjectId?: unknown;
};

type LevelRow = DbRow & {
  subLevelId?: unknown;
  levelItem?: unknown;
};

type CourseRow = DbRow & {
  courseId?: unknown;
};

type SectionRow = DbRow & {
  courseSectionId?: unknown;
  sectionTitle?: unknown;
};

type BlogRow = DbRow & {
  blogId?: unknown;
  title?: unknown;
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

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeValue(value: string): string {
  return value.trim().toLowerCase();
}

function uniqueValues(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values.map((item) => item.trim()).filter((item) => item.length > 0)) {
    const normalized = normalizeValue(value);
    if (seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    result.push(value);
  }

  return result;
}

async function ensureKnowledgeCentreTables(db: SeedDb): Promise<boolean> {
  const requiredTables = [
    "sub_subject",
    "sub_level_item",
    "knowledge_centre_course",
    "knowledge_centre_course_level",
    "knowledge_centre_course_tag",
    "knowledge_centre_course_section",
    "knowledge_centre_blog",
    "knowledge_centre_blog_level",
    "knowledge_centre_blog_tag",
    "knowledge_centre_image_usage"
  ] as const;

  for (const tableName of requiredTables) {
    if (!(await tableExists(db, tableName))) {
      logWarn(`seedKnowledgeCentreContent: skipped (${tableName} not found).`);
      return false;
    }
  }

  return true;
}

async function resolveSubjectId(db: SeedDb, subjectName: string): Promise<number> {
  const rows = await db.query<SubjectRow>(
    `
      SELECT subjectId
      FROM sub_subject
      WHERE subject = ?
      LIMIT 1
    `,
    [subjectName]
  );

  const subjectId = toPositiveInteger(rows[0]?.subjectId);
  if (!subjectId) {
    throw new Error(`Knowledge Centre seed subject "${subjectName}" could not be found.`);
  }

  return subjectId;
}

async function resolveLevelIds(db: SeedDb, levelMatchers: string[]): Promise<number[]> {
  const matchers = uniqueValues(levelMatchers).map((item) => normalizeValue(item));
  const rows = await db.query<LevelRow>(
    `
      SELECT subLevelId, levelItem
      FROM sub_level_item
      ORDER BY orderAsc ASC, subLevelId ASC
    `
  );

  const resolved = rows
    .filter((row) => {
      const label = normalizeValue(toText(row.levelItem));
      return matchers.some((matcher) => label === matcher || label.startsWith(matcher));
    })
    .map((row) => toPositiveInteger(row.subLevelId))
    .filter((value): value is number => Boolean(value));

  if (resolved.length === 0) {
    throw new Error(
      `Knowledge Centre seed levels could not be found for matchers: ${levelMatchers.join(", ")}`
    );
  }

  return [...new Set(resolved)];
}

async function findCourseId(db: SeedDb, title: string): Promise<number | null> {
  const rows = await db.query<CourseRow>(
    `
      SELECT courseId
      FROM knowledge_centre_course
      WHERE createdByUserId = ?
        AND title = ?
      LIMIT 1
    `,
    [KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID, title]
  );

  return toPositiveInteger(rows[0]?.courseId);
}

async function upsertCourse(
  db: SeedDb,
  course: KnowledgeCentreSeedCourse,
  subjectId: number
): Promise<number> {
  const existingCourseId = await findCourseId(db, course.title);
  const status = course.publicationStatus;
  const hasHeaderImage = course.headerImageSlug !== null;

  if (hasHeaderImage) {
    logInfo(
      `seedKnowledgeCentreContent: course header image slug "${course.headerImageSlug}" is retained for app-side static fallback on ${course.slug}.`
    );
  }

  if (existingCourseId) {
    await db.query(
      `
        UPDATE knowledge_centre_course
        SET subjectId = ?,
            headerImageMediaId = NULL,
            title = ?,
            shortDescription = ?,
            visibilityScope = ?,
            publicationStatus = ?,
            rejectionReason = NULL,
            submittedAt = CASE WHEN ? IN ('A', 'P') THEN COALESCE(submittedAt, UTC_TIMESTAMP()) ELSE NULL END,
            verifiedByUserId = CASE WHEN ? = 'A' THEN ? ELSE NULL END,
            verifiedAt = CASE WHEN ? = 'A' THEN COALESCE(verifiedAt, UTC_TIMESTAMP()) ELSE NULL END
        WHERE courseId = ?
      `,
      [
        subjectId,
        course.title,
        course.summary,
        course.visibilityScope,
        status,
        status,
        status,
        KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID,
        status,
        existingCourseId
      ]
    );

    return existingCourseId;
  }

  await db.query(
    `
      INSERT INTO knowledge_centre_course (
        createdByUserId,
        subjectId,
        headerImageMediaId,
        title,
        shortDescription,
        visibilityScope,
        publicationStatus,
        rejectionReason,
        submittedAt,
        verifiedByUserId,
        verifiedAt
      ) VALUES (
        ?,
        ?,
        NULL,
        ?,
        ?,
        ?,
        ?,
        NULL,
        CASE WHEN ? IN ('A', 'P') THEN UTC_TIMESTAMP() ELSE NULL END,
        CASE WHEN ? = 'A' THEN ? ELSE NULL END,
        CASE WHEN ? = 'A' THEN UTC_TIMESTAMP() ELSE NULL END
      )
    `,
    [
      KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID,
      subjectId,
      course.title,
      course.summary,
      course.visibilityScope,
      status,
      status,
      status,
      KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID,
      status
    ]
  );

  const insertedCourseId = await findCourseId(db, course.title);
  if (!insertedCourseId) {
    throw new Error(`Knowledge Centre seed course "${course.title}" could not be created.`);
  }

  return insertedCourseId;
}

async function replaceCourseLevels(db: SeedDb, courseId: number, levelIds: number[]): Promise<void> {
  await db.query("DELETE FROM knowledge_centre_course_level WHERE courseId = ?", [courseId]);

  for (const levelId of levelIds) {
    await db.query(
      "INSERT INTO knowledge_centre_course_level (courseId, subLevelId) VALUES (?, ?)",
      [courseId, levelId]
    );
  }
}

async function replaceCourseTags(db: SeedDb, courseId: number, tags: string[]): Promise<void> {
  await db.query("DELETE FROM knowledge_centre_course_tag WHERE courseId = ?", [courseId]);

  for (const tag of uniqueValues(tags)) {
    await db.query(
      `
        INSERT INTO knowledge_centre_course_tag (courseId, tagValue, tagNormalized)
        VALUES (?, ?, ?)
      `,
      [courseId, tag, normalizeValue(tag)]
    );
  }
}

async function syncSections(
  db: SeedDb,
  courseId: number,
  sections: KnowledgeCentreSeedSection[]
): Promise<Map<string, number>> {
  const existingRows = await db.query<SectionRow>(
    `
      SELECT courseSectionId, sectionTitle
      FROM knowledge_centre_course_section
      WHERE courseId = ?
    `,
    [courseId]
  );

  const existingByTitle = new Map<string, number>();
  for (const row of existingRows) {
    const sectionId = toPositiveInteger(row.courseSectionId);
    const title = toText(row.sectionTitle);
    if (sectionId && title.length > 0) {
      existingByTitle.set(title, sectionId);
    }
  }

  const sectionIdBySlug = new Map<string, number>();
  const keepTitles = new Set<string>();

  for (const section of [...sections].sort((left, right) => left.sortOrder - right.sortOrder)) {
    keepTitles.add(section.title);
    const existingSectionId = existingByTitle.get(section.title);

    if (existingSectionId) {
      await db.query(
        `
          UPDATE knowledge_centre_course_section
          SET sectionTitle = ?, sortOrder = ?
          WHERE courseSectionId = ?
            AND courseId = ?
        `,
        [section.title, section.sortOrder, existingSectionId, courseId]
      );
      sectionIdBySlug.set(section.slug, existingSectionId);
      continue;
    }

    await db.query(
      `
        INSERT INTO knowledge_centre_course_section (courseId, sectionTitle, sortOrder)
        VALUES (?, ?, ?)
      `,
      [courseId, section.title, section.sortOrder]
    );

    const refreshedSectionRows = await db.query<SectionRow>(
      `
        SELECT courseSectionId
        FROM knowledge_centre_course_section
        WHERE courseId = ?
          AND sectionTitle = ?
        LIMIT 1
      `,
      [courseId, section.title]
    );

    const insertedSectionId = toPositiveInteger(refreshedSectionRows[0]?.courseSectionId);
    if (!insertedSectionId) {
      throw new Error(`Knowledge Centre seed section "${section.title}" could not be created.`);
    }

    sectionIdBySlug.set(section.slug, insertedSectionId);
  }

  for (const row of existingRows) {
    const sectionId = toPositiveInteger(row.courseSectionId);
    const title = toText(row.sectionTitle);
    if (!sectionId || title.length === 0 || keepTitles.has(title)) {
      continue;
    }

    await db.query(
      `
        UPDATE knowledge_centre_blog
        SET courseSectionId = NULL
        WHERE courseId = ?
          AND courseSectionId = ?
      `,
      [courseId, sectionId]
    );

    await db.query(
      `
        DELETE FROM knowledge_centre_course_section
        WHERE courseId = ?
          AND courseSectionId = ?
      `,
      [courseId, sectionId]
    );
  }

  return sectionIdBySlug;
}

async function findBlogId(db: SeedDb, title: string): Promise<number | null> {
  const rows = await db.query<BlogRow>(
    `
      SELECT blogId
      FROM knowledge_centre_blog
      WHERE createdByUserId = ?
        AND title = ?
      LIMIT 1
    `,
    [KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID, title]
  );

  return toPositiveInteger(rows[0]?.blogId);
}

async function replaceBlogLevels(db: SeedDb, blogId: number, levelIds: number[]): Promise<void> {
  await db.query("DELETE FROM knowledge_centre_blog_level WHERE blogId = ?", [blogId]);

  for (const levelId of levelIds) {
    await db.query(
      "INSERT INTO knowledge_centre_blog_level (blogId, subLevelId) VALUES (?, ?)",
      [blogId, levelId]
    );
  }
}

async function replaceBlogTags(db: SeedDb, blogId: number, tags: string[]): Promise<void> {
  await db.query("DELETE FROM knowledge_centre_blog_tag WHERE blogId = ?", [blogId]);

  for (const tag of uniqueValues(tags)) {
    await db.query(
      `
        INSERT INTO knowledge_centre_blog_tag (blogId, tagValue, tagNormalized)
        VALUES (?, ?, ?)
      `,
      [blogId, tag, normalizeValue(tag)]
    );
  }
}

async function resetBlogImageUsage(db: SeedDb, blogId: number): Promise<void> {
  await db.query("DELETE FROM knowledge_centre_image_usage WHERE blogId = ?", [blogId]);
}

async function resetCourseImageUsage(db: SeedDb, courseId: number): Promise<void> {
  await db.query("DELETE FROM knowledge_centre_image_usage WHERE courseId = ?", [courseId]);
}

async function upsertLesson(
  db: SeedDb,
  courseId: number,
  subjectId: number,
  levelIds: number[],
  sectionIdBySlug: Map<string, number>,
  lesson: KnowledgeCentreSeedLesson,
  courseVisibilityScope: KnowledgeCentreSeedCourse["visibilityScope"],
  coursePublicationStatus: KnowledgeCentreSeedCourse["publicationStatus"]
): Promise<number> {
  if (lesson.headerImageSlug !== null || lesson.contentImageSlugs.length > 0) {
    logWarn(`seedKnowledgeCentreContent: image placeholders ignored for lesson ${lesson.slug}.`);
  }

  const sectionId = sectionIdBySlug.get(lesson.sectionSlug);
  if (!sectionId) {
    throw new Error(`Knowledge Centre seed section "${lesson.sectionSlug}" was not resolved for ${lesson.slug}.`);
  }

  const existingBlogId = await findBlogId(db, lesson.title);
  const contentJson = JSON.stringify(lesson.content);

  if (existingBlogId) {
    await db.query(
      `
        UPDATE knowledge_centre_blog
        SET courseId = ?,
            courseSectionId = ?,
            subjectId = ?,
            headerImageMediaId = NULL,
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
        courseId,
        sectionId,
        subjectId,
        lesson.title,
        lesson.summary,
        contentJson,
        courseVisibilityScope,
        coursePublicationStatus,
        lesson.sortOrder,
        coursePublicationStatus,
        existingBlogId
      ]
    );

    await replaceBlogLevels(db, existingBlogId, levelIds);
    await replaceBlogTags(db, existingBlogId, lesson.tags);
    await resetBlogImageUsage(db, existingBlogId);
    return existingBlogId;
  }

  await db.query(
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
      ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'A' THEN UTC_TIMESTAMP() ELSE NULL END)
    `,
    [
      KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID,
      courseId,
      sectionId,
      subjectId,
      lesson.title,
      lesson.summary,
      contentJson,
      courseVisibilityScope,
      coursePublicationStatus,
      lesson.sortOrder,
      coursePublicationStatus
    ]
  );

  const insertedBlogId = await findBlogId(db, lesson.title);
  if (!insertedBlogId) {
    throw new Error(`Knowledge Centre seed lesson "${lesson.title}" could not be created.`);
  }

  await replaceBlogLevels(db, insertedBlogId, levelIds);
  await replaceBlogTags(db, insertedBlogId, lesson.tags);
  await resetBlogImageUsage(db, insertedBlogId);

  return insertedBlogId;
}

async function deleteBlogArtifacts(db: SeedDb, blogId: number): Promise<void> {
  await db.query("DELETE FROM knowledge_centre_blog_review_reply WHERE blogReviewId IN (SELECT blogReviewId FROM knowledge_centre_blog_review WHERE blogId = ?)", [
    blogId
  ]).catch(() => undefined);
  await db.query("DELETE FROM knowledge_centre_blog_review WHERE blogId = ?", [blogId]).catch(() => undefined);
  await db.query("DELETE FROM knowledge_centre_blog_tag WHERE blogId = ?", [blogId]);
  await db.query("DELETE FROM knowledge_centre_blog_level WHERE blogId = ?", [blogId]);
  await db.query("DELETE FROM knowledge_centre_image_usage WHERE blogId = ?", [blogId]);
  await db.query("DELETE FROM knowledge_centre_blog WHERE blogId = ?", [blogId]);
}

async function removeStaleCourseLessons(
  db: SeedDb,
  courseId: number,
  lessons: KnowledgeCentreSeedLesson[]
): Promise<void> {
  const keepTitles = new Set(lessons.map((lesson) => lesson.title));
  const rows = await db.query<BlogRow>(
    `
      SELECT blogId, title
      FROM knowledge_centre_blog
      WHERE courseId = ?
        AND createdByUserId = ?
    `,
    [courseId, KNOWLEDGE_CENTRE_SEED_AUTHOR_USER_ID]
  );

  for (const row of rows) {
    const blogId = toPositiveInteger(row.blogId);
    const title = toText(row.title);
    if (!blogId || keepTitles.has(title)) {
      continue;
    }

    await deleteBlogArtifacts(db, blogId);
  }
}

async function refreshCourseBlogCount(db: SeedDb, courseId: number): Promise<void> {
  await db.query(
    `
      UPDATE knowledge_centre_course
      SET numberOfBlogsContained = (
        SELECT COUNT(*)
        FROM knowledge_centre_blog
        WHERE courseId = ?
      )
      WHERE courseId = ?
    `,
    [courseId, courseId]
  );
}

async function seedCourse(db: SeedDb, course: KnowledgeCentreSeedCourse): Promise<void> {
  const subjectId = await resolveSubjectId(db, course.subjectName);
  const levelIds = await resolveLevelIds(db, course.levelMatchers);
  const courseId = await upsertCourse(db, course, subjectId);

  await replaceCourseLevels(db, courseId, levelIds);
  await replaceCourseTags(db, courseId, course.tags);
  const sectionIdBySlug = await syncSections(db, courseId, course.sections);
  await removeStaleCourseLessons(db, courseId, course.lessons);

  for (const lesson of [...course.lessons].sort((left, right) => {
    if (left.sectionSlug !== right.sectionSlug) {
      return left.sectionSlug.localeCompare(right.sectionSlug);
    }

    return left.sortOrder - right.sortOrder;
  })) {
    await upsertLesson(
      db,
      courseId,
      subjectId,
      levelIds,
      sectionIdBySlug,
      lesson,
      course.visibilityScope,
      course.publicationStatus
    );
  }

  await resetCourseImageUsage(db, courseId);
  await refreshCourseBlogCount(db, courseId);
  logSuccess(`seedKnowledgeCentreContent: synced ${course.title} with ${course.lessons.length} lessons.`);
}

export async function seedKnowledgeCentreContent(db: SeedDb, _config: SeedConfig): Promise<void> {
  logInfo("seedKnowledgeCentreContent: start");

  if (!(await ensureKnowledgeCentreTables(db))) {
    return;
  }

  for (const course of knowledgeCentreSeedCourses) {
    await seedCourse(db, course);
  }

  logInfo("seedKnowledgeCentreContent: complete");
}
