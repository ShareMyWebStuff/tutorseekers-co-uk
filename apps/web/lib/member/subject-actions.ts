"use server";

import { execute, query, type DbRow } from "@acme/db";
import { z } from "zod";

import {
  getSubjectLevelOptionsForSubject,
  getUserSubjectsForMember
} from "@/lib/member/subject-data";
import { refreshTutorProfileSurfaces } from "@/lib/member/profile-revalidation";
import { getSessionMemberContext } from "@/lib/member/session-member";
import {
  addSubjectDraftSchema,
  type SubjectDraftField,
  type SubjectDraftFieldErrors,
  type SubjectDraftValues
} from "@/lib/member/subject-schema";
import type { SubjectLevelOption, UserSubject } from "@/lib/member/subject-shared";

type ExistingSubjectLevelRow = DbRow & {
  subLevelId: number | string;
};

type AddSubjectsResult =
  | {
      ok: true;
      subjects: UserSubject[];
      message?: string;
      skippedLevelIds: number[];
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: SubjectDraftFieldErrors;
    };

type DeleteSubjectInput = {
  subjectId: number;
  subLevelId: number;
};

type DeleteSubjectResult =
  | {
      ok: true;
      subjects: UserSubject[];
    }
  | {
      ok: false;
      message: string;
    };

type FetchSubjectLevelsResult =
  | {
      ok: true;
      levels: SubjectLevelOption[];
    }
  | {
      ok: false;
      message: string;
      levels: SubjectLevelOption[];
    };

const deleteSubjectSchema = z.object({
  subjectId: z.number().int().positive(),
  subLevelId: z.number().int().positive()
});

const fetchLevelsSchema = z.object({
  subjectId: z.number().int().positive()
});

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

function issuePathToField(path: ReadonlyArray<PropertyKey>): SubjectDraftField | null {
  const first = path[0];
  if (
    first === "subjectId" ||
    first === "levelIds" ||
    first === "inPersonRate" ||
    first === "onlineRate" ||
    first === "rates"
  ) {
    return first;
  }

  return null;
}

function mapZodIssuesToFieldErrors(issues: z.ZodIssue[]): SubjectDraftFieldErrors {
  const fieldErrors: SubjectDraftFieldErrors = {};

  for (const issue of issues) {
    const field = issuePathToField(issue.path);
    if (!field || fieldErrors[field]) {
      continue;
    }

    fieldErrors[field] = issue.message;
  }

  return fieldErrors;
}

async function ensureSessionUserId(): Promise<number | null> {
  const sessionMember = await getSessionMemberContext();
  return sessionMember?.userId ?? null;
}

export async function fetchSubjectLevelsForSession(
  subjectId: number
): Promise<FetchSubjectLevelsResult> {
  const sessionUserId = await ensureSessionUserId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in to update subjects.",
      levels: []
    };
  }

  const parsed = fetchLevelsSchema.safeParse({ subjectId });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Select a valid subject.",
      levels: []
    };
  }

  try {
    const levels = await getSubjectLevelOptionsForSubject(parsed.data.subjectId);
    return {
      ok: true,
      levels
    };
  } catch (error) {
    console.error("[subjects] failed to fetch levels", error);
    return {
      ok: false,
      message: "Unable to load levels right now.",
      levels: []
    };
  }
}

export async function addUserSubjectsForSession(
  payload: SubjectDraftValues
): Promise<AddSubjectsResult> {
  const sessionUserId = await ensureSessionUserId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in to update subjects."
    };
  }

  const parsed = addSubjectDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: mapZodIssuesToFieldErrors(parsed.error.issues)
    };
  }

  const { subjectId, levelIds, inPersonRate, onlineRate } = parsed.data;

  const placeholders = levelIds.map(() => "?").join(", ");
  const existingRows = await query<ExistingSubjectLevelRow>(
    `
      SELECT subLevelId
      FROM user_subject
      WHERE userId = ?
        AND subjectId = ?
        AND subLevelId IN (${placeholders})
    `,
    [sessionUserId, subjectId, ...levelIds]
  );

  const existingLevelIds = new Set<number>();
  for (const row of existingRows) {
    const levelId = toPositiveInteger(row.subLevelId);
    if (levelId !== null) {
      existingLevelIds.add(levelId);
    }
  }

  const newLevelIds = levelIds.filter((levelId) => !existingLevelIds.has(levelId));
  const skippedLevelIds = levelIds.filter((levelId) => existingLevelIds.has(levelId));

  try {
    if (skippedLevelIds.length > 0) {
      const updatePlaceholders = skippedLevelIds.map(() => "?").join(", ");
      await execute(
        `
          UPDATE user_subject
          SET inPerson = ?,
              online = ?
          WHERE userId = ?
            AND subjectId = ?
            AND subLevelId IN (${updatePlaceholders})
        `,
        [inPersonRate, onlineRate, sessionUserId, subjectId, ...skippedLevelIds]
      );
    }

    if (newLevelIds.length > 0) {
      const insertValues = newLevelIds.map(() => "(?, ?, ?, ?, ?)").join(", ");
      const insertParams: Array<number> = [];
      for (const levelId of newLevelIds) {
        insertParams.push(sessionUserId, subjectId, levelId, inPersonRate, onlineRate);
      }

      await execute(
        `
          INSERT INTO user_subject (
            userId,
            subjectId,
            subLevelId,
            inPerson,
            online
          ) VALUES ${insertValues}
        `,
        insertParams
      );
    }
  } catch (error) {
    console.error("[subjects] failed to add subjects", error);
    return {
      ok: false,
      message: "Unable to save subject levels right now. Please try again."
    };
  }

  const subjects = await getUserSubjectsForMember(sessionUserId);
  refreshTutorProfileSurfaces(sessionUserId, { sections: ["subjects"] });

  return {
    ok: true,
    subjects,
    skippedLevelIds,
    message:
      skippedLevelIds.length > 0 && newLevelIds.length > 0
        ? "Some existing levels were updated and new levels were added."
        : skippedLevelIds.length > 0
          ? "Subject updated successfully."
          : undefined
  };
}

export async function deleteUserSubjectForSession(
  payload: DeleteSubjectInput
): Promise<DeleteSubjectResult> {
  const sessionUserId = await ensureSessionUserId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in to update subjects."
    };
  }

  const parsed = deleteSubjectSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid subject selection."
    };
  }

  try {
    await execute(
      `
        DELETE FROM user_subject
        WHERE userId = ?
          AND subjectId = ?
          AND subLevelId = ?
      `,
      [sessionUserId, parsed.data.subjectId, parsed.data.subLevelId]
    );
  } catch (error) {
    console.error("[subjects] failed to delete subject", error);
    return {
      ok: false,
      message: "Unable to delete subject right now. Please try again."
    };
  }

  const subjects = await getUserSubjectsForMember(sessionUserId);
  refreshTutorProfileSurfaces(sessionUserId, { sections: ["subjects"] });

  return {
    ok: true,
    subjects
  };
}
