import "server-only";

import { unstable_cache } from "next/cache";

import { query, type DbRow } from "@acme/db";

import type { SubjectBrowseRow, SubjectCategoryOption } from "@/lib/company-subjects-types";
import {
  getCategoryLabelFromSlug,
  getCategorySlugFromLabel,
  type SubjectCategorySlug
} from "@/lib/subject-categories";

type CategoryOptionRow = DbRow & {
  categoryId: number;
  category: string;
};

type SubjectBrowseQueryRow = DbRow & {
  subjectId: number;
  subject: string;
  categoryId: number;
  category: string;
  area: string | null;
  subArea: string | null;
};

const FALLBACK_ALL_OPTION: SubjectCategoryOption = {
  categoryId: 0,
  category: "All",
  slug: "all"
};

async function loadSubjectCategoryOptions(): Promise<SubjectCategoryOption[]> {
  const rows = await query<CategoryOptionRow>(
    `
      SELECT MIN(categoryId) AS categoryId, category
      FROM sub_category
      GROUP BY category
      ORDER BY category ASC
    `
  );

  const optionsFromDb: SubjectCategoryOption[] = [];

  for (const row of rows) {
    const slug = getCategorySlugFromLabel(row.category);
    if (!slug || slug === "all") {
      continue;
    }

    optionsFromDb.push({
      categoryId: row.categoryId,
      category: row.category,
      slug
    });
  }

  return [FALLBACK_ALL_OPTION, ...optionsFromDb];
}

export const getSubjectCategoryOptions = unstable_cache(
  loadSubjectCategoryOptions,
  ["subject-category-options"],
  {
    revalidate: 3600,
    tags: ["subjects", "subject-categories"]
  }
);

async function loadSubjectsForCategory(
  selectedSlug: SubjectCategorySlug
): Promise<SubjectBrowseRow[]> {
  const selectedCategory = getCategoryLabelFromSlug(selectedSlug);

  const baseSql = `
    SELECT DISTINCT
      s.subjectId,
      s.subject,
      sc.categoryId,
      sc.category,
      sc.area,
      sc.subArea
    FROM sub_subject s
    INNER JOIN sub_subject_link ss ON s.subjectId = ss.subjectId
    INNER JOIN sub_level_title slt ON ss.levelId = slt.levelId
    INNER JOIN sub_category sc ON ss.categoryId = sc.categoryId
  `;

  const sql =
    selectedSlug === "all"
      ? `${baseSql} ORDER BY sc.category ASC, sc.area ASC, sc.subArea ASC, s.subject ASC`
      : `${baseSql} WHERE sc.category = ? ORDER BY sc.category ASC, sc.area ASC, sc.subArea ASC, s.subject ASC`;

  const params = selectedSlug === "all" ? [] : [selectedCategory];

  const rows = await query<SubjectBrowseQueryRow>(sql, params);

  return rows.map((row) => ({
    subjectId: row.subjectId,
    subject: row.subject,
    categoryId: row.categoryId,
    category: row.category,
    area: row.area?.trim() || "General",
    subArea: row.subArea?.trim() || "General"
  }));
}

export async function getSubjectsForCategory(
  selectedSlug: SubjectCategorySlug
): Promise<SubjectBrowseRow[]> {
  return unstable_cache(
    () => loadSubjectsForCategory(selectedSlug),
    ["subjects-for-category", selectedSlug],
    {
      revalidate: 3600,
      tags: ["subjects", "subject-categories", `subject-category:${selectedSlug}`]
    }
  )();
}
