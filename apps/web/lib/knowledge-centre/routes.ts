export function knowledgeCentreRoute(): string {
  return "/knowledge-centre";
}

export function knowledgeCentreCreateRoute(): string {
  return "/knowledge-centre/create";
}

function appendQueryParams(
  path: string,
  params: Record<string, string | null | undefined>
): string {
  const [pathWithoutHash, hash = ""] = path.split("#", 2);
  const [pathname, existingQuery = ""] = pathWithoutHash.split("?", 2);
  const searchParams = new URLSearchParams(existingQuery);

  for (const [key, value] of Object.entries(params)) {
    if (value == null || value.length === 0) {
      searchParams.delete(key);
      continue;
    }

    searchParams.set(key, value);
  }

  const query = searchParams.toString();
  return `${pathname}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
}

export function knowledgeCentreBlogCreateRoute(params?: {
  courseId?: number | string | null;
  courseSectionId?: number | string | null;
  returnTo?: string | null;
}): string {
  return appendQueryParams("/knowledge-centre/blogs/new", {
    courseId: params?.courseId ? String(params.courseId) : null,
    courseSectionId: params?.courseSectionId ? String(params.courseSectionId) : null,
    returnTo: params?.returnTo ?? null
  });
}

export function knowledgeCentreCourseCreateRoute(): string {
  return "/knowledge-centre/courses/new";
}

export function knowledgeCentreImageLibraryRoute(params?: {
  returnTo?: string | null;
  pickerTarget?: string | null;
  selectedMediaId?: number | string | null;
}): string {
  return appendQueryParams("/knowledge-centre/images", {
    returnTo: params?.returnTo ?? null,
    pickerTarget: params?.pickerTarget ?? null,
    selectedMediaId: params?.selectedMediaId != null ? String(params.selectedMediaId) : null
  });
}

export function knowledgeCentreImageAddRoute(params?: {
  returnTo?: string | null;
  pickerTarget?: string | null;
  selectedMediaId?: number | string | null;
}): string {
  return appendQueryParams("/knowledge-centre/images/add", {
    returnTo: params?.returnTo ?? null,
    pickerTarget: params?.pickerTarget ?? null,
    selectedMediaId: params?.selectedMediaId != null ? String(params.selectedMediaId) : null
  });
}

export function appendKnowledgeCentreDraftState(
  path: string,
  params?: {
    resumeDraft?: boolean;
    pickerTarget?: string | null;
    selectedMediaId?: number | string | null;
  }
): string {
  return appendQueryParams(path, {
    resumeDraft: params?.resumeDraft ? "1" : null,
    pickerTarget: params?.pickerTarget ?? null,
    selectedMediaId: params?.selectedMediaId != null ? String(params.selectedMediaId) : null
  });
}

export function normalizeKnowledgeCentreReturnTo(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }

  return value.startsWith("/knowledge-centre") ? value : null;
}

function appendReturnTo(path: string, returnTo?: string | null): string {
  if (!returnTo) {
    return path;
  }

  return appendQueryParams(path, { returnTo });
}

export function knowledgeCentreBlogRoute(
  blogId: number | string,
  params?: { returnTo?: string | null }
): string {
  return appendReturnTo(
    `/knowledge-centre/blogs/${encodeURIComponent(String(blogId))}`,
    params?.returnTo ?? null
  );
}

export function knowledgeCentreBlogEditRoute(
  blogId: number | string,
  params?: { returnTo?: string | null }
): string {
  return appendReturnTo(
    `/knowledge-centre/blogs/${encodeURIComponent(String(blogId))}/edit`,
    params?.returnTo ?? null
  );
}

export function knowledgeCentreCourseRoute(courseId: number | string): string {
  return `/knowledge-centre/courses/${encodeURIComponent(String(courseId))}`;
}

export function knowledgeCentreCourseEditRoute(courseId: number | string): string {
  return `${knowledgeCentreCourseRoute(courseId)}/edit`;
}

export function knowledgeCentreAdminVerifyCoursesRoute(): string {
  return "/admin/verify/check-knowledge-centre-courses";
}

export function knowledgeCentreAdminVerifyImagesRoute(): string {
  return "/admin/verify/check-knowledge-centre-images";
}
