import "server-only";

import { query, type DbRow } from "@acme/db";

export type LanguageOption = {
  languageId: number;
  language: string;
};

export type ProficiencyOption = {
  proficiencyId: number;
  proficiency: string;
};

export type UserLanguage = {
  languageId: number;
  language: string;
  spokenProficiencyId: number;
  spokenProficiency: string;
  writtenProficiencyId: number;
  writtenProficiency: string;
  native: boolean;
};

type LanguageOptionRow = DbRow & {
  languageId: number | string;
  language: string;
};

type ProficiencyOptionRow = DbRow & {
  proficiencyId: number | string;
  proficiency: string;
};

type UserLanguageRow = DbRow & {
  languageId: number | string;
  language: string;
  spokenProficiencyId: number | string;
  spokenProficiency: string;
  writtenProficiencyId: number | string;
  writtenProficiency: string;
  native: boolean | number | string;
};

type ProcedureLanguageRow = DbRow & {
  languageId?: unknown;
  language?: unknown;
  spokenProficiencyId?: unknown;
  spoken_proficiency_id?: unknown;
  spokenProficiency?: unknown;
  spoken_proficiency?: unknown;
  writtenProficiencyId?: unknown;
  written_proficiency_id?: unknown;
  writtenProficiency?: unknown;
  written_proficiency?: unknown;
  native?: unknown;
};

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }

    const parsed = Number.parseInt(trimmed, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toNonEmptyString(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "y" || normalized === "yes" || normalized === "true";
  }

  return false;
}

function normalizeUserLanguageRow(row: UserLanguageRow): UserLanguage | null {
  const languageId = toPositiveInteger(row.languageId);
  const spokenProficiencyId = toPositiveInteger(row.spokenProficiencyId);
  const writtenProficiencyId = toPositiveInteger(row.writtenProficiencyId);
  const language = toNonEmptyString(row.language);
  const spokenProficiency = toNonEmptyString(row.spokenProficiency);
  const writtenProficiency = toNonEmptyString(row.writtenProficiency);

  if (
    languageId === null ||
    spokenProficiencyId === null ||
    writtenProficiencyId === null ||
    language.length === 0 ||
    spokenProficiency.length === 0 ||
    writtenProficiency.length === 0
  ) {
    return null;
  }

  return {
    languageId,
    language,
    spokenProficiencyId,
    spokenProficiency,
    writtenProficiencyId,
    writtenProficiency,
    native: toBoolean(row.native)
  };
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProcedureLanguageRow(value: unknown): value is ProcedureLanguageRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  const languageId = toPositiveInteger(value.languageId);
  const language = toNonEmptyString(value.language);
  const spoken = toNonEmptyString(value.spokenProficiency ?? value.spoken_proficiency);
  const written = toNonEmptyString(value.writtenProficiency ?? value.written_proficiency);

  return languageId !== null && language.length > 0 && spoken.length > 0 && written.length > 0;
}

function collectProcedureLanguageRows(rawProcedureResult: unknown): ProcedureLanguageRow[] {
  const rows: ProcedureLanguageRow[] = [];

  const visit = (node: unknown): void => {
    if (!Array.isArray(node)) {
      return;
    }

    for (const item of node) {
      if (isProcedureLanguageRow(item)) {
        rows.push(item);
        continue;
      }

      if (Array.isArray(item)) {
        visit(item);
      }
    }
  };

  visit(rawProcedureResult);
  return rows;
}

