export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { KnowledgeCentreContentRenderer } from "@/components/knowledge-centre/knowledge-centre-content-renderer";
import { KnowledgeCentreBlogShareControls } from "@/components/knowledge-centre/knowledge-centre-blog-share-controls";
import { KnowledgeCentreReviewSection } from "@/components/knowledge-centre/knowledge-centre-review-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getKnowledgeCentreVisibilityLabel,
  knowledgeCentreVisibility
} from "@/lib/knowledge-centre/constants";
import {
  normalizeKnowledgeCentreReturnTo,
  knowledgeCentreBlogRoute,
  knowledgeCentreBlogEditRoute,
  knowledgeCentreCourseRoute,
  knowledgeCentreRoute
} from "@/lib/knowledge-centre/routes";
import { getKnowledgeCentreBlogDetailData } from "@/lib/knowledge-centre/service";
import { buildSignInRoute } from "@/lib/auth-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreBlogDetailPageProps = {
  params: Promise<{ blogId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parsePositiveInteger(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function normalizeSearchValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value.find((item) => item.trim().length > 0)?.trim() ?? null;
  }

  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export default async function KnowledgeCentreBlogDetailPage({
  params,
  searchParams
}: KnowledgeCentreBlogDetailPageProps) {
  const [{ blogId: rawBlogId }, rawSearchParams] = await Promise.all([params, searchParams]);
  const blogId = parsePositiveInteger(rawBlogId);
  if (!blogId) {
    notFound();
  }

  const returnTo = normalizeKnowledgeCentreReturnTo(
    normalizeSearchValue(rawSearchParams.returnTo)
  );
  const backHref = returnTo ?? knowledgeCentreRoute();
  const backLabel = returnTo?.startsWith("/knowledge-centre/courses/")
    ? "Back to Course"
    : returnTo
      ? "Back"
      : "Back to Knowledge Centre";

  const sessionMember = await getSessionMemberContext();
  const blog = await getKnowledgeCentreBlogDetailData(blogId, sessionMember);
  if (!blog) {
    notFound();
  }
  const isRestrictedVisibility =
    blog.visibilityScope === knowledgeCentreVisibility.SUBSCRIBER ||
    blog.visibilityScope === knowledgeCentreVisibility.PRIVATE;

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={backHref}>
            <FaArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </Button>

        <article className="overflow-hidden rounded-[28px] border border-[#d4dce4] bg-white shadow-sm">
          {blog.headerImageUrl ? (
            <img src={blog.headerImageUrl} alt={blog.title} className="h-[320px] w-full object-cover" />
          ) : null}

          <div className="space-y-6 p-6 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant={isRestrictedVisibility ? "warning" : "success"}>
                    {getKnowledgeCentreVisibilityLabel(blog.visibilityScope)}
                  </Badge>
                  <Badge variant="secondary">{blog.subjectLabel}</Badge>
                  {blog.levelLabels.map((level) => (
                    <Badge key={`${blog.blogId}-${level}`} variant="secondary">
                      {level}
                    </Badge>
                  ))}
                </div>

                <div className="space-y-2">
                  <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">{blog.title}</h1>
                  <p className="max-w-3xl text-base leading-7 text-muted-foreground">
                    {blog.shortDescription}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {blog.canEdit ? (
                  <Button asChild variant="outline">
                    <Link href={knowledgeCentreBlogEditRoute(blog.blogId, { returnTo })}>
                      Edit blog
                    </Link>
                  </Button>
                ) : null}

                <KnowledgeCentreBlogShareControls
                  blogId={blog.blogId}
                  blogTitle={blog.title}
                  visibilityScope={blog.visibilityScope}
                  canManageSharing={blog.canManageSharing}
                  shareTargets={blog.shareTargets}
                  activePrivateShares={blog.activePrivateShares}
                />
              </div>
            </div>

            {blog.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {blog.tags.map((tag) => (
                  <span
                    key={`${blog.blogId}-tag-${tag}`}
                    className="rounded-full bg-[#eef4fa] px-3 py-1 text-xs font-medium text-[#1c4966]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            {blog.course ? (
              <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Part of course
                </p>
                <p className="mt-1 text-base font-semibold text-[#1c4966]">{blog.course.title}</p>
                <Button asChild type="button" variant="link" className="mt-2 h-auto p-0 text-[#1c4966]">
                  <Link href={knowledgeCentreCourseRoute(blog.course.courseId)}>View course</Link>
                </Button>
              </div>
            ) : null}

            <KnowledgeCentreContentRenderer content={blog.content} />
          </div>
        </article>

        <div className="rounded-[28px] border border-[#d4dce4] bg-white p-6 shadow-sm md:p-8">
          <KnowledgeCentreReviewSection
            kind="blog"
            contentId={blog.blogId}
            averageRating={blog.averageRating}
            numberOfRatings={blog.numberOfRatings}
            reviews={blog.reviews}
            canReview={blog.canReview}
            canReplyToReviews={blog.canReplyToReviews}
            signInHref={
              sessionMember
                ? null
                : buildSignInRoute(knowledgeCentreBlogRoute(blog.blogId, { returnTo }))
            }
          />
        </div>
      </section>
    </main>
  );
}
