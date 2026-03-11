import { KnowledgeCenterBlogCard } from "@/components/landing/knowledge-center-blog-card";
import { blogsRoute } from "@/lib/service-routes";

const blogData = [
  {
    key: "study-routines",
    img: "/knowledge-center/math-1.jpg",
    alt: "Math study blog image",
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
    alt: "Languages study blog image",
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
    alt: "Physics study blog image",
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
    <section className="bg-[#e7e9ec] py-14 sm:py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <h2 className="text-center text-3xl font-semibold text-[#1c4966] sm:text-4xl">
          Latest Knowledge Center Blogs
        </h2>
        <p className="mx-auto mt-4 max-w-3xl text-center text-base leading-7 text-[#1c4966]/90">
          Here at Tutorseekers we want to help students expand their knowledge of the subjects by creating a set of
          study guides. These study guides are totally free and are there to help you. ...
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
