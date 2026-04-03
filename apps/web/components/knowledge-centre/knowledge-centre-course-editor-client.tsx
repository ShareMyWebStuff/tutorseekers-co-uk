"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { SubjectAutocompleteField } from "@/components/subjects/subject-autocomplete-field";
import { LevelsMultiSelect } from "@/components/member/profile/levels-multi-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { saveKnowledgeCentreCourseForSession } from "@/lib/knowledge-centre/actions";
import {
  getKnowledgeCentrePublicationStatusLabel,
  knowledgeCentreImagePickerTarget,
  getKnowledgeCentreVisibilityLabel,
  knowledgeCentreVisibility
} from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreBlogCreateRoute,
  knowledgeCentreImageLibraryRoute,
  knowledgeCentreCourseEditRoute,
  knowledgeCentreCourseRoute
} from "@/lib/knowledge-centre/routes";
import type {
  KnowledgeCentreCourseBlogAssignmentDraft,
  KnowledgeCentreCourseEditorData,
  KnowledgeCentreCourseSectionDraft,
  KnowledgeCentreImageLibraryItem
} from "@/lib/knowledge-centre/types";
import type { SubjectLevelOption, SubjectOption } from "@/lib/member/subject-shared";
import { getTutorSubjectLevelsAction } from "@/lib/search/tutor-search-actions";

type OwnedBlogOption = {
  blogId: number;
  title: string;
  subjectId: number;
  publicationStatus: string;
};

type KnowledgeCentreCourseEditorClientProps = {
  initialCourse: KnowledgeCentreCourseEditorData;
  ownedBlogs: OwnedBlogOption[];
  imageLibrary: KnowledgeCentreImageLibraryItem[];
  backHref: string;
  editorHref: string;
  resumeDraft?: boolean;
  selectedHeaderMediaIdOverride?: number | null;
};

type KnowledgeCentreCourseEditorDraft = {
  subject: SubjectOption | null;
  title: string;
  shortDescription: string;
  levelIds: number[];
  tagsInput: string;
  visibilityScope: "P" | "S";
  headerImageMediaId: number | null;
  sections: KnowledgeCentreCourseSectionDraft[];
  blogAssignments: KnowledgeCentreCourseBlogAssignmentDraft[];
};

type KnowledgeCentreCourseFieldErrors = {
  subject?: string;
  levelIds?: string;
  tags?: string;
  title?: string;
  shortDescription?: string;
};

