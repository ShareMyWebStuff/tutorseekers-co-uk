"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { SubjectCategoryOption, SubjectBrowseRow } from "@/lib/company-subjects-types";
import type { SubjectCategorySlug } from "@/lib/subject-categories";

type SubjectsBrowserProps = {
  categoryOptions: SubjectCategoryOption[];
  selectedCategorySlug: SubjectCategorySlug;
  rows: SubjectBrowseRow[];
};

type SubjectGroup = {
  key: string;
  category: string;
  area: string;
  subArea: string;
  subjects: Array<{ subjectId: number; subject: string }>;
};

function highlightMatch(text: string, query: string) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return text;
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = normalizedQuery.toLowerCase();
  const nodes: ReactNode[] = [];

  let cursor = 0;
  let matchIndex = lowerText.indexOf(lowerQuery, cursor);
  let partIndex = 0;

  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      nodes.push(text.slice(cursor, matchIndex));
    }

    const matched = text.slice(matchIndex, matchIndex + lowerQuery.length);
    nodes.push(
      <span key={`match-${partIndex}`} className="font-semibold text-[#1c4966]">
        {matched}
      </span>
    );

    cursor = matchIndex + lowerQuery.length;
    matchIndex = lowerText.indexOf(lowerQuery, cursor);
    partIndex += 1;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return nodes;
}

export function SubjectsBrowser({ categoryOptions, selectedCategorySlug, rows }: SubjectsBrowserProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return rows;
    }

    return rows.filter((row) => row.subject.toLowerCase().includes(query));
  }, [rows, searchTerm]);

  const groups = useMemo(() => {
    const grouped = new Map<string, SubjectGroup>();

    for (const row of filteredRows) {
      const key = `${row.category}|||${row.area}|||${row.subArea}`;
      const existing = grouped.get(key);

      if (!existing) {
        grouped.set(key, {
          key,
          category: row.category,
          area: row.area,
          subArea: row.subArea,
          subjects: [{ subjectId: row.subjectId, subject: row.subject }]
        });
        continue;
      }

      if (!existing.subjects.some((subject) => subject.subjectId === row.subjectId)) {
        existing.subjects.push({ subjectId: row.subjectId, subject: row.subject });
      }
    }

    return Array.from(grouped.values())
      .map((group) => ({
        ...group,
        subjects: group.subjects.sort((left, right) => left.subject.localeCompare(right.subject))
      }))
      .sort((left, right) => {
        const leftLabel = `${left.category} ${left.area} ${left.subArea}`;
        const rightLabel = `${right.category} ${right.area} ${right.subArea}`;
        return leftLabel.localeCompare(rightLabel);
      });
  }, [filteredRows]);

  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">Available Subjects</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="subject-category" className="text-sm font-medium text-foreground">
            Subject Category
          </label>
          <Select
            value={selectedCategorySlug}
            onValueChange={(value) => router.push(`/company/subjects/${value}`)}
          >
            <SelectTrigger id="subject-category" aria-label="Subject category">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categoryOptions.map((option) => (
                <SelectItem key={`${option.slug}-${option.categoryId}`} value={option.slug}>
                  {option.category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label htmlFor="subject-search" className="text-sm font-medium text-foreground">
            Search subject
          </label>
          <Input
            id="subject-search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search subject..."
            autoComplete="off"
          />
        </div>
      </div>

      <Separator className="my-6" />

      <div className="space-y-5">
        {groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">No subjects found.</p>
        ) : (
          groups.map((group) => (
            <section key={group.key} className="space-y-3">
              <div className="rounded-md bg-[#1c4966] px-3 py-2 text-sm font-medium text-[#e7e9ec]">
                {group.category} {" > "} {group.area} {" > "} {group.subArea}
              </div>

              <ul className="grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-2 lg:grid-cols-3">
                {group.subjects.map((subject) => (
                  <li key={`${group.key}-${subject.subjectId}`}>
                    <Link
                      href={`/search?subjectId=${subject.subjectId}`}
                      className="text-sm text-[#1c4966] transition-colors hover:text-[#123247] hover:underline"
                    >
                      {highlightMatch(subject.subject, searchTerm)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

