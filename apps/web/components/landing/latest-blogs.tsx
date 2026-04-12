import Link from "next/link";

import { KnowledgeCenterBlogCard } from "@/components/landing/knowledge-center-blog-card";
import { Button } from "@/components/ui/button";
import { latestBlogsCopy } from "@/lib/marketing/landing-copy";
import { blogsRoute } from "@/lib/service-routes";

// TODO: Replace this curated placeholder list with a live homepage blog feed when editorial data is available.
const blogData = [
  {
    key: "study-routines",
    img: "/knowledge-center/math-1.jpg",
    alt: "Maths study guide cover image",
    avatarName: "Amy Robinson",
    author: "Amy Robinson",
    publishedDate: "March 12, 2026",
    keywords: ["Maths", "GCSE"],
    title: "How to Build a Study Routine That Actually Sticks",
    description:
      "Simple planning methods and realistic weekly targets that help students stay consistent through exam season.",
    href: blogsRoute
  },
  {
    key: "gcse-maths",
    img: "/knowledge-center/languages-1.jpg",
    alt: "Language learning revision guide cover image",
    avatarName: "David Clarke",
    author: "David Clarke",
    publishedDate: "March 6, 2026",
    keywords: ["Languages", "Study Guide"],
    title: "How to Improve Language Learning Retention",
    description:
      "Practical methods for improving vocabulary retention and confidence when learning a new language.",
    href: blogsRoute
  },
  {
    key: "online-lesson-setup",
    img: "/knowledge-center/physics-1.jpg",
    alt: "Physics revision guide cover image",
    avatarName: "TutorSeekers Team",
    author: "TutorSeekers Team",
    publishedDate: "February 28, 2026",
    keywords: ["Physics", "A-Level"],
    title: "Approaching Physics Questions with Confidence",
    description:
      "A clear framework to break down complex physics questions and improve your exam performance.",
    href: blogsRoute
  }
];

export function LatestBlogsSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary/70">
              {latestBlogsCopy.eyebrow}
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold text-foreground sm:text-4xl">
              {latestBlogsCopy.title}
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
              {latestBlogsCopy.description}
            </p>
          </div>

          <Button
            asChild
            variant="outline"
            className="w-full border-primary/15 bg-white text-primary hover:bg-muted lg:w-auto"
          >
            <Link href={blogsRoute}>View all articles</Link>
          </Button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {blogData.map((blog) => (
            <KnowledgeCenterBlogCard
              className="h-full"
              key={blog.key}
              img={blog.img}
              alt={blog.alt}
              avatarName={blog.avatarName}
              author={blog.author}
              publishedDate={blog.publishedDate}
              keywords={blog.keywords}
              title={blog.title}
              description={blog.description}
              href={blog.href}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
