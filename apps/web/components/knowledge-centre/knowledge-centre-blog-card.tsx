import Link from "next/link";
import { BookOpenText, Lock, PencilLine } from "lucide-react";

import { KnowledgeCentreBlogShareControls } from "@/components/knowledge-centre/knowledge-centre-blog-share-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getKnowledgeCentrePublicationStatusLabel,
  getKnowledgeCentreVisibilityLabel,
  knowledgeCentrePublicationStatus,
  knowledgeCentreVisibility
} from "@/lib/knowledge-centre/constants";
import { knowledgeCentreBlogEditRoute, knowledgeCentreBlogRoute, knowledgeCentreCourseRoute } from "@/lib/knowledge-centre/routes";
import type { KnowledgeCentreBlogListItem, KnowledgeCentreBlogShareMember } from "@/lib/knowledge-centre/types";

type KnowledgeCentreBlogCardProps = {
  blog: KnowledgeCentreBlogListItem;
  shareTargets: KnowledgeCentreBlogShareMember[];
  returnToHref?: string | null;
};

export function KnowledgeCentreBlogCard({
  blog,
  shareTargets,
  returnToHref = null
}: KnowledgeCentreBlogCardProps) {
  const visibilityLabel = getKnowledgeCentreVisibilityLabel(blog.visibilityScope);
  const statusLabel = getKnowledgeCentrePublicationStatusLabel(blog.publicationStatus);
  const showStatusBadge = blog.publicationStatus !== knowledgeCentrePublicationStatus.APPROVED;
  const cardImageUrl = blog.cardImageUrl ?? blog.headerImageUrl;
  const isRestrictedVisibility =
    blog.visibilityScope === knowledgeCentreVisibility.SUBSCRIBER ||
    blog.visibilityScope === knowledgeCentreVisibility.PRIVATE;

  return (
    <article className="overflow-hidden rounded-3xl border border-[#d4dce4] bg-white shadow-sm">
      <div className="grid gap-0 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="border-b border-[#e5edf5] bg-[#f8fafc] lg:border-b-0 lg:border-r">
          {cardImageUrl ? (
            <img
              src={cardImageUrl}
              alt={blog.title}
              className="h-full min-h-[220px] w-full object-cover"
            />
          ) : (
            <div className="flex min-h-[220px] items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(28,73,102,0.14),_transparent_60%),linear-gradient(135deg,_#eef4fa,_#f8fafc)] p-6 text-center">
              <div className="space-y-2">
                <BookOpenText className="mx-auto h-8 w-8 text-[#1c4966]" />
                <p className="text-sm font-medium text-[#1c4966]">Knowledge Centre article</p>
                <p className="text-xs text-muted-foreground">No approved header image</p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5 p-5 md:p-6">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant={isRestrictedVisibility ? "warning" : "success"}>
                  {isRestrictedVisibility ? (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      {visibilityLabel}
                    </span>
                  ) : (
                    visibilityLabel
                  )}
                </Badge>
                <Badge variant="secondary">{blog.subjectLabel}</Badge>
                {showStatusBadge ? <Badge variant="warning">{statusLabel}</Badge> : null}
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-semibold text-[#1c4966]">{blog.title}</h2>
                <p className="text-sm leading-6 text-muted-foreground">{blog.shortDescription}</p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 md:justify-self-end">
              {blog.canEdit ? (
                <Button asChild type="button" variant="outline" size="sm">
                  <Link href={knowledgeCentreBlogEditRoute(blog.blogId, { returnTo: returnToHref })}>
                    <PencilLine className="h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              ) : null}

              <KnowledgeCentreBlogShareControls
                blogId={blog.blogId}
                blogTitle={blog.title}
                visibilityScope={blog.visibilityScope}
                canManageSharing={blog.canManageSharing}
                shareTargets={shareTargets}
                activePrivateShares={blog.activePrivateShares}
                iconOnly
              />

              <Button asChild type="button" size="sm">
                <Link href={knowledgeCentreBlogRoute(blog.blogId, { returnTo: returnToHref })}>
                  View Blog
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
            <div className="space-y-3">
              {blog.levels.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Levels
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {blog.levels.map((level) => (
                      <span
                        key={`${blog.blogId}-${level}`}
                        className="rounded-full border border-[#d4dce4] bg-[#f8fafc] px-3 py-1 text-xs font-medium text-[#1c4966]"
                      >
                        {level}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {blog.tags.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Tags
                  </p>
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
                </div>
              ) : null}
            </div>

            {blog.course ? (
              <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Part of course
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1c4966]">{blog.course.title}</p>
                <Button asChild type="button" variant="link" className="mt-2 h-auto p-0 text-[#1c4966]">
                  <Link href={knowledgeCentreCourseRoute(blog.course.courseId)}>View course</Link>
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
