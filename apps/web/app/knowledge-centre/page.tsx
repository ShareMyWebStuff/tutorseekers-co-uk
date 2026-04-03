export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";

import { KnowledgeCentreBlogCard } from "@/components/knowledge-centre/knowledge-centre-blog-card";
import { KnowledgeCentreCourseCard } from "@/components/knowledge-centre/knowledge-centre-course-card";
import { KnowledgeCentreSearchForm } from "@/components/knowledge-centre/knowledge-centre-search-form";
import { Button } from "@/components/ui/button";
import {
  getKnowledgeCentreSearchContentTypeLabel,
  knowledgeCentreSearchContentType
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreRoute,
  knowledgeCentreCreateRoute
} from "@/lib/knowledge-centre/routes";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getKnowledgeCentreSearchPageData } from "@/lib/knowledge-centre/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentrePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function buildKnowledgeCentreSearchReturnTo(
  searchParams: Record<string, string | string[] | undefined>
): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item.trim().length > 0) {
          query.append(key, item);
        }
      }
      continue;
    }

    if (typeof value === "string" && value.trim().length > 0) {
      query.set(key, value);
    }
  }

  const serialized = query.toString();
  return serialized.length > 0 ? `${knowledgeCentreRoute()}?${serialized}` : knowledgeCentreRoute();
}

export default async function KnowledgeCentrePage({
  searchParams
}: KnowledgeCentrePageProps) {
  const [rawSearchParams, sessionMember] = await Promise.all([
    searchParams,
    getSessionMemberContext()
  ]);

  const pageData = await getKnowledgeCentreSearchPageData(rawSearchParams, sessionMember);
  const showingCourses = pageData.criteria.contentType === knowledgeCentreSearchContentType.COURSES;
  const resultCount = showingCourses ? pageData.courseResults.length : pageData.blogResults.length;
  const resultLabel = getKnowledgeCentreSearchContentTypeLabel(pageData.criteria.contentType).toLowerCase();
  const returnToHref = buildKnowledgeCentreSearchReturnTo(rawSearchParams);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <Button
            asChild
            variant="outline"
            className="justify-self-start border-[#c8d6e2] bg-white text-[#1c4966]"
          >
            <Link href={sessionMember ? memberActivityCenterRoute(sessionMember.userId) : "/"}>
              {sessionMember ? "Back to Activity Centre" : "Back to Home"}
            </Link>
          </Button>

          <Button asChild type="button" className="justify-self-end">
            <Link href={knowledgeCentreCreateRoute()}>Create Course or Blog</Link>
          </Button>
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">
            Knowledge Centre
          </h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Find learning content by subject, level, and tag keywords. Knowledge Centre content can be public, subscriber-only, or shared privately, and courses go live only after admin review.
          </p>
        </div>

        <KnowledgeCentreSearchForm
          initialCriteria={pageData.criteria}
          initialSubject={pageData.selectedSubject}
          initialLevelOptions={pageData.levelOptions}
          initialKeywordInput={pageData.keywordInput}
        />

        <div className="space-y-1">
          <p className="text-lg font-semibold text-[#1c4966]">
            {resultCount} {resultLabel.slice(0, -1)}
            {resultCount === 1 ? "" : "s"} found
          </p>
          <p className="text-sm text-muted-foreground">
            Search by subject only, subject and level, or add tag keywords, then switch between blog and course results.
          </p>
        </div>

        {resultCount === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d4dce4] bg-white p-8 text-center">
            <h2 className="text-xl font-semibold text-[#1c4966]">
              No Knowledge Centre {showingCourses ? "courses" : "blogs"} matched this search
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Try widening the level filter, removing keywords, or switching back to {showingCourses ? "blogs" : "courses"}.
            </p>
          </div>
        ) : (
          <div className="grid gap-5">
            {showingCourses
              ? pageData.courseResults.map((course) => (
                  <KnowledgeCentreCourseCard key={course.courseId} course={course} />
                ))
              : pageData.blogResults.map((blog) => (
                  <KnowledgeCentreBlogCard
                    key={blog.blogId}
                    blog={blog}
                    shareTargets={pageData.blogShareTargets}
                    returnToHref={returnToHref}
                  />
                ))}
          </div>
        )}
      </section>
    </main>
  );
}
