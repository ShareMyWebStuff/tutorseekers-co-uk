export function normalizeKnowledgeTag(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .slice(0, 100);
}

export function uniqueKnowledgeTags(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const trimmed = value.trim();
    const normalized = normalizeKnowledgeTag(trimmed);
    if (normalized.length === 0 || seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    result.push(trimmed.slice(0, 100));
  }

  return result;
}

export function parseKeywordSearchInput(rawValue: string): string[] {
  return uniqueKnowledgeTags(
    rawValue
      .split(/[,\n]/)
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
  );
}

export function formatKnowledgeCentreDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(parsed);
}
