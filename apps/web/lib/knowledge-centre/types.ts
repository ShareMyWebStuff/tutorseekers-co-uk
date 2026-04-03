import type { JSONContent } from "@tiptap/core";

import type {
  KnowledgeCentreSearchContentType,
  KnowledgeCentrePublicationStatus,
  KnowledgeCentreVisibilityScope
} from "@/lib/knowledge-centre/constants";

export type KnowledgeCentreSubjectSelection = {
  subjectId: number;
  subject: string;
};

export type KnowledgeCentreLevelOption = {
  subLevelId: number;
  levelItem: string;
  levelId: number;
  levelTitle: string;
  order: number;
};

export type KnowledgeCentreRichContent = JSONContent;

export type KnowledgeCentreImageLibraryItem = {
  mediaId: number;
  uploaderUserId: number;
  fileSuffix: string;
  status: string;
  previewUrl: string | null;
  headerPreviewUrl: string | null;
  cardPreviewUrl: string | null;
  tags: string[];
  isApproved: boolean;
  isOwnedByCurrentUser: boolean;
  allowHeader: boolean;
  allowContent: boolean;
};

export type KnowledgeCentreBlogShareMember = {
  userId: number;
  label: string;
  subtitle: string | null;
  accountTypeLabel: string;
};

export type KnowledgeCentreBlogListItem = {
  blogId: number;
  title: string;
  shortDescription: string;
  visibilityScope: KnowledgeCentreVisibilityScope;
  publicationStatus: KnowledgeCentrePublicationStatus;
  tags: string[];
  levels: string[];
  subjectLabel: string;
  headerImageUrl: string | null;
  cardImageUrl: string | null;
  course: { courseId: number; title: string } | null;
  canView: boolean;
  canEdit: boolean;
  canManageSharing: boolean;
  createdByCurrentUser: boolean;
  activePrivateShares: KnowledgeCentreBlogShareMember[];
};

export type KnowledgeCentreCourseListItem = {
  courseId: number;
  title: string;
  shortDescription: string;
  visibilityScope: KnowledgeCentreVisibilityScope;
  publicationStatus: KnowledgeCentrePublicationStatus;
  tags: string[];
  levels: string[];
  subjectLabel: string;
  headerImageUrl: string | null;
  numberOfBlogsContained: number;
  canView: boolean;
  canEdit: boolean;
  createdByCurrentUser: boolean;
};

export type KnowledgeCentreCourseSummary = {
  courseId: number;
  title: string;
  publicationStatus: KnowledgeCentrePublicationStatus;
  visibilityScope: KnowledgeCentreVisibilityScope;
  subjectId: number;
  levels: number[];
};

export type KnowledgeCentreSearchCriteria = {
  contentType: KnowledgeCentreSearchContentType;
  subjectId: number | null;
  levelId: number | null;
  keywords: string[];
};

export type KnowledgeCentreBlogReview = {
  reviewId: number;
  reviewerUserId: number;
  reviewerLabel: string;
  rating: number;
  comment: string;
  createdAt: string;
  reply: {
    replyId: number;
    repliedByUserId: number;
    comment: string;
    createdAt: string;
  } | null;
};

export type KnowledgeCentreCourseReview = KnowledgeCentreBlogReview;

export type KnowledgeCentreBlogEditorData = {
  blogId: number | null;
  title: string;
  shortDescription: string;
  subject: KnowledgeCentreSubjectSelection | null;
  levelIds: number[];
  tags: string[];
  visibilityScope: KnowledgeCentreVisibilityScope;
  publicationStatus: KnowledgeCentrePublicationStatus;
  headerImageMediaId: number | null;
  courseId: number | null;
  courseSectionId: number | null;
  content: KnowledgeCentreRichContent;
};

export type KnowledgeCentreCourseSectionDraft = {
  key: string;
  courseSectionId: number | null;
  title: string;
  sortOrder: number;
};

export type KnowledgeCentreCourseBlogAssignmentDraft = {
  blogId: number;
  sectionKey: string | null;
  sortOrder: number;
};

export type KnowledgeCentreCourseEditorData = {
  courseId: number | null;
  title: string;
  shortDescription: string;
  subject: KnowledgeCentreSubjectSelection | null;
  levelIds: number[];
  tags: string[];
  visibilityScope: KnowledgeCentreVisibilityScope;
  publicationStatus: KnowledgeCentrePublicationStatus;
  headerImageMediaId: number | null;
  rejectionReason: string | null;
  sections: KnowledgeCentreCourseSectionDraft[];
  blogAssignments: KnowledgeCentreCourseBlogAssignmentDraft[];
};

export type KnowledgeCentreBlogDetailData = {
  blogId: number;
  createdByUserId: number;
  title: string;
  shortDescription: string;
  subjectLabel: string;
  levelLabels: string[];
  tags: string[];
  visibilityScope: KnowledgeCentreVisibilityScope;
  publicationStatus: KnowledgeCentrePublicationStatus;
  publicationStatusLabel: string;
  headerImageUrl: string | null;
  content: KnowledgeCentreRichContent;
  course: { courseId: number; title: string } | null;
  reviews: KnowledgeCentreBlogReview[];
  numberOfRatings: number;
  averageRating: number;
  numberOfViews: number;
  canEdit: boolean;
  canManageSharing: boolean;
  canReplyToReviews: boolean;
  canReview: boolean;
  shareTargets: KnowledgeCentreBlogShareMember[];
  activePrivateShares: KnowledgeCentreBlogShareMember[];
};

export type KnowledgeCentreCourseDetailBlogItem = {
  blogId: number;
  title: string;
  shortDescription: string;
  courseSectionId: number | null;
  sectionTitle: string | null;
};

export type KnowledgeCentreCourseDetailData = {
  courseId: number;
  createdByUserId: number;
  title: string;
  shortDescription: string;
  subjectLabel: string;
  levelLabels: string[];
  tags: string[];
  visibilityScope: KnowledgeCentreVisibilityScope;
  publicationStatus: KnowledgeCentrePublicationStatus;
  publicationStatusLabel: string;
  headerImageUrl: string | null;
  blogs: KnowledgeCentreCourseDetailBlogItem[];
  reviews: KnowledgeCentreCourseReview[];
  numberOfRatings: number;
  averageRating: number;
  numberOfViews: number;
  canEdit: boolean;
  canReplyToReviews: boolean;
  canReview: boolean;
};

export type KnowledgeCentreSearchPageData = {
  criteria: KnowledgeCentreSearchCriteria;
  selectedSubject: KnowledgeCentreSubjectSelection | null;
  levelOptions: KnowledgeCentreLevelOption[];
  keywordInput: string;
  blogResults: KnowledgeCentreBlogListItem[];
  courseResults: KnowledgeCentreCourseListItem[];
  canCreate: boolean;
  blogShareTargets: KnowledgeCentreBlogShareMember[];
};
