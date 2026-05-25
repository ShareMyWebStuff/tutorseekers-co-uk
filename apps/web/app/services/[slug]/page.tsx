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

export const dynamicParams = false;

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
    <main className="flex-1 bg-background">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
        <div className="rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.08)] sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">TutorSeekers</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Placeholder page. Content for {title.toLowerCase()} will be added here.
          </p>
        </div>
      </section>
    </main>
  );
}
