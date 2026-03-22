"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

import { SubjectAutocompleteField } from "@/components/subjects/subject-autocomplete-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { getTutorSubjectLevelsAction } from "@/lib/search/tutor-search-actions";
import {
  knowledgeCentreSearchContentType
} from "@/lib/knowledge-centre/constants";
import { knowledgeCentreRoute } from "@/lib/knowledge-centre/routes";
import type {
  KnowledgeCentreLevelOption,
  KnowledgeCentreSearchCriteria,
  KnowledgeCentreSubjectSelection
} from "@/lib/knowledge-centre/types";
import type { SubjectOption } from "@/lib/member/subject-shared";

type KnowledgeCentreSearchFormProps = {
  initialCriteria: KnowledgeCentreSearchCriteria;
  initialSubject: KnowledgeCentreSubjectSelection | null;
  initialLevelOptions: KnowledgeCentreLevelOption[];
  initialKeywordInput: string;
};

function flattenLevels(groups: Awaited<ReturnType<typeof getTutorSubjectLevelsAction>>): KnowledgeCentreLevelOption[] {
  return groups.flatMap((group) =>
    group.items.map((item) => ({
      subLevelId: item.levelItemId,
      levelItem: item.levelItemTitle,
      levelId: group.levelId,
      levelTitle: group.levelTitle,
      order: item.order
    }))
  );
}

export function KnowledgeCentreSearchForm({
  initialCriteria,
  initialSubject,
  initialLevelOptions,
  initialKeywordInput
}: KnowledgeCentreSearchFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [selectedSubject, setSelectedSubject] = useState<SubjectOption | null>(initialSubject);
  const [levelOptions, setLevelOptions] = useState(initialLevelOptions);
  const [selectedLevelId, setSelectedLevelId] = useState(
    initialCriteria.levelId ? String(initialCriteria.levelId) : "all"
  );
  const [contentType, setContentType] = useState(initialCriteria.contentType);
  const [keywords, setKeywords] = useState(initialKeywordInput);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoadingLevels, setIsLoadingLevels] = useState(false);

  useEffect(() => {
    if (!selectedSubject) {
      setLevelOptions([]);
      setSelectedLevelId("all");
      return;
    }

    if (initialSubject && selectedSubject.subjectId === initialSubject.subjectId) {
      return;
    }

    setIsLoadingLevels(true);
    void (async () => {
      try {
        const levels = await getTutorSubjectLevelsAction(selectedSubject.subjectId);
        setLevelOptions(flattenLevels(levels));
        setSelectedLevelId("all");
      } finally {
        setIsLoadingLevels(false);
      }
    })();
  }, [initialSubject, selectedSubject]);

  const groupedLevels = useMemo(() => {
    const grouped = new Map<number, { levelTitle: string; items: KnowledgeCentreLevelOption[] }>();

    for (const option of levelOptions) {
      const existing = grouped.get(option.levelId) ?? {
        levelTitle: option.levelTitle,
        items: []
      };
      existing.items.push(option);
      grouped.set(option.levelId, existing);
    }

    return [...grouped.entries()].map(([levelId, value]) => ({
      levelId,
      levelTitle: value.levelTitle,
      items: value.items.sort((left, right) => left.order - right.order)
    }));
  }, [levelOptions]);

  const hasFilters =
    contentType !== knowledgeCentreSearchContentType.BLOGS ||
    Boolean(selectedSubject) ||
    selectedLevelId !== "all" ||
    keywords.trim().length > 0;

  function pushSearch(
    nextContentType: typeof contentType,
    nextSubject: SubjectOption | null,
    nextLevelId: string,
    nextKeywords: string
  ) {
    const params = new URLSearchParams();

    if (nextContentType !== knowledgeCentreSearchContentType.BLOGS) {
      params.set("contentType", nextContentType);
    }

    if (nextSubject) {
      params.set("subjectId", String(nextSubject.subjectId));
    }

    if (nextLevelId !== "all") {
      params.set("levelId", nextLevelId);
    }

    if (nextKeywords.trim().length > 0) {
      params.set("keywords", nextKeywords.trim());
    }

    const href = params.size > 0 ? `${knowledgeCentreRoute()}?${params.toString()}` : knowledgeCentreRoute();
    router.push(href);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (selectedLevelId !== "all" && !selectedSubject) {
      setErrorMessage("Select a subject before selecting a level.");
      return;
    }

    startTransition(() => {
      pushSearch(contentType, selectedSubject, selectedLevelId, keywords);
    });
  }

  return (
    <Card className="border-[#d4dce4] bg-white shadow-sm">
      <CardContent className="space-y-5 p-5">
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,220px)_auto] lg:items-start">
            <SubjectAutocompleteField
              label="Subject"
              value={selectedSubject}
              onChange={(value) => {
                setSelectedSubject(value);
                setErrorMessage(null);
              }}
              errorMessage={errorMessage}
            />

            <div className="space-y-2">
              <Label>Level</Label>
              <Select
                value={selectedLevelId}
                onValueChange={(value) => {
                  setSelectedLevelId(value);
                  setErrorMessage(null);
                }}
                disabled={!selectedSubject || isLoadingLevels}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      selectedSubject
                        ? isLoadingLevels
                          ? "Loading levels..."
                          : "All levels"
                        : "Select subject first"
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto">
                  <SelectItem value="all">All levels</SelectItem>
                  {groupedLevels.length > 0 ? <SelectSeparator /> : null}

                  {groupedLevels.map((group, index) => (
                    <SelectGroup key={group.levelId}>
                      <SelectLabel>{group.levelTitle}</SelectLabel>
                      {group.items.map((item) => (
                        <SelectItem key={item.subLevelId} value={String(item.subLevelId)}>
                          {item.levelItem}
                        </SelectItem>
                      ))}
                      {index < groupedLevels.length - 1 ? <SelectSeparator /> : null}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Content type</Label>
              <Select
                value={contentType}
                onValueChange={(value) =>
                  setContentType(value as typeof knowledgeCentreSearchContentType.BLOGS | typeof knowledgeCentreSearchContentType.COURSES)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={knowledgeCentreSearchContentType.BLOGS}>Blogs</SelectItem>
                  <SelectItem value={knowledgeCentreSearchContentType.COURSES}>Courses</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="opacity-0">Actions</Label>
              <div className="flex gap-3">
                <Button type="submit" disabled={isPending || isLoadingLevels}>
                  Search
                </Button>

                {hasFilters ? (
                  <Button asChild type="button" variant="outline">
                    <Link href={knowledgeCentreRoute()}>Clear</Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="knowledge-centre-keywords">Keywords</Label>
            <Input
              id="knowledge-centre-keywords"
              value={keywords}
              onChange={(event) => setKeywords(event.target.value)}
              placeholder="Enter tags or keywords separated by commas"
            />
            <p className="text-sm text-muted-foreground">
              Search using subject, level, and / or keywords.
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
