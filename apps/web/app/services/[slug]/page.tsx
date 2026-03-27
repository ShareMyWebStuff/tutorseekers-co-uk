import { notFound } from "next/navigation";

const serviceSlugs = {
  courses: "Tutor Lead Courses",
  "knowledge-center": "Knowledge Center",
  "student-ads": "Student Ads",
  "study-buddies": "Study Buddies",
  videos: "Video Courses",
  questions: "Questions and Answers"
} as const;

type ServiceSlug = keyof typeof serviceSlugs;

type ServicePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return Object.keys(serviceSlugs).map((slug) => ({ slug }));
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;

  if (!(slug in serviceSlugs)) {
    notFound();
  }

  const title = serviceSlugs[slug as ServiceSlug];

  return (
    <main className="flex-1">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Placeholder page. Content for {title.toLowerCase()} will be added here.
          </p>
        </div>
      </section>
    </main>
  );
}
