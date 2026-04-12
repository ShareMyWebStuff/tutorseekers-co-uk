import "server-only";

import { query, type DbRow } from "@acme/db";

export type SubjectSuggestion = {
  subjectId: number;
  subject: string;
};

export type SubjectCategoryInfo = {
  categoryId: number;
  category: string;
  area: string | null;
  subArea: string | null;
};

export type SubjectLevelItem = {
  levelItemId: number;
  levelItemTitle: string;
  order: number;
};

export type SubjectLevelData = {
  levelId: number;
  levelTitle: string;
  items: SubjectLevelItem[];
  categories: SubjectCategoryInfo[];
};

export type SubjectLevelsResponse = {
  subject: {
    subjectId: number;
    subject: string;
  };
  levels: SubjectLevelData[];
};

type SubjectSuggestionRow = DbRow & {
  subjectId: number;
  subject: string;
};

type SubjectLevelsRow = DbRow & {
  subjectId: number;
  subject: string;
  categoryId: number;
  category: string;
  area: string | null;
  subArea: string | null;
  levelId: number;
  levelTitle: string;
  levelItemId: number;
  levelItemTitle: string;
  displayOrder: number;
};

type LevelGroupsRow = DbRow & {
  levelId: number;
  levelTitle: string;
  levelItemId: number;
  levelItemTitle: string;
  displayOrder: number;
};

type NormalizedLevel = SubjectLevelData & {
  seenItems: Set<number>;
  seenCategories: Set<number>;
};

export async function searchSubjectsByQuery(rawQuery: string): Promise<SubjectSuggestion[]> {
  const q = rawQuery.trim();
  if (q.length < 2) {
    return [];
  }

  const prefix = `${q}%`;
  const contains = `%${q}%`;

  const rows = await query<SubjectSuggestionRow>(
    `
      SELECT subjectId, subject
      FROM sub_subject
      WHERE subject LIKE ?
         OR subject LIKE ?
      ORDER BY
        CASE WHEN subject LIKE ? THEN 0 ELSE 1 END,
        subject ASC
      LIMIT 20
    `,
    [prefix, contains, prefix]
  );

  return rows.map((row) => ({
    subjectId: row.subjectId,
    subject: row.subject
  }));
}

export async function getSubjectLevelsBySubjectId(
  subjectId: number
): Promise<SubjectLevelsResponse | null> {
  const rows = await query<SubjectLevelsRow>(
    `
      SELECT
        s.subjectId,
        s.subject,
        sc.categoryId,
        sc.category,
        sc.area,
        sc.subArea,
        slt.levelId,
        slt.levelTitle,
        sli.subLevelId AS levelItemId,
        sli.levelItem AS levelItemTitle,
        sli.orderAsc AS displayOrder
      FROM sub_subject s
      INNER JOIN sub_subject_link ss ON s.subjectId = ss.subjectId
      INNER JOIN sub_level_title slt ON ss.levelId = slt.levelId
      INNER JOIN sub_level_item sli ON ss.levelId = sli.levelId
      INNER JOIN sub_category sc ON ss.categoryId = sc.categoryId
      WHERE s.subjectId = ?
      ORDER BY slt.levelId ASC, sli.orderAsc ASC, sli.subLevelId ASC, sc.categoryId ASC
    `,
    [subjectId]
  );

  if (rows.length === 0) {
    return null;
  }

  const first = rows[0];
  const levelsById = new Map<number, NormalizedLevel>();

  for (const row of rows) {
    const existingLevel = levelsById.get(row.levelId);
    const level =
      existingLevel ??
      ({
        levelId: row.levelId,
        levelTitle: row.levelTitle,
        items: [],
        categories: [],
        seenItems: new Set<number>(),
        seenCategories: new Set<number>()
      } satisfies NormalizedLevel);

    if (!level.seenItems.has(row.levelItemId)) {
      level.items.push({
        levelItemId: row.levelItemId,
        levelItemTitle: row.levelItemTitle,
        order: row.displayOrder
      });
      level.seenItems.add(row.levelItemId);
    }

    if (!level.seenCategories.has(row.categoryId)) {
      level.categories.push({
        categoryId: row.categoryId,
        category: row.category,
        area: row.area,
        subArea: row.subArea
      });
      level.seenCategories.add(row.categoryId);
    }

    levelsById.set(row.levelId, level);
  }

  const levels = Array.from(levelsById.values())
    .sort((left, right) => left.levelId - right.levelId)
    .map((level) => ({
      levelId: level.levelId,
      levelTitle: level.levelTitle,
      items: level.items.sort((left, right) => left.order - right.order),
      categories: level.categories
    }));

  return {
    subject: {
      subjectId: first.subjectId,
      subject: first.subject
    },
    levels
  };
}

export async function getAllSubjectLevelGroups(): Promise<SubjectLevelData[]> {
  const rows = await query<LevelGroupsRow>(
    `
      SELECT DISTINCT
        slt.levelId,
        slt.levelTitle,
        sli.subLevelId AS levelItemId,
        sli.levelItem AS levelItemTitle,
        sli.orderAsc AS displayOrder
      FROM sub_level_title slt
      INNER JOIN sub_level_item sli ON slt.levelId = sli.levelId
      ORDER BY slt.levelId ASC, sli.orderAsc ASC, sli.subLevelId ASC
    `
  );

  const levelsById = new Map<number, NormalizedLevel>();

  for (const row of rows) {
    const existingLevel = levelsById.get(row.levelId);
    const level =
      existingLevel ??
      ({
        levelId: row.levelId,
        levelTitle: row.levelTitle,
        items: [],
        categories: [],
        seenItems: new Set<number>(),
        seenCategories: new Set<number>()
      } satisfies NormalizedLevel);

    if (!level.seenItems.has(row.levelItemId)) {
      level.items.push({
        levelItemId: row.levelItemId,
        levelItemTitle: row.levelItemTitle,
        order: row.displayOrder
      });
      level.seenItems.add(row.levelItemId);
    }

    levelsById.set(row.levelId, level);
  }

  return Array.from(levelsById.values())
    .sort((left, right) => left.levelId - right.levelId)
    .map((level) => ({
      levelId: level.levelId,
      levelTitle: level.levelTitle,
      items: level.items.sort((left, right) => left.order - right.order),
      categories: []
    }));
}
