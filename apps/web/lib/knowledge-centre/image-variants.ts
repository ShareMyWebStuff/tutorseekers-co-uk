import { normalizeFileSuffix } from "@/lib/member/media-validation";

export const knowledgeCentreImageVariantType = {
  HEADER: "header",
  CARD: "card"
} as const;

export type KnowledgeCentreImageVariantType =
  (typeof knowledgeCentreImageVariantType)[keyof typeof knowledgeCentreImageVariantType];

export const knowledgeCentreImageVariantTypes = Object.values(knowledgeCentreImageVariantType);

export function isKnowledgeCentreImageVariantType(
  value: unknown
): value is KnowledgeCentreImageVariantType {
  return (
    typeof value === "string" &&
    knowledgeCentreImageVariantTypes.includes(value as KnowledgeCentreImageVariantType)
  );
}

export type KnowledgeCentreImageVariantDefinition = {
  variantType: KnowledgeCentreImageVariantType;
  label: string;
  aspectRatio: number;
  targetWidth: number;
  targetHeight: number;
};

export const knowledgeCentreImageVariantDefinitions: Record<
  KnowledgeCentreImageVariantType,
  KnowledgeCentreImageVariantDefinition
> = {
  [knowledgeCentreImageVariantType.HEADER]: {
    variantType: knowledgeCentreImageVariantType.HEADER,
    label: "Header crop",
    aspectRatio: 7 / 2,
    targetWidth: 1680,
    targetHeight: 480
  },
  [knowledgeCentreImageVariantType.CARD]: {
    variantType: knowledgeCentreImageVariantType.CARD,
    label: "Card crop",
    aspectRatio: 14 / 11,
    targetWidth: 840,
    targetHeight: 660
  }
};

export const knowledgeCentreImageUploadGuidance = {
  recommendedWidth: 2400,
  recommendedHeight: 1600,
  minWidth: 1200,
  minHeight: 900,
  maxUploadBytes: 20 * 1024 * 1024,
  outputContentType: "image/webp",
  outputFileSuffix: "webp"
} as const;

export function buildKnowledgeCentreImageVariantObjectKey(input: {
  userId: number;
  mediaId: number;
  variantType: KnowledgeCentreImageVariantType;
  fileSuffix: string;
}): string {
  const suffix = normalizeFileSuffix(input.fileSuffix);
  return `blogImages/${input.userId}/blogImage_${input.mediaId}_${input.variantType}.${suffix}`;
}
