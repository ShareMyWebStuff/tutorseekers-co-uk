import { notFound } from "next/navigation";

import { SubjectsBrowser } from "@/components/company/subjects/subjects-browser";
import { getSubjectCategoryOptions, getSubjectsForCategory } from "@/lib/db/company-subjects";
import {
  getCategoryLabelFromSlug,
  isSubjectCategorySlug,
  SUBJECT_CATEGORY_SLUGS,
  type SubjectCategorySlug
} from "@/lib/subject-categories";

export const runtime = "nodejs";
export const revalidate = 3600;
export const dynamicParams = false;

type SubjectCategoryPageProps = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return SUBJECT_CATEGORY_SLUGS.map((category) => ({ category }));
}

export default async function SubjectCategoryPage({ params }: SubjectCategoryPageProps) {
  const { category } = await params;

  if (!isSubjectCategorySlug(category)) {
    notFound();
  }

  const selectedCategorySlug = category as SubjectCategorySlug;
  const selectedCategoryLabel = getCategoryLabelFromSlug(selectedCategorySlug);

  const [categoryOptions, subjectRows] = await Promise.all([
    getSubjectCategoryOptions(),
    getSubjectsForCategory(selectedCategorySlug)
  ]);

  const optionsWithSelected =
    selectedCategorySlug !== "all" && !categoryOptions.some((option) => option.slug === selectedCategorySlug)
      ? [
          ...categoryOptions,
          {
            categoryId: -1,
            category: selectedCategoryLabel,
            slug: selectedCategorySlug
          }
        ]
      : categoryOptions;

  return (
    <main className="flex-1 bg-background">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
        <SubjectsBrowser
          categoryOptions={optionsWithSelected}
          selectedCategorySlug={selectedCategorySlug}
          rows={subjectRows}
        />
      </section>
    </main>
  );
}
