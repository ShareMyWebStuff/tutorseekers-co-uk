"use client";

import Link from "next/link";
import { BookCopy, Lock, PencilLine } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getKnowledgeCentrePublicationStatusLabel,
  getKnowledgeCentreVisibilityLabel,
  knowledgeCentrePublicationStatus,
  knowledgeCentreVisibility
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreCourseEditRoute,
  knowledgeCentreCourseRoute
} from "@/lib/knowledge-centre/routes";
import type { KnowledgeCentreCourseListItem } from "@/lib/knowledge-centre/types";

type KnowledgeCentreCourseCardProps = {
  course: KnowledgeCentreCourseListItem;
};

export function KnowledgeCentreCourseCard({ course }: KnowledgeCentreCourseCardProps) {
  const visibilityLabel = getKnowledgeCentreVisibilityLabel(course.visibilityScope);
  const statusLabel = getKnowledgeCentrePublicationStatusLabel(course.publicationStatus);
  const showStatusBadge = course.publicationStatus !== knowledgeCentrePublicationStatus.APPROVED;

  return (
    <article className="overflow-hidden rounded-3xl border border-[#d4dce4] bg-white shadow-sm">
      <div className="grid gap-0 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="border-b border-[#e5edf5] bg-[#f8fafc] lg:border-b-0 lg:border-r">
          {course.headerImageUrl ? (
            <img
              src={course.headerImageUrl}
              alt={course.title}
              className="h-full min-h-[220px] w-full object-cover"
            />
          ) : (
            <div className="flex min-h-[220px] items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(28,73,102,0.14),_transparent_60%),linear-gradient(135deg,_#eef4fa,_#f8fafc)] p-6 text-center">
              <div className="space-y-2">
                <BookCopy className="mx-auto h-8 w-8 text-[#1c4966]" />
                <p className="text-sm font-medium text-[#1c4966]">Knowledge Centre course</p>
                <p className="text-xs text-muted-foreground">No approved header image</p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5 p-5 md:p-6">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant={
                    course.visibilityScope === knowledgeCentreVisibility.SUBSCRIBER
                      ? "warning"
                      : "success"
                  }
                >
                  {course.visibilityScope === knowledgeCentreVisibility.SUBSCRIBER ? (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      {visibilityLabel}
                    </span>
                  ) : (
                    visibilityLabel
                  )}
                </Badge>
                <Badge variant="secondary">{course.subjectLabel}</Badge>
                {showStatusBadge ? <Badge variant="warning">{statusLabel}</Badge> : null}
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-semibold text-[#1c4966]">{course.title}</h2>
                <p className="text-sm leading-6 text-muted-foreground">{course.shortDescription}</p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 md:justify-self-end">
              {course.canEdit ? (
                <Button asChild type="button" variant="outline" size="sm">
                  <Link href={knowledgeCentreCourseEditRoute(course.courseId)}>
                    <PencilLine className="h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              ) : null}

              <Button asChild type="button" size="sm">
                <Link href={knowledgeCentreCourseRoute(course.courseId)}>View Course</Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end">
            <div className="space-y-3">
              {course.levels.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Levels
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {course.levels.map((level) => (
                      <span
                        key={`${course.courseId}-${level}`}
                        className="rounded-full border border-[#d4dce4] bg-[#f8fafc] px-3 py-1 text-xs font-medium text-[#1c4966]"
                      >
                        {level}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {course.tags.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Tags
                  </p>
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
                </div>
              ) : null}
            </div>

            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Course content
              </p>
              <p className="mt-1 text-sm font-semibold text-[#1c4966]">
                {course.numberOfBlogsContained} blog{course.numberOfBlogsContained === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
