"use server";

import { execute, query, type DbRow } from "@acme/db";
import { z } from "zod";

import { getSessionMemberContext } from "@/lib/member/session-member";
import { refreshTutorProfileSurfaces } from "@/lib/member/profile-revalidation";
import {
  addLanguageDraftSchema,
  type LanguageDraftField,
  type LanguageDraftFieldErrors,
  type LanguageDraftValues
} from "@/lib/member/language-schema";
import { getUserLanguagesForMember, type UserLanguage } from "@/lib/member/language-data";

type ExistsRow = DbRow & {
  hasLanguage: number;
};

type LanguageMutationResult =
  | {
      ok: true;
      languages: UserLanguage[];
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: LanguageDraftFieldErrors;
    };

type DeleteLanguageInput = {
  languageId: number;
};

type UpdateLanguageInput = LanguageDraftValues;

const deleteLanguageSchema = z.object({
  languageId: z.number().int().positive()
});

function issuePathToField(path: ReadonlyArray<PropertyKey>): LanguageDraftField | null {
  const first = path[0];
  return first === "languageId" || first === "spokenProficiencyId" || first === "writtenProficiencyId"
    ? first
    : null;
}

function mapZodIssuesToFieldErrors(issues: z.ZodIssue[]): LanguageDraftFieldErrors {
  const fieldErrors: LanguageDraftFieldErrors = {};

  for (const issue of issues) {
    const field = issuePathToField(issue.path);
    if (!field || fieldErrors[field]) {
      continue;
    }

    fieldErrors[field] = `${getFriendlyFieldLabel(field)} must be selected.`;
  }

  return fieldErrors;
}

function getFriendlyFieldLabel(fieldName: LanguageDraftField): string {
  if (fieldName === "languageId") {
    return "Language";
  }

  if (fieldName === "spokenProficiencyId") {
    return "Spoken proficiency";
  }

  return "Written proficiency";
}

async function ensureSessionUserId(): Promise<number | null> {
  const sessionMember = await getSessionMemberContext();
  return sessionMember?.userId ?? null;
}

export async function addUserLanguageForSession(
  payload: LanguageDraftValues
): Promise<LanguageMutationResult> {
  const sessionUserId = await ensureSessionUserId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in to update languages."
    };
  }

  const parsed = addLanguageDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please select language and proficiency values.",
      fieldErrors: mapZodIssuesToFieldErrors(parsed.error.issues)
    };
  }

  const existingRows = await query<ExistsRow>(
    `
      SELECT 1 AS hasLanguage
      FROM user_language
      WHERE userId = ? AND languageId = ?
      LIMIT 1
    `,
    [sessionUserId, parsed.data.languageId]
  );

  if (existingRows.length > 0) {
    return {
      ok: false,
      message: "That language has already been added."
    };
  }

  try {
    await execute(
      `
        INSERT INTO user_language (
          userId,
          languageId,
          spokenProficiencyId,
          writtenProficiencyId,
          native
        ) VALUES (?, ?, ?, ?, ?)
      `,
      [
        sessionUserId,
        parsed.data.languageId,
        parsed.data.spokenProficiencyId,
        parsed.data.writtenProficiencyId,
        parsed.data.native === "yes" ? 1 : 0
      ]
    );
  } catch (error) {
    console.error("[languages] failed to add language", error);
    return {
      ok: false,
      message: "Unable to add language right now. Please try again."
    };
  }

  const languages = await getUserLanguagesForMember(sessionUserId);
  refreshTutorProfileSurfaces(sessionUserId, { sections: ["languages"] });

  return {
    ok: true,
    languages
  };
}

export async function deleteUserLanguageForSession(
  payload: DeleteLanguageInput
): Promise<LanguageMutationResult> {
  const sessionUserId = await ensureSessionUserId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in to update languages."
    };
  }

  const parsed = deleteLanguageSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid language selection."
    };
  }

  try {
    await execute(
      "DELETE FROM user_language WHERE userId = ? AND languageId = ?",
      [sessionUserId, parsed.data.languageId]
    );
  } catch (error) {
    console.error("[languages] failed to delete language", error);
    return {
      ok: false,
      message: "Unable to delete language right now. Please try again."
    };
  }

  const languages = await getUserLanguagesForMember(sessionUserId);
  refreshTutorProfileSurfaces(sessionUserId, { sections: ["languages"] });

  return {
    ok: true,
    languages
  };
}

export async function updateUserLanguageForSession(
  payload: UpdateLanguageInput
): Promise<LanguageMutationResult> {
  const sessionUserId = await ensureSessionUserId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in to update languages."
    };
  }

  const parsed = addLanguageDraftSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please select language and proficiency values.",
      fieldErrors: mapZodIssuesToFieldErrors(parsed.error.issues)
    };
  }

  const existingRows = await query<ExistsRow>(
    `
      SELECT 1 AS hasLanguage
      FROM user_language
      WHERE userId = ? AND languageId = ?
      LIMIT 1
    `,
    [sessionUserId, parsed.data.languageId]
  );

  if (existingRows.length === 0) {
    return {
      ok: false,
      message: "That language is no longer on your profile."
    };
  }

  try {
    await execute(
      `
        UPDATE user_language
        SET
          spokenProficiencyId = ?,
          writtenProficiencyId = ?,
          native = ?
        WHERE userId = ? AND languageId = ?
      `,
      [
        parsed.data.spokenProficiencyId,
        parsed.data.writtenProficiencyId,
        parsed.data.native === "yes" ? 1 : 0,
        sessionUserId,
        parsed.data.languageId
      ]
    );
  } catch (error) {
    console.error("[languages] failed to update language", error);
    return {
      ok: false,
      message: "Unable to update language right now. Please try again."
    };
  }

  const languages = await getUserLanguagesForMember(sessionUserId);
  refreshTutorProfileSurfaces(sessionUserId, { sections: ["languages"] });

  return {
    ok: true,
    languages
  };
}
