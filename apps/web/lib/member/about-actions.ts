"use server";

import { revalidatePath } from "next/cache";
import { query, type DbRow } from "@acme/db";
import { z } from "zod";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  aboutFormSchema,
  type AboutFormErrors,
  type AboutFormRejection,
  type AboutFormField,
  type AboutFormValues
} from "@/lib/member/about-schema";
import {
  moderateTutorProfileContent,
  rewriteTutorProfileContent,
  type TutorProfileModerationDecision
} from "@/lib/moderation/tutor-profile-moderation";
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

type DiscardAboutChangesResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      message: string;
    };

type SuggestAboutRewriteResult =
  | {
      ok: true;
      rewrittenText: string;
    }
  | {
      ok: false;
      message: string;
    };

type ProcedureNotFoundError = Error & {
  code?: string;
};

type ApprovedAboutRow = DbRow & {
  aboutYou?: unknown;
  experience?: unknown;
  methods?: unknown;
};

const SAVE_PROCEDURE_CANDIDATES = [
  "sp_user_about_save",
  "spUserAboutSave"
] as const;

const aboutRewriteSchema = z.object({
  field: z.enum(["aboutYou", "experience", "methods"]),
  text: z.string().trim().min(1, "Enter some text before requesting a rewrite.").max(5000),
  feedback: z
    .object({
      message: z.string().trim().max(500),
      highlights: z
        .array(
          z.object({
            quote: z.string().trim().max(500),
            reason: z.string().trim().max(500),
            suggestion: z.string().trim().max(500).optional()
          })
        )
        .max(4)
    })
    .optional()
});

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

