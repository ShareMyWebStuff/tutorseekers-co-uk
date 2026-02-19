import type { SubjectCategorySlug } from "@/lib/subject-categories";

export type SubjectCategoryOption = {
  categoryId: number;
  category: string;
  slug: SubjectCategorySlug;
};

export type SubjectBrowseRow = {
  subjectId: number;
  subject: string;
  categoryId: number;
  category: string;
  area: string;
  subArea: string;
};
