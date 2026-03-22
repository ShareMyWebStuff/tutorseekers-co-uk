export const mediaCategory = {
  PROFILE_PHOTO: 1,
  TUTOR_VIDEO: 2,
  PROOF_OF_ID: 3,
  PROOF_OF_ADDRESS: 4,
  DBS: 5,
  AUTH_PHOTO: 6,
  REFERENCES: 7,
  EXAM_CERTIFICATE: 8,
  RECEIPTS: 9,
  TRAINING_VIDEOS: 10,
  TRAINING_PHOTOS: 11,
  BLOG_IMAGES: 12
} as const;

export const mediaType = {
  PROFILE_PHOTO: 10,
  PROFILE_VIDEO: 20,
  ID_PASSPORT: 30,
  ID_DRIVING_LICENCE: 31,
  ADDR_DRIVING_LICENCE: 40,
  ADDR_COUNCIL_TAX: 41,
  ADDR_UTILITY: 42,
  ADDR_BANK: 43,
  ADDR_CREDIT_CARD: 44,
  ADDR_CREDIT_UNION: 45,
  ADDR_TENANCY: 46,
  ADDR_MORTGAGE: 47,
  ADDR_BENEFIT: 48,
  ADDR_HMRC_TAX: 49,
  ADDR_DWP: 50,
  DBS: 60,
  AUTH_PHOTO: 70,
  REFERENCE: 80,
  EXAM_CERTIFICATE: 90,
  TUTOR_RECEIPTS: 100,
  TRAINING_VIDEOS: 110,
  TRAINING_PHOTOS: 120,
  BLOG_IMAGE: 130
} as const;

export type MediaCategoryId = (typeof mediaCategory)[keyof typeof mediaCategory];
export type MediaTypeId = (typeof mediaType)[keyof typeof mediaType];

export const MEDIA_CATEGORY_ALLOWED_TYPES: Record<MediaCategoryId, readonly MediaTypeId[]> = {
  [mediaCategory.PROFILE_PHOTO]: [mediaType.PROFILE_PHOTO],
  [mediaCategory.TUTOR_VIDEO]: [mediaType.PROFILE_VIDEO],
  [mediaCategory.PROOF_OF_ID]: [mediaType.ID_PASSPORT, mediaType.ID_DRIVING_LICENCE],
  [mediaCategory.PROOF_OF_ADDRESS]: [
    mediaType.ADDR_DRIVING_LICENCE,
    mediaType.ADDR_COUNCIL_TAX,
    mediaType.ADDR_UTILITY,
    mediaType.ADDR_BANK,
    mediaType.ADDR_CREDIT_CARD,
    mediaType.ADDR_CREDIT_UNION,
    mediaType.ADDR_TENANCY,
    mediaType.ADDR_MORTGAGE,
    mediaType.ADDR_BENEFIT,
    mediaType.ADDR_HMRC_TAX,
    mediaType.ADDR_DWP
  ],
  [mediaCategory.DBS]: [mediaType.DBS],
  [mediaCategory.AUTH_PHOTO]: [mediaType.AUTH_PHOTO],
  [mediaCategory.REFERENCES]: [mediaType.REFERENCE],
  [mediaCategory.EXAM_CERTIFICATE]: [mediaType.EXAM_CERTIFICATE],
  [mediaCategory.RECEIPTS]: [mediaType.TUTOR_RECEIPTS],
  [mediaCategory.TRAINING_VIDEOS]: [mediaType.TRAINING_VIDEOS],
  [mediaCategory.TRAINING_PHOTOS]: [mediaType.TRAINING_PHOTOS],
  [mediaCategory.BLOG_IMAGES]: [mediaType.BLOG_IMAGE]
};

export const MEDIA_CATEGORY_SLOT_LIMITS: Record<MediaCategoryId, number | null> = {
  [mediaCategory.PROFILE_PHOTO]: 5,
  [mediaCategory.TUTOR_VIDEO]: 2,
  [mediaCategory.PROOF_OF_ID]: 2,
  [mediaCategory.PROOF_OF_ADDRESS]: 2,
  [mediaCategory.DBS]: 3,
  [mediaCategory.AUTH_PHOTO]: 1,
  [mediaCategory.REFERENCES]: 4,
  [mediaCategory.EXAM_CERTIFICATE]: 10,
  [mediaCategory.RECEIPTS]: null,
  [mediaCategory.TRAINING_VIDEOS]: null,
  [mediaCategory.TRAINING_PHOTOS]: null,
  [mediaCategory.BLOG_IMAGES]: null
};

export const PROFILE_MEDIA_CAT_SEGMENTS = {
  photo: mediaCategory.PROFILE_PHOTO,
  video: mediaCategory.TUTOR_VIDEO
} as const;

export const AUTH_MEDIA_CAT_SEGMENTS = {
  "proof-of-id": mediaCategory.PROOF_OF_ID,
  "proof-of-address": mediaCategory.PROOF_OF_ADDRESS,
  dbs: mediaCategory.DBS,
  photo: mediaCategory.AUTH_PHOTO,
  references: mediaCategory.REFERENCES
} as const;

export const MEDIA_TYPE_LABELS: Record<MediaTypeId, string> = {
  [mediaType.PROFILE_PHOTO]: "Profile photo",
  [mediaType.PROFILE_VIDEO]: "Profile video",
  [mediaType.ID_PASSPORT]: "Passport",
  [mediaType.ID_DRIVING_LICENCE]: "Driving licence (ID)",
  [mediaType.ADDR_DRIVING_LICENCE]: "Driving licence (Address)",
  [mediaType.ADDR_COUNCIL_TAX]: "Council tax",
  [mediaType.ADDR_UTILITY]: "Utility bill",
  [mediaType.ADDR_BANK]: "Bank statement",
  [mediaType.ADDR_CREDIT_CARD]: "Credit card statement",
  [mediaType.ADDR_CREDIT_UNION]: "Credit union statement",
  [mediaType.ADDR_TENANCY]: "Tenancy agreement",
  [mediaType.ADDR_MORTGAGE]: "Mortgage statement",
  [mediaType.ADDR_BENEFIT]: "Benefit letter",
  [mediaType.ADDR_HMRC_TAX]: "HMRC tax letter",
  [mediaType.ADDR_DWP]: "DWP letter",
  [mediaType.DBS]: "DBS",
  [mediaType.AUTH_PHOTO]: "Authentication photo",
  [mediaType.REFERENCE]: "Reference",
  [mediaType.EXAM_CERTIFICATE]: "Exam certificate",
  [mediaType.TUTOR_RECEIPTS]: "Tutor receipt",
  [mediaType.TRAINING_VIDEOS]: "Training video",
  [mediaType.TRAINING_PHOTOS]: "Training photo",
  [mediaType.BLOG_IMAGE]: "Blog image"
};
