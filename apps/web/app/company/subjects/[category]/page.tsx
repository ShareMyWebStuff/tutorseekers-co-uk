import { notFound } from "next/navigation";

const subjectCategories = {
  academic: "Academic Subjects",
  it: "IT Subjects",
  lifestyle: "Lifestyle Subjects",
  professional: "Professional Subjects",
  all: "All Subjects"
} as const;

type SubjectCategory = keyof typeof subjectCategories;

type SubjectCategoryPageProps = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return Object.keys(subjectCategories).map((category) => ({ category }));
}

export default async function SubjectCategoryPage({ params }: SubjectCategoryPageProps) {
  const { category } = await params;

  if (!(category in subjectCategories)) {
    notFound();
  }

  const title = subjectCategories[category as SubjectCategory];

  return (
    <main className="flex-1">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Placeholder page. Subject listings for {title.toLowerCase()} will be added here.
          </p>
        </div>
      </section>
    </main>
  );
}
