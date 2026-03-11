"use server";

import { getSubjectLevelsBySubjectId, searchSubjectsByQuery } from "@/lib/db/subjects";
import type {
  TutorSearchLevelGroup,
  TutorSearchSubjectSuggestion
} from "@/lib/search/tutor-search-shared";

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

export async function searchTutorSubjectsAction(
  rawQuery: string
): Promise<TutorSearchSubjectSuggestion[]> {
  const query = rawQuery.trim();
  if (query.length < 2) {
    return [];
  }

  return searchSubjectsByQuery(query);
}

export async function getTutorSubjectLevelsAction(
  subjectIdInput: number | string
): Promise<TutorSearchLevelGroup[]> {
  const subjectId = toPositiveInteger(subjectIdInput);
  if (!subjectId) {
    return [];
  }

  const data = await getSubjectLevelsBySubjectId(subjectId);
  if (!data) {
    return [];
  }

  return data.levels.map((level) => ({
    levelId: level.levelId,
    levelTitle: level.levelTitle,
    items: level.items.map((item) => ({
      levelItemId: item.levelItemId,
      levelItemTitle: item.levelItemTitle,
      order: item.order
    }))
  }));
}
