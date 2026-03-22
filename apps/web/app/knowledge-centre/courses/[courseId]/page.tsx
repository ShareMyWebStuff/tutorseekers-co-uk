export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { KnowledgeCentreCourseSectionsAccordion } from "@/components/knowledge-centre/knowledge-centre-course-sections-accordion";
import { KnowledgeCentreReviewSection } from "@/components/knowledge-centre/knowledge-centre-review-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getKnowledgeCentreVisibilityLabel,
  knowledgeCentreVisibility
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreCourseEditRoute,
  knowledgeCentreCourseRoute,
  knowledgeCentreRoute
} from "@/lib/knowledge-centre/routes";
import { getKnowledgeCentreCourseDetailData } from "@/lib/knowledge-centre/service";
import { buildSignInRoute } from "@/lib/auth-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreCourseDetailPageProps = {
  params: Promise<{ courseId: string }>;
};

function parsePositiveInteger(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function KnowledgeCentreCourseDetailPage({
  params
}: KnowledgeCentreCourseDetailPageProps) {
  const { courseId: rawCourseId } = await params;
  const courseId = parsePositiveInteger(rawCourseId);
  if (!courseId) {
    notFound();
  }

  const sessionMember = await getSessionMemberContext();
  const course = await getKnowledgeCentreCourseDetailData(courseId, sessionMember);
  if (!course) {
    notFound();
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1120px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={knowledgeCentreRoute()}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Knowledge Centre
          </Link>
        </Button>

        <article className="overflow-hidden rounded-[28px] border border-[#d4dce4] bg-white shadow-sm">
          {course.headerImageUrl ? (
            <img src={course.headerImageUrl} alt={course.title} className="h-[320px] w-full object-cover" />
          ) : null}

          <div className="space-y-6 p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant={course.visibilityScope === knowledgeCentreVisibility.SUBSCRIBER ? "warning" : "success"}>
                    {getKnowledgeCentreVisibilityLabel(course.visibilityScope)}
                  </Badge>
                  <Badge variant="secondary">{course.subjectLabel}</Badge>
                  {course.levelLabels.map((level) => (
                    <Badge key={`${course.courseId}-${level}`} variant="secondary">
                      {level}
                    </Badge>
                  ))}
                </div>

                <div className="space-y-2">
                  <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">{course.title}</h1>
                  <p className="max-w-3xl text-base leading-7 text-muted-foreground">
                    {course.shortDescription}
                  </p>
                </div>
              </div>

              {course.canEdit ? (
                <Button asChild variant="outline">
                  <Link href={knowledgeCentreCourseEditRoute(course.courseId)}>Edit course</Link>
                </Button>
              ) : null}
            </div>

            {course.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {course.tags.map((tag) => (
                  <span
                    key={`${course.courseId}-tag-${tag}`}
                    className="rounded-full bg-[#eef4fa] px-3 py-1 text-xs font-medium text-[#1c4966]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            <KnowledgeCentreCourseSectionsAccordion courseId={course.courseId} blogs={course.blogs} />
          </div>
        </article>

        <div className="rounded-[28px] border border-[#d4dce4] bg-white p-6 shadow-sm md:p-8">
          <KnowledgeCentreReviewSection
            kind="course"
            contentId={course.courseId}
            averageRating={course.averageRating}
            numberOfRatings={course.numberOfRatings}
            reviews={course.reviews}
            canReview={course.canReview}
            canReplyToReviews={course.canReplyToReviews}
            signInHref={sessionMember ? null : buildSignInRoute(knowledgeCentreCourseRoute(course.courseId))}
          />
        </div>
      </section>
    </main>
  );
}
