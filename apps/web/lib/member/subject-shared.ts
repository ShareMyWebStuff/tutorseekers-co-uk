export type SubjectOption = {
  subjectId: number;
  subject: string;
};

export type SubjectLevelOption = {
  subLevelId: number;
  levelItem: string;
  levelId: number;
  levelTitle: string;
  order: number;
};

export type UserSubject = {
  subjectId: number;
  subject: string;
  subLevelId: number;
  levelItem: string;
  inPerson: number | null;
  online: number | null;
};

export function formatPoundRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) {
    return "-";
  }

  if (rate === 0) {
    return "\u00A3 -";
  }

  return `\u00A3 ${rate.toFixed(2)}`;
}
