export const SUBJECT_CATEGORY_SLUGS = [
  "all",
  "academic",
  "it",
  "lifestyle",
  "professional"
] as const;

export type SubjectCategorySlug = (typeof SUBJECT_CATEGORY_SLUGS)[number];

export const SUBJECT_CATEGORY_LABELS: Record<SubjectCategorySlug, string> = {
  all: "All",
  academic: "Academic",
  it: "IT",
  lifestyle: "Lifestyle",
  professional: "Professional"
};

export function isSubjectCategorySlug(value: string): value is SubjectCategorySlug {
  return SUBJECT_CATEGORY_SLUGS.includes(value as SubjectCategorySlug);
}

export function getCategoryLabelFromSlug(slug: SubjectCategorySlug): string {
  return SUBJECT_CATEGORY_LABELS[slug];
}

export function getCategorySlugFromLabel(label: string): SubjectCategorySlug | null {
  const normalized = label.trim().toLowerCase();

  for (const slug of SUBJECT_CATEGORY_SLUGS) {
    if (SUBJECT_CATEGORY_LABELS[slug].toLowerCase() === normalized) {
      return slug;
    }
  }

  return null;
}
