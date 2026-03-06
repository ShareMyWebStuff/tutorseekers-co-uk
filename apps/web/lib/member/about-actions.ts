"use server";

import { query } from "@acme/db";
import { z } from "zod";

import {
  aboutFormSchema,
  type AboutFormErrors,
  type AboutFormField,
  type AboutFormValues
} from "@/lib/member/about-schema";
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

  let lastError: unknown = null;
  for (const procedureName of SAVE_PROCEDURE_CANDIDATES) {
    try {
      await callSaveProcedure(procedureName, sessionMember.userId, values);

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
