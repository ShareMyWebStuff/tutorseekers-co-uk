export const KNOWLEDGE_CENTRE_SERVICE_CODE = "KNOWLEDGE_CENTRE";

export const knowledgeCentreSearchContentType = {
  BLOGS: "blogs",
  COURSES: "courses"
} as const;

export type KnowledgeCentreSearchContentType =
  (typeof knowledgeCentreSearchContentType)[keyof typeof knowledgeCentreSearchContentType];

export const knowledgeCentreVisibility = {
  PUBLIC: "P",
  SUBSCRIBER: "S",
  PRIVATE: "R"
} as const;

export type KnowledgeCentreVisibilityScope =
  (typeof knowledgeCentreVisibility)[keyof typeof knowledgeCentreVisibility];

export const knowledgeCentrePublicationStatus = {
  DRAFT: "D",
  PENDING: "P",
  APPROVED: "A",
  REJECTED: "R"
} as const;

export type KnowledgeCentrePublicationStatus =
  (typeof knowledgeCentrePublicationStatus)[keyof typeof knowledgeCentrePublicationStatus];

export const knowledgeCentreImageUsageKind = {
  BLOG_HEADER: "H",
  BLOG_CONTENT: "C",
  COURSE_HEADER: "R"
} as const;

export type KnowledgeCentreImageUsageKind =
  (typeof knowledgeCentreImageUsageKind)[keyof typeof knowledgeCentreImageUsageKind];

export const knowledgeCentreImagePurpose = {
  HEADER: "header",
  CONTENT: "content"
} as const;

export type KnowledgeCentreImagePurpose =
  (typeof knowledgeCentreImagePurpose)[keyof typeof knowledgeCentreImagePurpose];

export const knowledgeCentreImagePickerTarget = {
  COURSE_HEADER: "course-header",
  BLOG_HEADER: "blog-header",
  BLOG_CONTENT: "blog-content"
} as const;

export type KnowledgeCentreImagePickerTarget =
  (typeof knowledgeCentreImagePickerTarget)[keyof typeof knowledgeCentreImagePickerTarget];

export function isKnowledgeCentreImagePickerTarget(
  value: unknown
): value is KnowledgeCentreImagePickerTarget {
  return (
    typeof value === "string" &&
    Object.values(knowledgeCentreImagePickerTarget).includes(
      value as KnowledgeCentreImagePickerTarget
    )
  );
}

export function getKnowledgeCentreVisibilityLabel(
  value: KnowledgeCentreVisibilityScope
): string {
  switch (value) {
    case knowledgeCentreVisibility.SUBSCRIBER:
      return "Subscriber only";
    case knowledgeCentreVisibility.PRIVATE:
      return "Private";
    default:
      return "Public";
  }
}

export function getKnowledgeCentrePublicationStatusLabel(
  value: KnowledgeCentrePublicationStatus
): string {
  switch (value) {
    case knowledgeCentrePublicationStatus.DRAFT:
      return "Draft";
    case knowledgeCentrePublicationStatus.PENDING:
      return "Pending review";
    case knowledgeCentrePublicationStatus.APPROVED:
      return "Approved";
    case knowledgeCentrePublicationStatus.REJECTED:
      return "Changes requested";
    default:
      return "Draft";
  }
}

export function getKnowledgeCentreSearchContentTypeLabel(
  value: KnowledgeCentreSearchContentType
): string {
  return value === knowledgeCentreSearchContentType.COURSES ? "Courses" : "Blogs";
}

export function getKnowledgeCentreImagePickerPurpose(
  value: KnowledgeCentreImagePickerTarget | null
): KnowledgeCentreImagePurpose | null {
  if (
    value === knowledgeCentreImagePickerTarget.COURSE_HEADER ||
    value === knowledgeCentreImagePickerTarget.BLOG_HEADER
  ) {
    return knowledgeCentreImagePurpose.HEADER;
  }

  if (value === knowledgeCentreImagePickerTarget.BLOG_CONTENT) {
    return knowledgeCentreImagePurpose.CONTENT;
  }

  return null;
}
