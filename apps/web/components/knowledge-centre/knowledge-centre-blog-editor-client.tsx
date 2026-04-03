"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";

import { KnowledgeCentreImageAddClient } from "@/components/knowledge-centre/knowledge-centre-image-add-client";
import { KnowledgeCentreImageLibrary } from "@/components/knowledge-centre/knowledge-centre-image-library";
import {
  KnowledgeCentreRichTextEditor,
  type KnowledgeCentreRichTextEditorHandle
} from "@/components/knowledge-centre/knowledge-centre-rich-text-editor";
import { SubjectAutocompleteField } from "@/components/subjects/subject-autocomplete-field";
import { LevelsMultiSelect } from "@/components/member/profile/levels-multi-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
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
import {
  saveKnowledgeCentreBlogForSession,
  searchKnowledgeCentreImagesForSession
} from "@/lib/knowledge-centre/actions";
import {
  appendKnowledgeContentImage,
  hasMeaningfulKnowledgeContent,
  removeInvalidKnowledgeContentImages
} from "@/lib/knowledge-centre/content";
import {
  getKnowledgeCentreImagePickerPurpose,
  getKnowledgeCentrePublicationStatusLabel,
  getKnowledgeCentreVisibilityLabel,
  knowledgeCentreImagePickerTarget,
  type KnowledgeCentreImagePickerTarget,
  knowledgeCentreVisibility
} from "@/lib/knowledge-centre/constants";
import { knowledgeCentreBlogRoute } from "@/lib/knowledge-centre/routes";
import type {
  KnowledgeCentreBlogEditorData,
  KnowledgeCentreCourseSectionDraft,
  KnowledgeCentreCourseSummary,
  KnowledgeCentreImageLibraryItem,
  KnowledgeCentreRichContent
} from "@/lib/knowledge-centre/types";
import type { SubjectLevelOption, SubjectOption } from "@/lib/member/subject-shared";
import { getTutorSubjectLevelsAction } from "@/lib/search/tutor-search-actions";

type OwnedCourseWithSections = KnowledgeCentreCourseSummary & {
  sections: KnowledgeCentreCourseSectionDraft[];
};

type KnowledgeCentreBlogEditorClientProps = {
  initialBlog: KnowledgeCentreBlogEditorData;
  ownedCourses: OwnedCourseWithSections[];
  imageLibrary: KnowledgeCentreImageLibraryItem[];
  backHref: string;
  editorHref: string;
  postSaveHref?: string | null;
  resumeDraft?: boolean;
  selectedHeaderMediaIdOverride?: number | null;
  selectedContentMediaIdOverride?: number | null;
};

type KnowledgeCentreBlogEditorDraft = {
  subject: SubjectOption | null;
  title: string;
  shortDescription: string;
  levelIds: number[];
  tagsInput: string;
  visibilityScope: "P" | "S" | "R";
  headerImageMediaId: number | null;
  courseId: number | null;
  courseSectionId: number | null;
  content: KnowledgeCentreRichContent;
};

type KnowledgeCentreBlogFieldErrors = {
  subject?: string;
  levelIds?: string;
  tags?: string;
  title?: string;
  shortDescription?: string;
  content?: string;
};

