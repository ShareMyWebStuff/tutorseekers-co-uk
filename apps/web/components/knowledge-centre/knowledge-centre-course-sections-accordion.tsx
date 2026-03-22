"use client";

import Link from "next/link";
import { useMemo } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { knowledgeCentreBlogRoute, knowledgeCentreCourseRoute } from "@/lib/knowledge-centre/routes";
import type { KnowledgeCentreCourseDetailBlogItem } from "@/lib/knowledge-centre/types";

type KnowledgeCentreCourseSectionsAccordionProps = {
  courseId: number;
  blogs: KnowledgeCentreCourseDetailBlogItem[];
};

type BlogGroup = {
  key: string;
  sectionTitle: string | null;
  blogs: KnowledgeCentreCourseDetailBlogItem[];
};

export function KnowledgeCentreCourseSectionsAccordion({
  courseId,
  blogs
}: KnowledgeCentreCourseSectionsAccordionProps) {
  const groupedBlogs = useMemo(() => {
    const groups = new Map<string, BlogGroup>();

    for (const blog of blogs) {
      const key = blog.courseSectionId ? `section-${blog.courseSectionId}` : "__direct__";
      const existing = groups.get(key);

      if (existing) {
        existing.blogs.push(blog);
        continue;
      }

      groups.set(key, {
        key,
        sectionTitle: blog.sectionTitle,
        blogs: [blog]
      });
    }

    return [...groups.values()];
  }, [blogs]);

  if (groupedBlogs.length === 0) {
    return null;
  }

  return (
    <Accordion type="multiple" className="space-y-4">
      {groupedBlogs.map((group) => (
        <AccordionItem
          key={`${courseId}-${group.key}`}
          value={group.key}
          className="overflow-hidden rounded-3xl border border-[#d4dce4] bg-[#f8fafc]"
        >
          <AccordionTrigger className="bg-white px-5 py-4 text-xl font-semibold text-[#1c4966] hover:no-underline">
            <span className="flex flex-wrap items-center gap-2">
              <span>{group.key === "__direct__" ? "Course blogs" : group.sectionTitle}</span>
              <span className="text-sm font-medium text-muted-foreground">
                ({group.blogs.length} blog{group.blogs.length === 1 ? "" : "s"})
              </span>
            </span>
          </AccordionTrigger>

          <AccordionContent className="px-5 pb-5 pt-0">
            <div className="space-y-3">
              {group.blogs.map((blog) => (
                <div key={blog.blogId} className="rounded-2xl border border-[#d4dce4] bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold text-[#1c4966]">{blog.title}</h3>
                      <p className="text-sm leading-6 text-muted-foreground">{blog.shortDescription}</p>
                    </div>

                    <Button asChild type="button" size="sm">
                      <Link
                        href={knowledgeCentreBlogRoute(blog.blogId, {
                          returnTo: knowledgeCentreCourseRoute(courseId)
                        })}
                      >
                        View blog
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