function normalizeProcedureLanguageRow(row: ProcedureLanguageRow): UserLanguage | null {
  const languageId = toPositiveInteger(row.languageId);
  const spokenProficiencyId = toPositiveInteger(
    row.spokenProficiencyId ?? row.spoken_proficiency_id
  );
  const writtenProficiencyId = toPositiveInteger(
    row.writtenProficiencyId ?? row.written_proficiency_id
  );
  const language = toNonEmptyString(row.language);
  const spokenProficiency = toNonEmptyString(row.spokenProficiency ?? row.spoken_proficiency);
  const writtenProficiency = toNonEmptyString(row.writtenProficiency ?? row.written_proficiency);

  if (
    languageId === null ||
    spokenProficiencyId === null ||
    writtenProficiencyId === null ||
    language.length === 0 ||
    spokenProficiency.length === 0 ||
    writtenProficiency.length === 0
  ) {
    return null;
  }

  return {
    languageId,
    language,
    spokenProficiencyId,
    spokenProficiency,
    writtenProficiencyId,
    writtenProficiency,
    native: toBoolean(row.native)
  };
}

function sortLanguages(rows: UserLanguage[]): UserLanguage[] {
  return [...rows].sort((left, right) => left.language.localeCompare(right.language));
}

export function getLanguagesFromProcedureResult(rawProcedureResult: unknown): UserLanguage[] {
  const rawRows = collectProcedureLanguageRows(rawProcedureResult);
  const deduped = new Map<number, UserLanguage>();

  for (const row of rawRows) {
    const normalized = normalizeProcedureLanguageRow(row);
    if (!normalized) {
      continue;
    }

    if (!deduped.has(normalized.languageId)) {
      deduped.set(normalized.languageId, normalized);
    }
  }

  return sortLanguages(Array.from(deduped.values()));
}

export async function getLanguageOptions(): Promise<LanguageOption[]> {
  const rows = await query<LanguageOptionRow>(
    "SELECT languageId, language FROM lan_language ORDER BY language ASC"
  );

  return rows
    .map((row) => {
      const languageId = toPositiveInteger(row.languageId);
      const language = toNonEmptyString(row.language);
      if (languageId === null || language.length === 0) {
        return null;
      }

      return { languageId, language };
    })
    .filter((row): row is LanguageOption => row !== null);
}

export async function getProficiencyOptions(): Promise<ProficiencyOption[]> {
  const rows = await query<ProficiencyOptionRow>(
    "SELECT proficiencyId, proficiency FROM lan_proficiency ORDER BY proficiencyId ASC"
  );

  return rows
    .map((row) => {
      const proficiencyId = toPositiveInteger(row.proficiencyId);
      const proficiency = toNonEmptyString(row.proficiency);
      if (proficiencyId === null || proficiency.length === 0) {
        return null;
      }

      return { proficiencyId, proficiency };
    })
    .filter((row): row is ProficiencyOption => row !== null);
}

export async function getUserLanguagesForMember(userId: number): Promise<UserLanguage[]> {
  const rows = await query<UserLanguageRow>(
    `
      SELECT
        ul.languageId,
        ll.language,
        ul.spokenProficiencyId,
        lsp.proficiency AS spokenProficiency,
        ul.writtenProficiencyId,
        lwp.proficiency AS writtenProficiency,
        ul.native
      FROM user_language ul
      INNER JOIN lan_language ll ON ul.languageId = ll.languageId
      INNER JOIN lan_proficiency lsp ON ul.spokenProficiencyId = lsp.proficiencyId
      INNER JOIN lan_proficiency lwp ON ul.writtenProficiencyId = lwp.proficiencyId
      WHERE ul.userId = ?
      ORDER BY ll.language ASC
    `,
    [userId]
  );

  return rows
    .map(normalizeUserLanguageRow)
    .filter((row): row is UserLanguage => row !== null);
}

export async function getLanguagesEditorData(userId: number): Promise<{
  languageOptions: LanguageOption[];
  proficiencyOptions: ProficiencyOption[];
  languages: UserLanguage[];
}> {
  const [languageOptions, proficiencyOptions, languages] = await Promise.all([
    getLanguageOptions(),
    getProficiencyOptions(),
    getUserLanguagesForMember(userId)
  ]);

  return {
    languageOptions,
    proficiencyOptions,
    languages
  };
}
