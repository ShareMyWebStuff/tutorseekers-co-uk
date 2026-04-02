"use server";

import { revalidatePath } from "next/cache";
import { query } from "@acme/db";
import { z } from "zod";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  aboutFormSchema,
  type AboutFormErrors,
  type AboutFormField,
  type AboutFormValues
} from "@/lib/member/about-schema";
import { memberProfileRoute, memberProfileSectionRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type SaveAboutResult =
  | {
      ok: true;
      values: AboutFormValues;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: AboutFormErrors;
    };

type ProcedureNotFoundError = Error & {
  code?: string;
};

const SAVE_PROCEDURE_CANDIDATES = [
  "sp_user_about_save",
  "spUserAboutSave"
] as const;

function issuePathToFieldName(path: ReadonlyArray<PropertyKey>): AboutFormField | null {
  const first = path[0];
  return first === "aboutYou" || first === "experience" || first === "methods" ? first : null;
}

function mapZodIssuesToFieldErrors(issues: z.ZodIssue[]): AboutFormErrors {
  const fieldErrors: AboutFormErrors = {};

  for (const issue of issues) {
    const fieldName = issuePathToFieldName(issue.path);
    if (!fieldName || fieldErrors[fieldName]) {
      continue;
    }

    fieldErrors[fieldName] = issue.message;
  }

  return fieldErrors;
}

function isProcedureNotFoundError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const mysqlError = error as ProcedureNotFoundError;
  if (mysqlError.code === "ER_SP_DOES_NOT_EXIST") {
    return true;
  }

  return error.message.toLowerCase().includes("does not exist");
}

async function callSaveProcedure(
  procedureName: string,
  userId: number,
  values: AboutFormValues
): Promise<void> {
  await query(`CALL \`${procedureName}\`(?, ?, ?, ?)`, [
    userId,
    values.aboutYou,
    values.experience,
    values.methods
  ]);
}

async function saveAboutWithoutVerification(userId: number, values: AboutFormValues): Promise<void> {
  await query(
    `
      INSERT INTO user_about (userId, aboutYou, experience, methods, verifiedBy)
      VALUES (?, ?, ?, ?, NULL)
      ON DUPLICATE KEY UPDATE
        aboutYou = VALUES(aboutYou),
        experience = VALUES(experience),
        methods = VALUES(methods),
        verifiedBy = NULL
    `,
    [userId, values.aboutYou, values.experience, values.methods]
  );

  await query("DELETE FROM user_about_new WHERE userId = ?", [userId]);
  await query("DELETE FROM user_about_error WHERE userId = ?", [userId]);
  await query(
    `
      UPDATE user_verifications
      SET about = false,
          outstanding = CASE
            WHEN profilePhoto OR profileVideo OR photo_vs_photo_id OR photo OR photoId OR addressId OR dbs OR reference OR groupName OR addSubject OR profileTitle OR qualCert
            THEN true
            ELSE false
          END
      WHERE userId = ?
    `,
    [userId]
  );
}

export async function saveAboutValues(
  rawInput: AboutFormValues
): Promise<SaveAboutResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to save your profile."
    };
  }

  const parsed = aboutFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: mapZodIssuesToFieldErrors(parsed.error.issues)
    };
  }

  const values = parsed.data;
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);

  if (roleFlags.isParentOrStudent) {
    try {
      await saveAboutWithoutVerification(sessionMember.userId, values);

      revalidatePath(memberProfileRoute(sessionMember.userId));
      revalidatePath(memberProfileSectionRoute(sessionMember.userId, "about"));

      return {
        ok: true,
        values
      };
    } catch (error) {
      console.error("[about] failed to save values", error);
      return {
        ok: false,
        message: "Unable to save your changes right now. Please try again."
      };
    }
  }

  let lastError: unknown = null;
  for (const procedureName of SAVE_PROCEDURE_CANDIDATES) {
    try {
      await callSaveProcedure(procedureName, sessionMember.userId, values);

      revalidatePath(memberProfileRoute(sessionMember.userId));
      revalidatePath(memberProfileSectionRoute(sessionMember.userId, "about"));

      return {
        ok: true,
        values
      };
    } catch (error) {
      lastError = error;
      if (isProcedureNotFoundError(error)) {
        continue;
      }

      console.error("[about] failed to save values", error);
      return {
        ok: false,
        message: "Unable to save your changes right now. Please try again."
      };
    }
  }

  console.error("[about] save procedure not found", lastError);
  return {
    ok: false,
    message: "Unable to save your changes right now. Please try again."
  };
}