function flattenLevels(groups: Awaited<ReturnType<typeof getTutorSubjectLevelsAction>>): SubjectLevelOption[] {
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

function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function createSectionKey(): string {
  return `section-${Math.random().toString(36).slice(2, 10)}`;
}

function defaultSectionTitle(index: number): string {
  return `Section ${index + 1}`;
}

function normalizeBlogAssignments(
  assignments: KnowledgeCentreCourseBlogAssignmentDraft[]
): KnowledgeCentreCourseBlogAssignmentDraft[] {
  return [...assignments]
    .sort((left, right) => {
      if (left.sortOrder !== right.sortOrder) {
        return left.sortOrder - right.sortOrder;
      }

      return left.blogId - right.blogId;
    })
    .map((assignment, index) => ({
      ...assignment,
      sortOrder: index + 1
    }));
}

export function KnowledgeCentreCourseEditorClient({
  initialCourse,
  ownedBlogs,
  imageLibrary,
  backHref,
  editorHref,
  resumeDraft = false,
  selectedHeaderMediaIdOverride
}: KnowledgeCentreCourseEditorClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [selectedSubject, setSelectedSubject] = useState<SubjectOption | null>(initialCourse.subject);
  const [levelOptions, setLevelOptions] = useState<SubjectLevelOption[]>([]);
  const [isLoadingLevels, setIsLoadingLevels] = useState(false);
  const [title, setTitle] = useState(initialCourse.title);
  const [shortDescription, setShortDescription] = useState(initialCourse.shortDescription);
  const [selectedLevelIds, setSelectedLevelIds] = useState<number[]>(initialCourse.levelIds);
  const [tagsInput, setTagsInput] = useState(initialCourse.tags.join(", "));
  const [visibilityScope, setVisibilityScope] = useState(initialCourse.visibilityScope);
  const [headerImageMediaId, setHeaderImageMediaId] = useState<number | null>(
    initialCourse.headerImageMediaId
  );
  const [sections, setSections] = useState<KnowledgeCentreCourseSectionDraft[]>(initialCourse.sections);
  const [blogAssignments, setBlogAssignments] = useState<KnowledgeCentreCourseBlogAssignmentDraft[]>(
    initialCourse.blogAssignments
  );
  const [fieldErrors, setFieldErrors] = useState<KnowledgeCentreCourseFieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedSubject) {
      setLevelOptions([]);
      setSelectedLevelIds([]);
      setIsLoadingLevels(false);
      return;
    }

    setIsLoadingLevels(true);
    void (async () => {
      const levels = await getTutorSubjectLevelsAction(selectedSubject.subjectId);
      setLevelOptions(flattenLevels(levels));
      setIsLoadingLevels(false);
    })();
  }, [selectedSubject]);

  useEffect(() => {
    if (!selectedSubject) {
      setBlogAssignments([]);
      return;
    }

    setBlogAssignments((current) =>
      current.filter((assignment) => {
        const blog = ownedBlogs.find((row) => row.blogId === assignment.blogId);
        return blog?.subjectId === selectedSubject.subjectId;
      })
    );
  }, [ownedBlogs, selectedSubject]);

  const eligibleBlogs = useMemo(() => {
    if (!selectedSubject) {
      return ownedBlogs;
    }

    return ownedBlogs.filter((blog) => blog.subjectId === selectedSubject.subjectId);
  }, [ownedBlogs, selectedSubject]);

  const selectedAssignmentsByBlogId = useMemo(
    () => new Map(blogAssignments.map((assignment) => [assignment.blogId, assignment])),
    [blogAssignments]
  );
  const ownedBlogsById = useMemo(
    () => new Map(ownedBlogs.map((blog) => [blog.blogId, blog])),
    [ownedBlogs]
  );
  const sectionBlogRowsByKey = useMemo(() => {
    const next = new Map<
      string,
      Array<{ blog: OwnedBlogOption; assignment: KnowledgeCentreCourseBlogAssignmentDraft }>
    >();

    for (const assignment of blogAssignments) {
      if (!assignment.sectionKey) {
        continue;
      }

      const blog = ownedBlogsById.get(assignment.blogId);
      if (!blog) {
        continue;
      }

      const existing = next.get(assignment.sectionKey) ?? [];
      existing.push({ blog, assignment });
      next.set(assignment.sectionKey, existing);
    }

    for (const [sectionKey, rows] of next.entries()) {
      const sorted = [...rows].sort((left, right) => {
        if (left.assignment.sortOrder !== right.assignment.sortOrder) {
          return left.assignment.sortOrder - right.assignment.sortOrder;
        }

        return left.blog.blogId - right.blog.blogId;
      });
      next.set(sectionKey, sorted);
    }

    return next;
  }, [blogAssignments, ownedBlogsById]);

  const draftStorageKey = useMemo(
    () =>
      initialCourse.courseId
        ? `knowledge-centre-course-editor:${initialCourse.courseId}`
        : "knowledge-centre-course-editor:new",
    [initialCourse.courseId]
  );

  const selectedHeaderImage = useMemo(
    () => imageLibrary.find((item) => item.mediaId === headerImageMediaId) ?? null,
    [headerImageMediaId, imageLibrary]
  );
  const canCreateBlogsInCourse = Boolean(initialCourse.courseId);

  useEffect(() => {
    if (typeof window === "undefined" || !resumeDraft) {
      return;
    }

    const rawDraft = window.sessionStorage.getItem(draftStorageKey);
    if (!rawDraft) {
      if (selectedHeaderMediaIdOverride !== undefined) {
        setHeaderImageMediaId(selectedHeaderMediaIdOverride);
      }
      return;
    }

    try {
      const draft = JSON.parse(rawDraft) as KnowledgeCentreCourseEditorDraft;
      setSelectedSubject(draft.subject ?? null);
      setTitle(draft.title ?? "");
      setShortDescription(draft.shortDescription ?? "");
      setSelectedLevelIds(Array.isArray(draft.levelIds) ? draft.levelIds : []);
      setTagsInput(draft.tagsInput ?? "");
      setVisibilityScope(draft.visibilityScope === "S" ? "S" : "P");
      setHeaderImageMediaId(
        selectedHeaderMediaIdOverride !== undefined
          ? selectedHeaderMediaIdOverride
          : (draft.headerImageMediaId ?? null)
      );
      setSections(Array.isArray(draft.sections) ? draft.sections : []);
      setBlogAssignments(Array.isArray(draft.blogAssignments) ? draft.blogAssignments : []);
    } catch {
      if (selectedHeaderMediaIdOverride !== undefined) {
        setHeaderImageMediaId(selectedHeaderMediaIdOverride);
      }
    } finally {
      window.sessionStorage.removeItem(draftStorageKey);
    }
  }, [draftStorageKey, resumeDraft, selectedHeaderMediaIdOverride]);

  useEffect(() => {
    if (resumeDraft || selectedHeaderMediaIdOverride === undefined) {
      return;
    }

    setHeaderImageMediaId(selectedHeaderMediaIdOverride);
  }, [resumeDraft, selectedHeaderMediaIdOverride]);

  function buildDraftSnapshot(): KnowledgeCentreCourseEditorDraft {
    return {
      subject: selectedSubject,
      title,
      shortDescription,
      levelIds: selectedLevelIds,
      tagsInput,
      visibilityScope:
        visibilityScope === knowledgeCentreVisibility.SUBSCRIBER
          ? knowledgeCentreVisibility.SUBSCRIBER
          : knowledgeCentreVisibility.PUBLIC,
      headerImageMediaId,
      sections,
      blogAssignments
    };
  }

  function openImageLibrary() {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(draftStorageKey, JSON.stringify(buildDraftSnapshot()));
    }

    router.push(
      knowledgeCentreImageLibraryRoute({
        returnTo: editorHref,
        pickerTarget: knowledgeCentreImagePickerTarget.COURSE_HEADER,
        selectedMediaId: headerImageMediaId
      })
    );
  }

  function clearFieldError(field: keyof KnowledgeCentreCourseFieldErrors) {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      return {
        ...current,
        [field]: undefined
      };
    });
  }

  function validateCourseFields(): boolean {
    const nextFieldErrors: KnowledgeCentreCourseFieldErrors = {};

    if (!selectedSubject) {
      nextFieldErrors.subject = "Select a subject.";
    }

    if (selectedLevelIds.length === 0) {
      nextFieldErrors.levelIds = "Select at least one level.";
    }

    if (splitTags(tagsInput).length > 20) {
      nextFieldErrors.tags = "Use no more than 20 tags.";
    }

    if (title.trim().length < 3) {
      nextFieldErrors.title = "Enter a course title of at least 3 characters.";
    }

    if (shortDescription.trim().length < 10) {
      nextFieldErrors.shortDescription =
        "Enter a short description of at least 10 characters.";
    }

    setFieldErrors(nextFieldErrors);
    return Object.keys(nextFieldErrors).length === 0;
  }

  function normalizeSectionsForPersistence(): KnowledgeCentreCourseSectionDraft[] {
    return sections.map((section, index) => ({
      ...section,
      title: section.title.trim().length > 0 ? section.title : defaultSectionTitle(index)
    }));
  }

  function addSection() {
    setSections((current) => [
      ...current,
      {
        key: createSectionKey(),
        courseSectionId: null,
        title: "",
        sortOrder: current.length + 1
      }
    ]);
  }

  function updateSection(key: string, updater: (section: KnowledgeCentreCourseSectionDraft) => KnowledgeCentreCourseSectionDraft) {
    setSections((current) => current.map((section) => (section.key === key ? updater(section) : section)));
  }

  function removeSection(key: string) {
    setSections((current) =>
      current
        .filter((section) => section.key !== key)
        .map((section, index) => ({ ...section, sortOrder: index + 1 }))
    );
    setBlogAssignments((current) =>
      current.map((assignment) => (assignment.sectionKey === key ? { ...assignment, sectionKey: null } : assignment))
    );
  }

  function moveSection(key: string, direction: -1 | 1) {
    setSections((current) => {
      const index = current.findIndex((section) => section.key === key);
      if (index < 0) {
        return current;
      }

      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const next = [...current];
      const [section] = next.splice(index, 1);
      next.splice(nextIndex, 0, section);
      return next.map((item, itemIndex) => ({ ...item, sortOrder: itemIndex + 1 }));
    });
  }

  function onToggleLevel(levelId: number, checked: boolean) {
    setSelectedLevelIds((current) => {
      if (checked) {
        return current.includes(levelId) ? current : [...current, levelId];
      }

      return current.filter((value) => value !== levelId);
    });
  }

  function toggleBlogAssignment(blogId: number, checked: boolean) {
    setBlogAssignments((current) => {
      if (checked) {
        if (current.some((assignment) => assignment.blogId === blogId)) {
          return current;
        }

        return [
          ...current,
          {
            blogId,
            sectionKey: null,
            sortOrder: current.length + 1
          }
        ];
      }

      return normalizeBlogAssignments(
        current.filter((assignment) => assignment.blogId !== blogId)
      );
    });
  }

  function updateAssignment(blogId: number, updater: (assignment: KnowledgeCentreCourseBlogAssignmentDraft) => KnowledgeCentreCourseBlogAssignmentDraft) {
    setBlogAssignments((current) => current.map((assignment) => (assignment.blogId === blogId ? updater(assignment) : assignment)));
  }

  function moveSectionBlog(sectionKey: string, blogId: number, direction: -1 | 1) {
    setBlogAssignments((current) => {
      const normalizedAssignments = normalizeBlogAssignments(current);
      const sectionAssignments = normalizedAssignments
        .filter((assignment) => assignment.sectionKey === sectionKey)
        .sort((left, right) => left.sortOrder - right.sortOrder);
      const index = sectionAssignments.findIndex((assignment) => assignment.blogId === blogId);
      if (index < 0) {
        return current;
      }

      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= sectionAssignments.length) {
        return current;
      }

      const currentAssignment = sectionAssignments[index];
      const nextAssignment = sectionAssignments[nextIndex];

      return normalizeBlogAssignments(
        normalizedAssignments.map((assignment) => {
          if (assignment.blogId === currentAssignment.blogId) {
            return { ...assignment, sortOrder: nextAssignment.sortOrder };
          }

          if (assignment.blogId === nextAssignment.blogId) {
            return { ...assignment, sortOrder: currentAssignment.sortOrder };
          }

          return assignment;
        })
      );
    });
  }

  function removeBlogFromCourse(blogId: number) {
    toggleBlogAssignment(blogId, false);
  }

  function saveCourse(publicationStatus: "D" | "P") {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!validateCourseFields()) {
      return;
    }
    const sectionsToSave = normalizeSectionsForPersistence();

    if (sectionsToSave.some((section, index) => section.title !== sections[index]?.title)) {
      setSections(sectionsToSave);
    }

    startTransition(() => {
      void (async () => {
        const result = await saveKnowledgeCentreCourseForSession({
          courseId: initialCourse.courseId,
          title,
          shortDescription,
          subjectId: selectedSubject?.subjectId ?? null,
          levelIds: selectedLevelIds,
          tags: splitTags(tagsInput),
          visibilityScope,
          publicationStatus,
          headerImageMediaId,
          sections: sectionsToSave,
          blogAssignments
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(draftStorageKey);
        }
        setSuccessMessage(result.message ?? "Course saved.");
        router.push(knowledgeCentreCourseRoute(result.courseId));
      })();
    });
  }

  function openCreateBlogForSection(sectionKey: string) {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!validateCourseFields()) {
      return;
    }
    const sectionsToSave = normalizeSectionsForPersistence();

    if (sectionsToSave.some((section, index) => section.title !== sections[index]?.title)) {
      setSections(sectionsToSave);
    }

    startTransition(() => {
      void (async () => {
        const result = await saveKnowledgeCentreCourseForSession({
          courseId: initialCourse.courseId,
          title,
          shortDescription,
          subjectId: selectedSubject?.subjectId ?? null,
          levelIds: selectedLevelIds,
          tags: splitTags(tagsInput),
          visibilityScope,
          publicationStatus: "D",
          headerImageMediaId,
          sections: sectionsToSave,
          blogAssignments
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        const sectionId = result.sectionIdByKey[sectionKey];
        if (!sectionId) {
          setErrorMessage("That section could not be prepared for blog creation.");
          return;
        }

        router.push(
          knowledgeCentreBlogCreateRoute({
            courseId: result.courseId,
            courseSectionId: sectionId,
            returnTo: knowledgeCentreCourseEditRoute(result.courseId)
          })
        );
      })();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="secondary">
          Current status: {getKnowledgeCentrePublicationStatusLabel(initialCourse.publicationStatus)}
        </Badge>
        <Badge variant={visibilityScope === knowledgeCentreVisibility.SUBSCRIBER ? "warning" : "success"}>
          {getKnowledgeCentreVisibilityLabel(visibilityScope)}
        </Badge>
      </div>

      {initialCourse.rejectionReason ? (
        <Alert className="border-[#e6b25c] bg-[#fff6e2] text-[#ad6704]">
          <AlertDescription>{initialCourse.rejectionReason}</AlertDescription>
        </Alert>
      ) : null}

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <SubjectAutocompleteField
              label="Subject"
              value={selectedSubject}
              onChange={(value) => {
                setSelectedSubject(value);
                setSelectedLevelIds([]);
                clearFieldError("subject");
                clearFieldError("levelIds");
              }}
              disabled={isPending}
              errorMessage={fieldErrors.subject}
            />

            <div className="space-y-2">
              <Label>Visibility</Label>
              <Select value={visibilityScope} onValueChange={(value) => setVisibilityScope(value as "P" | "S")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="P">Public / free</SelectItem>
                  <SelectItem value="S">Subscriber only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Levels</Label>
            <LevelsMultiSelect
              options={levelOptions}
              selectedLevelIds={selectedLevelIds}
              disabled={isPending}
              loading={isLoadingLevels}
              emptyText={selectedSubject ? "No levels found for this subject." : "Select a subject first."}
              onToggleLevel={(levelId, checked) => {
                onToggleLevel(levelId, checked);
                clearFieldError("levelIds");
              }}
            />
            {fieldErrors.levelIds ? <p className="text-xs text-error">{fieldErrors.levelIds}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="knowledge-course-tags">Tags</Label>
            <Input
              id="knowledge-course-tags"
              value={tagsInput}
              onChange={(event) => {
                setTagsInput(event.target.value);
                clearFieldError("tags");
              }}
              placeholder="maths, gcse, mechanics"
              disabled={isPending}
            />
            {fieldErrors.tags ? <p className="text-xs text-error">{fieldErrors.tags}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="knowledge-course-title">Title</Label>
            <Input
              id="knowledge-course-title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                clearFieldError("title");
              }}
              placeholder="Enter a course title"
              disabled={isPending}
            />
            {fieldErrors.title ? <p className="text-xs text-error">{fieldErrors.title}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="knowledge-course-description">Short description</Label>
            <Textarea
              id="knowledge-course-description"
              value={shortDescription}
              onChange={(event) => {
                setShortDescription(event.target.value);
                clearFieldError("shortDescription");
              }}
              rows={4}
              placeholder="Explain what students will learn from this course."
              disabled={isPending}
            />
            {fieldErrors.shortDescription ? (
              <p className="text-xs text-error">{fieldErrors.shortDescription}</p>
            ) : null}
          </div>

          <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-[#1c4966]">Course header image</h3>
                <p className="text-sm text-muted-foreground">
                  Choose a reusable image from your Knowledge Centre image library.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={openImageLibrary}>
                  Set Image
                </Button>
                {headerImageMediaId ? (
                  <Button type="button" variant="outline" onClick={() => setHeaderImageMediaId(null)}>
                    Remove header image
                  </Button>
                ) : null}
              </div>
            </div>

            {(selectedHeaderImage?.headerPreviewUrl ?? selectedHeaderImage?.previewUrl) ? (
              <img
                src={selectedHeaderImage?.headerPreviewUrl ?? selectedHeaderImage?.previewUrl ?? undefined}
                alt={title || "Selected course header"}
                className="h-56 w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-[#d4dce4] bg-white text-sm text-muted-foreground">
                No header image selected.
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-[#1c4966]">Course sections</h3>
                <p className="text-sm text-muted-foreground">
                  Add section headings to group blogs inside the course. Blogs can also sit directly under the course without a section.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={addSection}>
                  <Plus className="h-4 w-4" />
                  Add section
                </Button>
              </div>
            </div>

            {sections.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d4dce4] p-4 text-sm text-muted-foreground">
                No sections added yet. You can still add blogs directly to the course.
              </div>
            ) : (
              <div className="space-y-3">
                {sections.map((section, index) => (
                  <div key={section.key} className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="secondary">Section {index + 1}</Badge>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => moveSection(section.key, -1)}
                          disabled={index === 0}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => moveSection(section.key, 1)}
                          disabled={index === sections.length - 1}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => removeSection(section.key)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Section title</Label>
                      <Input
                        value={section.title}
                        onChange={(event) =>
                          updateSection(section.key, (current) => ({
                            ...current,
                            title: event.target.value
                          }))
                        }
                        placeholder="Enter section heading"
                      />
                    </div>

                    <div className="mt-4 space-y-2 rounded-2xl border border-[#d4dce4] bg-white p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                          Section blogs
                        </p>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          onClick={() => openCreateBlogForSection(section.key)}
                          disabled={isPending}
                          aria-label={`Create blog in ${section.title.trim() || defaultSectionTitle(index)}`}
                          title="Create blog in section"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      {(sectionBlogRowsByKey.get(section.key) ?? []).length > 0 ? (
                        <div className="space-y-2">
                          {(sectionBlogRowsByKey.get(section.key) ?? []).map(({ blog }, blogIndex, rows) => (
                            <div
                              key={`${section.key}-${blog.blogId}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4dce4] bg-[#f8fafc] px-3 py-2"
                            >
                              <div className="space-y-1">
                                <p className="text-sm font-medium text-[#1c4966]">{blog.title}</p>
                                <Badge variant="secondary">
                                  {getKnowledgeCentrePublicationStatusLabel(
                                    blog.publicationStatus as "D" | "P" | "A" | "R"
                                  )}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => moveSectionBlog(section.key, blog.blogId, -1)}
                                  disabled={blogIndex === 0 || isPending}
                                >
                                  <ArrowUp className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => moveSectionBlog(section.key, blog.blogId, 1)}
                                  disabled={blogIndex === rows.length - 1 || isPending}
                                >
                                  <ArrowDown className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => removeBlogFromCourse(blog.blogId)}
                                  disabled={isPending}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No blogs in this section yet.
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-white p-4">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-[#1c4966]">Course blogs</h3>
              <p className="text-sm text-muted-foreground">
                Select which of your blogs belong to this course, then choose whether each blog belongs in a section.
              </p>
            </div>

            {!canCreateBlogsInCourse ? (
              <div className="rounded-2xl border border-dashed border-[#d4dce4] p-4 text-sm text-muted-foreground">
                Save the course first, then you can create blogs directly into this course or one of its sections.
              </div>
            ) : null}

            {eligibleBlogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d4dce4] p-4 text-sm text-muted-foreground">
                No owned blogs match this subject yet. Create blogs first, then add them here.
              </div>
            ) : (
              <div className="space-y-3">
                {eligibleBlogs.map((blog) => {
                  const assignment = selectedAssignmentsByBlogId.get(blog.blogId) ?? null;

                  return (
                    <div key={blog.blogId} className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            id={`course-blog-${blog.blogId}`}
                            checked={Boolean(assignment)}
                            onCheckedChange={(checked) => toggleBlogAssignment(blog.blogId, Boolean(checked))}
                          />
                          <div className="space-y-1">
                            <Label htmlFor={`course-blog-${blog.blogId}`} className="cursor-pointer text-base font-semibold text-[#1c4966]">
                              {blog.title}
                            </Label>
                            <p className="text-xs text-muted-foreground">
                              Blog status: {getKnowledgeCentrePublicationStatusLabel(blog.publicationStatus as "D" | "P" | "A" | "R")}
                            </p>
                          </div>
                        </div>

                        {assignment ? (
                          <div className="w-full max-w-[280px] space-y-2">
                            <Label>Section</Label>
                            <Select
                              value={assignment.sectionKey ?? "none"}
                              onValueChange={(value) =>
                                updateAssignment(blog.blogId, (current) => ({
                                  ...current,
                                  sectionKey: value === "none" ? null : value
                                }))
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="No section" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No section</SelectItem>
                                {sections.map((section) => (
                                  <SelectItem key={section.key} value={section.key}>
                                    {section.title.trim().length > 0 ? section.title : "Untitled section"}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" asChild>
              <Link href={backHref}>Back</Link>
            </Button>
            <Button type="button" variant="outline" disabled={isPending} onClick={() => saveCourse("D")}>
              Save draft
            </Button>
            <Button type="button" disabled={isPending} onClick={() => saveCourse("P")}>
              Submit for review
            </Button>
          </div>
      </div>
    </div>
  );
}
