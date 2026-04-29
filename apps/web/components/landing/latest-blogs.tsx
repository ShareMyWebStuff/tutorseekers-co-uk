import Link from "next/link";

import { KnowledgeCenterBlogCard } from "@/components/landing/knowledge-center-blog-card";
import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { Button } from "@/components/ui/button";
import { marketingPrimaryCtaClass } from "@/lib/marketing/cta-styles";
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
    <section className="border-b border-[#D9E2EC] bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow={latestBlogsCopy.eyebrow}
          title={
            <>
              <span className="text-[#1FA7A0]">Helpful reading</span> between lessons
            </>
          }
          description={latestBlogsCopy.description}
        />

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

        <div className="mt-10 flex justify-center">
          <Button asChild size="lg" className={`min-w-[13.5rem] ${marketingPrimaryCtaClass}`}>
            <Link href="http://localhost:3000/knowledge-centre">View all articles</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
