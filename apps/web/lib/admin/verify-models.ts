export type ValidateChangesCounts = {
  verifyAccCnt: number;
  verifyIdAndPhotoCnt: number;
  verifyAccPhotoIdCnt: number;
  verifyAccPhotoCnt: number;
  verifyAccAddressCnt: number;
  verifyAccReferenceCnt: number;
  verifyDbsCnt: number;
  verifyPhotoCnt: number;
  verifyVideoCnt: number;
  verifyGroupNameCnt: number;
  verifyAddSubjectCnt: number;
  verifyProfileTitleCnt: number;
  verifyAboutCnt: number;
  verifyCertificateCnt: number;
  verifyKnowledgeImageCnt: number;
  verifyKnowledgeCourseCnt: number;
};

export type ValidateChangesCountKey = keyof ValidateChangesCounts;

export type ValidateChangesRouteItem = {
  label: string;
  countKey: ValidateChangesCountKey;
  href: string;
  column: 1 | 2 | 3;
};

export const validateChangesRouteItems: readonly ValidateChangesRouteItem[] = [
  {
    label: "Profile photo",
    countKey: "verifyPhotoCnt",
    href: "/admin/verify/check-profile-photo",
    column: 1
  },
  {
    label: "Profile video",
    countKey: "verifyVideoCnt",
    href: "/admin/verify/check-tutor-video",
    column: 2
  },
  {
    label: "Group name",
    countKey: "verifyGroupNameCnt",
    href: "/admin/verify/check-group-name",
    column: 3
  },
  {
    label: "Add Subject",
    countKey: "verifyAddSubjectCnt",
    href: "/admin/verify/check-add-subject",
    column: 1
  },
  {
    label: "Profile titles",
    countKey: "verifyProfileTitleCnt",
    href: "/admin/verify/check-profile-title",
    column: 2
  },
  {
    label: "About section",
    countKey: "verifyAboutCnt",
    href: "/admin/verify/check-about",
    column: 3
  },
  {
    label: "Certificate",
    countKey: "verifyCertificateCnt",
    href: "/admin/verify/check-certificate",
    column: 1
  },
  {
    label: "Knowledge images",
    countKey: "verifyKnowledgeImageCnt",
    href: "/admin/verify/check-knowledge-centre-images",
    column: 2
  },
  {
    label: "Knowledge courses",
    countKey: "verifyKnowledgeCourseCnt",
    href: "/admin/verify/check-knowledge-centre-courses",
    column: 3
  },
  {
    label: "DBS",
    countKey: "verifyDbsCnt",
    href: "/admin/verify/check-dbs",
    column: 2
  },
  {
    label: "Proof of ID",
    countKey: "verifyAccPhotoIdCnt",
    href: "/admin/verify/check-proof-of-id",
    column: 3
  },
  {
    label: "Auth Photo",
    countKey: "verifyAccPhotoCnt",
    href: "/admin/verify/check-auth-photo",
    column: 1
  },
  {
    label: "Proof of Address",
    countKey: "verifyAccAddressCnt",
    href: "/admin/verify/check-proof-of-address",
    column: 2
  },
  {
    label: "References",
    countKey: "verifyAccReferenceCnt",
    href: "/admin/verify/check-references",
    column: 3
  },
  {
    label: "Profile photo verses ID",
    countKey: "verifyIdAndPhotoCnt",
    href: "/admin/verify/check-photo-vs-id",
    column: 1
  }
];

export type AdminActionResult = {
  ok: boolean;
  message?: string;
};

export type AdminVerifyMediaItem = {
  mediaId: number;
  userId: number;
  mediaCatId: number;
  mediaTypeId: number;
  slotNo: number;
  fileSuffix: string;
  status: string;
  verifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  issCtryId: number | null;
  issCountry: string | null;
  dbsNo: string | null;
  issueExpiryDt: string | null;
  previewUrl: string | null;
};

export type AdminVerifyAboutItem = {
  userId: number;
  aboutYouNew: string;
  experienceNew: string;
  methodsNew: string;
};

export type AdminVerifyDbsGroup = {
  certificateId: number;
  tutorId: number;
  dbsNo: string;
  userIds: number[];
  issueDate: string | null;
  expiryDate: string | null;
  status: string;
  submittedAt: string | null;
  items: Array<{
    fileId: number;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    pageNumber: number | null;
    previewUrl: string | null;
  }>;
};

export type AdminVerifyPhotoVsIdItem = {
  userId: number;
  proofOfId: AdminVerifyMediaItem;
  authPhoto: AdminVerifyMediaItem;
};

export type AdminVerifyCertificateExam = {
  subject: string;
  grade: string;
};

export type AdminVerifyCertificateItem = {
  certificateId: number;
  userId: number;
  mediaId: number;
  mediaCatId: number;
  mediaTypeId: number;
  slotNo: number;
  fileSuffix: string;
  status: string;
  mediaVerifiedBy: number | null;
  certificateVerifiedBy: number | null;
  institute: string;
  level: string;
  certificateYear: number;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
  exams: AdminVerifyCertificateExam[];
};

export type AdminVerifyProfileTitleItem = {
  userId: number;
  currentProfileTitle: string | null;
  profileTitleNew: string;
  profileTitleError: string | null;
};

export type AdminVerifyReferenceItem = {
  referenceId: number;
  userId: number;
  refereeTitle: string;
  refereeFirstName: string;
  refereeLastName: string;
  refereeEmail: string;
  responseTitle: string;
  responseFirstName: string;
  responseLastName: string;
  address1: string;
  address2: string;
  town: string;
  county: string;
  postcode: string;
  phone: string;
  relationshipLabel: string;
  howLongLabel: string;
  trustworthyLabel: string;
  reliableLabel: string;
  timekeepingLabel: string;
  taughtBeforeLabel: string;
  lessonsLabel: string;
  favourableLabel: string;
  safeguardingLabel: string;
  comment: string;
  submittedDate: string | null;
};

export type AdminVerifyKnowledgeCentreCourseItem = {
  courseId: number;
  createdByUserId: number;
  title: string;
  shortDescription: string;
  subjectLabel: string;
  visibilityScope: string;
  publicationStatus: string;
  submittedDate: string | null;
  rejectionReason: string | null;
  numberOfBlogsContained: number;
  headerImagePreviewUrl: string | null;
  tags: string[];
  levelLabels: string[];
};