function moderationDecisionToRejection(
  result: TutorProfileModerationDecision
): AboutFormRejection {
  return {
    message: result.message,
    highlights: result.highlights.map((highlight) => ({
      quote: highlight.quote,
      reason: highlight.reason,
      suggestion: highlight.suggestion
    }))
  };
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

function valuesMatch(left: AboutFormValues, right: AboutFormValues): boolean {
  return (
    left.aboutYou === right.aboutYou &&
    left.experience === right.experience &&
    left.methods === right.methods
  );
}

function aboutFieldToModerationSection(
  field: AboutFormField
): "about" | "teachingExperience" | "teachingMethods" {
  if (field === "experience") {
    return "teachingExperience";
  }

  if (field === "methods") {
    return "teachingMethods";
  }

  return "about";
}

async function getApprovedAboutValues(userId: number): Promise<AboutFormValues> {
  const rows = await query<ApprovedAboutRow>(
    `
      SELECT aboutYou, experience, methods
      FROM user_about
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  const row = rows[0] ?? null;

  return {
    aboutYou: typeof row?.aboutYou === "string" ? row.aboutYou.trim() : "",
    experience: typeof row?.experience === "string" ? row.experience.trim() : "",
    methods: typeof row?.methods === "string" ? row.methods.trim() : ""
  };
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

async function saveAboutForAdminReview(userId: number, values: AboutFormValues): Promise<void> {
  let lastError: unknown = null;

  for (const procedureName of SAVE_PROCEDURE_CANDIDATES) {
    try {
      await callSaveProcedure(procedureName, userId, values);
      return;
    } catch (error) {
      lastError = error;
      if (isProcedureNotFoundError(error)) {
        continue;
      }

      throw error;
    }
  }

  console.error("[about] save procedure not found for admin review", lastError);
  throw new Error("Unable to save your changes for admin review right now.");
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

  await clearPendingAboutChanges(userId);
}

async function clearPendingAboutChanges(userId: number): Promise<void> {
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

export async function discardAboutChanges(): Promise<DiscardAboutChangesResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to discard your changes."
    };
  }

  try {
    await clearPendingAboutChanges(sessionMember.userId);

    revalidatePath(memberProfileRoute(sessionMember.userId));
    revalidatePath(memberProfileSectionRoute(sessionMember.userId, "about"));

    return {
      ok: true
    };
  } catch (error) {
    console.error("[about] failed to discard changes", error);
    return {
      ok: false,
      message: "Unable to discard your changes right now. Please try again."
    };
  }
}

export async function suggestAboutRewrite(rawInput: unknown): Promise<SuggestAboutRewriteResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to request a rewrite."
    };
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (roleFlags.isParentOrStudent) {
    return {
      ok: false,
      message: "Rewrite suggestions are only available for tutor profiles."
    };
  }

  const parsed = aboutRewriteSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter some text before requesting a rewrite."
    };
  }

  const result = await rewriteTutorProfileContent({
    section: aboutFieldToModerationSection(parsed.data.field),
    text: parsed.data.text,
    feedback: parsed.data.feedback
  });

  if (result.status !== "completed") {
    return {
      ok: false,
      message:
        "Unable to suggest a rewrite right now. You can edit the section yourself or send it to admin review."
    };
  }

  return {
    ok: true,
    rewrittenText: result.rewrittenText
  };
}

export async function submitAboutForAdminReview(
  rawInput: AboutFormValues
): Promise<SaveAboutResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to send your profile for review."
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

  try {
    if (roleFlags.isParentOrStudent) {
      await saveAboutWithoutVerification(sessionMember.userId, values);
    } else {
      await saveAboutForAdminReview(sessionMember.userId, values);
    }

    revalidatePath(memberProfileRoute(sessionMember.userId));
    revalidatePath(memberProfileSectionRoute(sessionMember.userId, "about"));

    return {
      ok: true,
      values
    };
  } catch (error) {
    console.error("[about] failed to submit for admin review", error);
    return {
      ok: false,
      message: "Unable to send your changes for admin review right now. Please try again."
    };
  }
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

  const approvedValues = await getApprovedAboutValues(sessionMember.userId);
  if (valuesMatch(values, approvedValues)) {
    try {
      await saveAboutWithoutVerification(sessionMember.userId, values);

      revalidatePath(memberProfileRoute(sessionMember.userId));
      revalidatePath(memberProfileSectionRoute(sessionMember.userId, "about"));

      return {
        ok: true,
        values
      };
    } catch (error) {
      console.error("[about] failed to clear unchanged pending values", error);
      return {
        ok: false,
        message: "Unable to save your changes right now. Please try again."
      };
    }
  }

  const moderationInputs = [
    values.aboutYou !== approvedValues.aboutYou && values.aboutYou.length > 0
      ? { section: "about" as const, text: values.aboutYou }
      : null,
    values.experience !== approvedValues.experience && values.experience.length > 0
      ? { section: "teachingExperience" as const, text: values.experience }
      : null,
    values.methods !== approvedValues.methods && values.methods.length > 0
      ? { section: "teachingMethods" as const, text: values.methods }
      : null
  ].filter((item): item is { section: "about" | "teachingExperience" | "teachingMethods"; text: string } => item !== null);

  const moderationResult =
    moderationInputs.length > 0
      ? await moderateTutorProfileContent(moderationInputs)
      : {
          status: "completed" as const,
          results: []
        };

  if (moderationResult.status === "completed") {
    const fieldErrors: AboutFormErrors = {};

    for (const result of moderationResult.results) {
      if (result.decision !== "rejected") {
        continue;
      }

      if (result.section === "about") {
        fieldErrors.aboutYou = moderationDecisionToRejection(result);
        continue;
      }

      if (result.section === "teachingExperience") {
        fieldErrors.experience = moderationDecisionToRejection(result);
        continue;
      }

      if (result.section === "teachingMethods") {
        fieldErrors.methods = moderationDecisionToRejection(result);
      }
    }

    if (fieldErrors.aboutYou || fieldErrors.experience || fieldErrors.methods) {
      return {
        ok: false,
        message:
          "We could not publish your changes because one or more sections need rewriting. Please update the highlighted fields.",
        fieldErrors
      };
    }
  }

  let lastError: unknown = null;
  for (const procedureName of SAVE_PROCEDURE_CANDIDATES) {
    try {
      await callSaveProcedure(procedureName, sessionMember.userId, values);
      if (moderationResult.status === "completed") {
        await saveAboutWithoutVerification(sessionMember.userId, values);
      }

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
