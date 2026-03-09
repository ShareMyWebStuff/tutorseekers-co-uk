import {
  MEDIA_CATEGORY_SLOT_LIMITS,
  mediaCategory,
  type MediaCategoryId
} from "@/lib/member/media-constants";

export type AuthMediaPageCopy = {
  title: string;
  description: string;
  slotLimit: number | null;
};

export type AuthMediaAddCopy = {
  title: string;
  description: string;
  dragDropText: string;
};

export function getAuthMediaPageCopy(mediaCatId: MediaCategoryId): AuthMediaPageCopy {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return {
      title: "Proof of Identity",
      description:
        "Upload a passport or driving licence so we can confirm your identity. Your driving licence can only be used once across ID and address checks.",
      slotLimit: MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId]
    };
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return {
      title: "Proof of Address",
      description:
        "Upload an accepted document that confirms your current address. If you use a driving licence here, it cannot also be used for your photo ID check.",
      slotLimit: MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId]
    };
  }

  if (mediaCatId === mediaCategory.DBS) {
    return {
      title: "DBS",
      description:
        "Upload your DBS document so the team can review and verify it. A verified DBS can help build trust with families on the platform.",
      slotLimit: MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId]
    };
  }

  return {
    title: "Authentication Photo",
    description:
      "Upload a recent photo of yourself holding the requested handwritten prompt so we can compare it against your ID documents.",
    slotLimit: MEDIA_CATEGORY_SLOT_LIMITS[mediaCatId]
  };
}

export function getAuthMediaAddCopy(mediaCatId: MediaCategoryId): AuthMediaAddCopy {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return {
      title: "Upload Photo ID",
      description:
        "Choose the type of photo ID you want to upload, then select the file and submit it for review. Your driving licence can only be used once across photo ID and proof of address.",
      dragDropText:
        "Drag and drop an image here, or click to choose a file (up to 1 image, max 8MB)"
    };
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return {
      title: "Upload Proof of Address",
      description:
        "Select the document type, add any required details, and upload the image for review. Driving licence can only be used once across photo ID and address verification.",
      dragDropText:
        "Drag and drop an image here, or click to choose a file (up to 1 image, max 8MB)"
    };
  }

  if (mediaCatId === mediaCategory.DBS) {
    return {
      title: "Upload DBS",
      description:
        "Upload a clear image of your DBS certificate and enter the DBS number and expiry date so our team can review it.",
      dragDropText:
        "Drag and drop an image here, or click to choose a file (up to 1 image, max 8MB)"
    };
  }

  return {
    title: "Upload Authentication Photo",
    description:
      "Take a recent photo of yourself holding the requested handwritten prompt, then upload it here for review.",
    dragDropText:
      "Drag and drop an image here, or click to choose a file (up to 1 image, max 8MB)"
  };
}
