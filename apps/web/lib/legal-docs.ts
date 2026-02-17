export const LEGAL_DOC_TYPES = [
  "terms",
  "privacy",
  "cookie",
  "safeguarding"
] as const;

export type LegalDocType = (typeof LEGAL_DOC_TYPES)[number];

export function isLegalDocType(doc: string): doc is LegalDocType {
  return LEGAL_DOC_TYPES.includes(doc as LegalDocType);
}