function flattenLevels(
  groups: Awaited<ReturnType<typeof getTutorSubjectLevelsAction>>
): SubjectLevelOption[] {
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

export function KnowledgeCentreBlogEditorClient({
  initialBlog,
  ownedCourses,
  imageLibrary,
  backHref,
  editorHref,
  postSaveHref = null,
  resumeDraft = false,
  selectedHeaderMediaIdOverride,
  selectedContentMediaIdOverride
}: KnowledgeCentreBlogEditorClientProps) {
  const router = useRouter();
  const editorRef = useRef<KnowledgeCentreRichTextEditorHandle | null>(null);
  const appliedContentSelectionRef = useRef<number | null>(null);
  const pickerRequestIdRef = useRef(0);
  const [isPending, startTransition] = useTransition();
  const [isDraftReady, setIsDraftReady] = useState(!resumeDraft);

  const [selectedSubject, setSelectedSubject] = useState<SubjectOption | null>(initialBlog.subject);
  const [levelOptions, setLevelOptions] = useState<SubjectLevelOption[]>([]);
  const [isLoadingLevels, setIsLoadingLevels] = useState(false);
  const [title, setTitle] = useState(initialBlog.title);
  const [shortDescription, setShortDescription] = useState(initialBlog.shortDescription);
  const [selectedLevelIds, setSelectedLevelIds] = useState<number[]>(initialBlog.levelIds);
  const [tagsInput, setTagsInput] = useState(initialBlog.tags.join(", "));
  const [visibilityScope, setVisibilityScope] = useState(initialBlog.visibilityScope);
  const [headerImageMediaId, setHeaderImageMediaId] = useState<number | null>(
    initialBlog.headerImageMediaId
  );
  const [courseId, setCourseId] = useState<number | null>(initialBlog.courseId);
  const [courseSectionId, setCourseSectionId] = useState<number | null>(initialBlog.courseSectionId);
  const [libraryItems, setLibraryItems] = useState(imageLibrary);
  const [pickerItems, setPickerItems] = useState<KnowledgeCentreImageLibraryItem[]>([]);
  const [content, setContent] = useState(initialBlog.content);
  const [fieldErrors, setFieldErrors] = useState<KnowledgeCentreBlogFieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isImagePickerOpen, setIsImagePickerOpen] = useState(false);
  const [isImagePickerLoading, setIsImagePickerLoading] = useState(false);
  const [isImageUploadVisible, setIsImageUploadVisible] = useState(false);
  const [imagePickerTarget, setImagePickerTarget] = useState<KnowledgeCentreImagePickerTarget>(
    knowledgeCentreImagePickerTarget.BLOG_CONTENT
  );

  const draftStorageKey = useMemo(
    () =>
      initialBlog.blogId
        ? `knowledge-centre-blog-editor:${initialBlog.blogId}`
        : "knowledge-centre-blog-editor:new",
    [initialBlog.blogId]
  );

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
    if (!selectedSubject || !courseId) {
      return;
    }

    const selectedCourse = ownedCourses.find((course) => course.courseId === courseId) ?? null;
    if (selectedCourse && selectedCourse.subjectId !== selectedSubject.subjectId) {
      setCourseId(null);
      setCourseSectionId(null);
    }
  }, [courseId, ownedCourses, selectedSubject]);

  useEffect(() => {
    if (!courseId) {
      return;
    }

    setHeaderImageMediaId(null);
  }, [courseId]);

  const selectedCourse = useMemo(
    () => (courseId ? ownedCourses.find((course) => course.courseId === courseId) ?? null : null),
    [courseId, ownedCourses]
  );

  const availableCourses = useMemo(() => {
    if (!selectedSubject) {
      return ownedCourses;
    }

    return ownedCourses.filter((course) => course.subjectId === selectedSubject.subjectId);
  }, [ownedCourses, selectedSubject]);

  const imageMap = useMemo(() => {
    const nextMap = new Map<number, KnowledgeCentreImageLibraryItem>();

    for (const item of libraryItems) {
      nextMap.set(item.mediaId, item);
    }

    for (const item of pickerItems) {
      nextMap.set(item.mediaId, item);
    }

    return nextMap;
  }, [libraryItems, pickerItems]);

  const selectedHeaderImage = headerImageMediaId ? imageMap.get(headerImageMediaId) ?? null : null;
  const imagePickerPurpose = useMemo(
    () => getKnowledgeCentreImagePickerPurpose(imagePickerTarget),
    [imagePickerTarget]
  );

  useEffect(() => {
    if (typeof window === "undefined" || !resumeDraft) {
      setIsDraftReady(true);
      return;
    }

    const rawDraft = window.sessionStorage.getItem(draftStorageKey);
    if (!rawDraft) {
      if (selectedHeaderMediaIdOverride !== undefined && !selectedCourse) {
        setHeaderImageMediaId(selectedHeaderMediaIdOverride);
      }
      setIsDraftReady(true);
      return;
    }

    try {
      const draft = JSON.parse(rawDraft) as KnowledgeCentreBlogEditorDraft;
      setSelectedSubject(draft.subject ?? null);
      setTitle(draft.title ?? "");
      setShortDescription(draft.shortDescription ?? "");
      setSelectedLevelIds(Array.isArray(draft.levelIds) ? draft.levelIds : []);
      setTagsInput(draft.tagsInput ?? "");
      setVisibilityScope(
        draft.visibilityScope === knowledgeCentreVisibility.SUBSCRIBER
          ? knowledgeCentreVisibility.SUBSCRIBER
          : draft.visibilityScope === knowledgeCentreVisibility.PRIVATE
            ? knowledgeCentreVisibility.PRIVATE
            : knowledgeCentreVisibility.PUBLIC
      );
      setCourseId(draft.courseId ?? null);
      setCourseSectionId(draft.courseSectionId ?? null);
      setContent(draft.content ?? initialBlog.content);
      setHeaderImageMediaId(
        selectedHeaderMediaIdOverride !== undefined && !(draft.courseId ?? null)
          ? selectedHeaderMediaIdOverride
          : (draft.headerImageMediaId ?? null)
      );
    } catch {
      if (selectedHeaderMediaIdOverride !== undefined && !selectedCourse) {
        setHeaderImageMediaId(selectedHeaderMediaIdOverride);
      }
    } finally {
      window.sessionStorage.removeItem(draftStorageKey);
      setIsDraftReady(true);
    }
  }, [
    draftStorageKey,
    initialBlog.content,
    isDraftReady,
    resumeDraft,
    selectedCourse,
    selectedHeaderMediaIdOverride
  ]);

  useEffect(() => {
    if (!isDraftReady) {
      return;
    }

    if (resumeDraft || selectedHeaderMediaIdOverride === undefined || selectedCourse) {
      return;
    }

    setHeaderImageMediaId(selectedHeaderMediaIdOverride);
  }, [isDraftReady, resumeDraft, selectedCourse, selectedHeaderMediaIdOverride]);

  useEffect(() => {
    if (!isDraftReady) {
      return;
    }

    if (!selectedContentMediaIdOverride) {
      return;
    }

    if (appliedContentSelectionRef.current === selectedContentMediaIdOverride) {
      return;
    }

    const image = imageMap.get(selectedContentMediaIdOverride) ?? null;
    const previewUrl = image?.previewUrl ?? image?.headerPreviewUrl ?? image?.cardPreviewUrl ?? null;
    const allowContent = image?.allowContent ?? false;
    if (!previewUrl || !allowContent) {
      return;
    }

    if (editorRef.current) {
      editorRef.current.insertImage({
        mediaId: selectedContentMediaIdOverride,
        src: previewUrl
      });
      setContent(editorRef.current.getContent());
    } else {
      setContent((current) =>
        appendKnowledgeContentImage(current, {
          mediaId: selectedContentMediaIdOverride,
          src: previewUrl
        })
      );
    }

    appliedContentSelectionRef.current = selectedContentMediaIdOverride;
    setErrorMessage(null);
    setSuccessMessage("Image added to content.");
  }, [imageMap, isDraftReady, selectedContentMediaIdOverride]);

  function buildDraftSnapshot(): KnowledgeCentreBlogEditorDraft {
    return {
      subject: selectedSubject,
      title,
      shortDescription,
      levelIds: selectedLevelIds,
      tagsInput,
      visibilityScope,
      headerImageMediaId,
      courseId,
      courseSectionId,
      content: editorRef.current?.getContent() ?? content
    };
  }

  useEffect(() => {
    if (!isDraftReady || typeof window === "undefined") {
      return;
    }

    try {
      window.sessionStorage.setItem(draftStorageKey, JSON.stringify(buildDraftSnapshot()));
    } catch {
      return;
    }
  }, [
    content,
    courseId,
    courseSectionId,
    draftStorageKey,
    headerImageMediaId,
    selectedLevelIds,
    selectedSubject,
    shortDescription,
    tagsInput,
    title,
    visibilityScope
  ]);

  if (!isDraftReady) {
    return (
      <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-6 text-sm text-muted-foreground">
        Restoring your blog draft...
      </div>
    );
  }

  function openImageLibrary(pickerTarget: KnowledgeCentreImagePickerTarget) {
    setImagePickerTarget(pickerTarget);
    setIsImageUploadVisible(false);
    setPickerItems([]);
    setIsImagePickerOpen(true);
    void refreshLibraryItems(pickerTarget);
  }

  async function refreshLibraryItems(
    pickerTarget: KnowledgeCentreImagePickerTarget = imagePickerTarget
  ) {
    const requestId = pickerRequestIdRef.current + 1;
    pickerRequestIdRef.current = requestId;
    setIsImagePickerLoading(true);

    const result = await searchKnowledgeCentreImagesForSession({
      keywords: [],
      purpose: getKnowledgeCentreImagePickerPurpose(pickerTarget)
    });

    if (requestId !== pickerRequestIdRef.current) {
      return;
    }

    setIsImagePickerLoading(false);

    if (!result.ok) {
      setPickerItems([]);
      setErrorMessage(result.message);
      setSuccessMessage(null);
      return;
    }

    setPickerItems(result.items);
    setLibraryItems((current) => {
      const nextMap = new Map<number, KnowledgeCentreImageLibraryItem>();

      for (const item of current) {
        nextMap.set(item.mediaId, item);
      }

      for (const item of result.items) {
        nextMap.set(item.mediaId, item);
      }

      return Array.from(nextMap.values());
    });
  }

  function applySelectedLibraryImage(
    item: KnowledgeCentreImageLibraryItem,
    resolvedPreviewUrl: string | null
  ) {
    const previewUrl =
      resolvedPreviewUrl ?? item.previewUrl ?? item.headerPreviewUrl ?? item.cardPreviewUrl ?? null;

    if (imagePickerTarget === knowledgeCentreImagePickerTarget.BLOG_HEADER) {
      if (!item.allowHeader) {
        setErrorMessage("This image cannot be used as a blog header.");
        setSuccessMessage(null);
        return;
      }

      setHeaderImageMediaId(item.mediaId);
      setIsImagePickerOpen(false);
      setIsImageUploadVisible(false);
      setErrorMessage(null);
      setSuccessMessage("Header image selected.");
      return;
    }

    if (!item.allowContent || !previewUrl) {
      setErrorMessage("This image is not available for blog content.");
      setSuccessMessage(null);
      return;
    }

    if (editorRef.current) {
      editorRef.current.insertImage({
        mediaId: item.mediaId,
        src: previewUrl
      });
      setContent(editorRef.current.getContent());
    } else {
      setContent((current) =>
        appendKnowledgeContentImage(current, {
          mediaId: item.mediaId,
          src: previewUrl
        })
      );
    }

    setIsImagePickerOpen(false);
    setIsImageUploadVisible(false);
    setErrorMessage(null);
    setSuccessMessage("Image added to content.");
  }

  function clearFieldError(field: keyof KnowledgeCentreBlogFieldErrors) {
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

  function validateBlogFields(nextContent: KnowledgeCentreRichContent): boolean {
    const nextFieldErrors: KnowledgeCentreBlogFieldErrors = {};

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
      nextFieldErrors.title = "Enter a blog title of at least 3 characters.";
    }

    if (shortDescription.trim().length < 10) {
      nextFieldErrors.shortDescription =
        "Enter a short description of at least 10 characters.";
    }

    if (!hasMeaningfulKnowledgeContent(nextContent)) {
      nextFieldErrors.content = "Add some blog content before saving.";
    }

    setFieldErrors(nextFieldErrors);
    return Object.keys(nextFieldErrors).length === 0;
  }

  function onToggleLevel(levelId: number, checked: boolean) {
    setSelectedLevelIds((current) => {
      if (checked) {
        return current.includes(levelId) ? current : [...current, levelId];
      }

      return current.filter((value) => value !== levelId);
    });
  }

  function saveBlog(publicationStatus: "D" | "A") {
    setErrorMessage(null);
    setSuccessMessage(null);

    const sanitizedContentResult = removeInvalidKnowledgeContentImages(content);
    if (sanitizedContentResult.removedCount > 0) {
      setContent(sanitizedContentResult.content);
      setErrorMessage(
        "One or more pasted or dropped images were removed. Use the Knowledge Centre image library to upload to S3 or insert an existing image, then save again."
      );
      return;
    }

    if (!validateBlogFields(sanitizedContentResult.content)) {
      return;
    }

    startTransition(() => {
      void (async () => {
        const result = await saveKnowledgeCentreBlogForSession({
          blogId: initialBlog.blogId,
          title,
          shortDescription,
          subjectId: selectedSubject?.subjectId ?? null,
          levelIds: selectedLevelIds,
          tags: splitTags(tagsInput),
          visibilityScope,
          publicationStatus,
          headerImageMediaId: courseId ? null : headerImageMediaId,
          courseId,
          courseSectionId,
          content: sanitizedContentResult.content
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(draftStorageKey);
        }
        setSuccessMessage(result.message ?? "Blog saved.");
        router.push(postSaveHref ?? knowledgeCentreBlogRoute(result.blogId));
      })();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="secondary">
          Current status: {getKnowledgeCentrePublicationStatusLabel(initialBlog.publicationStatus)}
        </Badge>
        <Badge
          variant={visibilityScope === knowledgeCentreVisibility.PUBLIC ? "success" : "warning"}
        >
          {getKnowledgeCentreVisibilityLabel(visibilityScope)}
        </Badge>
      </div>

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
              setCourseId(null);
              setCourseSectionId(null);
              setHeaderImageMediaId(null);
              clearFieldError("subject");
              clearFieldError("levelIds");
            }}
            disabled={isPending}
            errorMessage={fieldErrors.subject}
          />

          <div className="space-y-2">
            <Label>Visibility</Label>
            <Select
              value={visibilityScope}
              onValueChange={(value) => setVisibilityScope(value as "P" | "S" | "R")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="P">Public / free</SelectItem>
                <SelectItem value="S">Subscriber only</SelectItem>
                <SelectItem value="R">Private</SelectItem>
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
          <Label htmlFor="knowledge-blog-tags">Tags</Label>
          <Input
            id="knowledge-blog-tags"
            value={tagsInput}
            onChange={(event) => {
              setTagsInput(event.target.value);
              clearFieldError("tags");
            }}
            placeholder="maths, gcse, algebra"
            disabled={isPending}
          />
          {fieldErrors.tags ? <p className="text-xs text-error">{fieldErrors.tags}</p> : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Linked course</Label>
            <Select
              value={courseId ? String(courseId) : "none"}
              onValueChange={(value) => {
                const nextCourseId = value === "none" ? null : Number.parseInt(value, 10);
                setCourseId(nextCourseId);
                setCourseSectionId(null);
                if (nextCourseId) {
                  setHeaderImageMediaId(null);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Standalone blog" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Standalone blog</SelectItem>
                {availableCourses.map((course) => (
                  <SelectItem key={course.courseId} value={String(course.courseId)}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Course section</Label>
            <Select
              value={courseSectionId ? String(courseSectionId) : "none"}
              onValueChange={(value) =>
                setCourseSectionId(value === "none" ? null : Number.parseInt(value, 10))
              }
              disabled={!selectedCourse}
            >
              <SelectTrigger>
                <SelectValue placeholder="Optional section" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No section</SelectItem>
                {(selectedCourse?.sections ?? []).map((section) => (
                  <SelectItem
                    key={section.courseSectionId ?? section.key}
                    value={String(section.courseSectionId ?? 0)}
                  >
                    {section.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="knowledge-blog-title">Title</Label>
          <Input
            id="knowledge-blog-title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              clearFieldError("title");
            }}
            placeholder="Enter a blog title"
            disabled={isPending}
          />
          {fieldErrors.title ? <p className="text-xs text-error">{fieldErrors.title}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="knowledge-blog-description">Short description</Label>
          <Textarea
            id="knowledge-blog-description"
            value={shortDescription}
            onChange={(event) => {
              setShortDescription(event.target.value);
              clearFieldError("shortDescription");
            }}
            rows={4}
            placeholder="Give students a clear summary of what this blog teaches."
            disabled={isPending}
          />
          {fieldErrors.shortDescription ? (
            <p className="text-xs text-error">{fieldErrors.shortDescription}</p>
          ) : null}
        </div>

        {selectedCourse ? (
          <Alert className="border-[#c8d6e2] bg-[#f8fafc] text-[#1c4966]">
            <AlertDescription>
              This blog is linked to <strong>{selectedCourse.title}</strong>, so it will use the
              course header image instead of a separate blog header.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-semibold text-[#1c4966]">Header image</h3>
                <p className="text-sm text-muted-foreground">
                  Choose an image from your Knowledge Centre image library for the blog header and
                  search card crops.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openImageLibrary(knowledgeCentreImagePickerTarget.BLOG_HEADER)}
                  disabled={isPending}
                >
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
                alt={title || "Selected blog header"}
                className="h-56 w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-[#d4dce4] bg-white text-sm text-muted-foreground">
                No header image selected.
              </div>
            )}
          </div>
        )}

        <div className="space-y-4 rounded-2xl border border-[#d4dce4] bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-[#1c4966]">Blog content</h3>
              <p className="text-sm text-muted-foreground">
                Write the learning content with the editor controls, then add approved content
                images from your Knowledge Centre image library.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => openImageLibrary(knowledgeCentreImagePickerTarget.BLOG_CONTENT)}
              disabled={isPending}
            >
              <ImagePlus className="h-4 w-4" />
              Add image from library
            </Button>
          </div>

          <KnowledgeCentreRichTextEditor
            ref={editorRef}
            value={content}
            onChange={(nextContent) => {
              setContent(nextContent);
              clearFieldError("content");
            }}
            disabled={isPending}
            onImageInsertError={(message) => {
              setErrorMessage(message);
              setSuccessMessage(null);
            }}
          />
          {fieldErrors.content ? <p className="text-xs text-error">{fieldErrors.content}</p> : null}
        </div>

        <Dialog
          open={isImagePickerOpen}
          onOpenChange={(open) => {
            setIsImagePickerOpen(open);
            if (!open) {
              setIsImageUploadVisible(false);
              setIsImagePickerLoading(false);
            }
          }}
        >
          <DialogContent className="max-h-[90vh] max-w-6xl overflow-hidden border-[#d4dce4] bg-white p-0">
            <DialogHeader className="border-b border-[#d4dce4] px-6 pt-6">
              <DialogTitle className="text-[#1c4966]">
                {imagePickerTarget === knowledgeCentreImagePickerTarget.BLOG_HEADER
                  ? "Choose header image"
                  : "Choose content image"}
              </DialogTitle>
              <DialogDescription>
                Upload a new Knowledge Centre image or select one from your library without leaving
                the blog editor.
              </DialogDescription>
            </DialogHeader>

            <div className="max-h-[calc(90vh-88px)] space-y-4 overflow-y-auto px-6 pb-6">
              {isImageUploadVisible ? (
                <KnowledgeCentreImageAddClient
                  initialPickerTarget={imagePickerTarget}
                  onUploadComplete={async () => {
                    await refreshLibraryItems(imagePickerTarget);
                    setIsImageUploadVisible(false);
                    setErrorMessage(null);
                    setSuccessMessage("Image uploaded. You can select it from the library.");
                  }}
                />
              ) : null}

              <KnowledgeCentreImageLibrary
                initialItems={pickerItems}
                isLoading={isImagePickerLoading}
                onAddImageClick={() => setIsImageUploadVisible((current) => !current)}
                onSelectImage={applySelectedLibraryImage}
                pickerTarget={imagePickerTarget}
                selectedMediaId={
                  imagePickerTarget === knowledgeCentreImagePickerTarget.BLOG_HEADER
                    ? headerImageMediaId
                    : null
                }
              />
            </div>
          </DialogContent>
        </Dialog>

        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" asChild>
            <Link href={backHref}>Back</Link>
          </Button>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => saveBlog("D")}>
            Save draft
          </Button>
          <Button type="button" disabled={isPending} onClick={() => saveBlog("A")}>
            {initialBlog.blogId ? "Save and publish" : "Publish blog"}
          </Button>
        </div>
      </div>
    </div>
  );
}
