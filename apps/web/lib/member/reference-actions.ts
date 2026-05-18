"use server";

import { revalidatePath } from "next/cache";

import { execute, query, type DbRow } from "@acme/db";
import { z } from "zod";

import { getAuthEnv } from "@/lib/auth-env";
import { sendReferenceRequestEmail } from "@/lib/email/reference-email";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import type {
  PublicReferenceResponseResult,
  ReferenceProgress,
  ReferenceRequestFieldErrors,
  ReferenceRequestMutationResult,
  ReferenceResponseFieldErrors
} from "@/lib/member/reference-models";
import {
  getPublicReferenceRequestContext,
  getReferenceProgress,
  getReferenceRequestForUser,
  syncReferenceVerificationState
} from "@/lib/member/reference-data";
import { createReferenceToken, verifyReferenceToken } from "@/lib/member/reference-token";
import {
  MAX_REFERENCE_REQUESTS,
  referenceRequestSchema,
  referenceResponseSchema,
  referenceResponseTitleOptions
} from "@/lib/member/reference-schema";
import {
  memberActivityCenterRoute,
  memberVerificationReferencesRoute,
  memberVerificationRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ExistingReferenceRow = DbRow & {
  referenceId: number | string | null;
};

const REFERENCE_RESEND_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const referenceIdSchema = z.object({
  referenceId: z.preprocess(
    (value) => {
      if (typeof value === "number") {
        return value;
      }
      if (typeof value === "string" && /^\d+$/.test(value.trim())) {
        return Number.parseInt(value.trim(), 10);
      }
      return value;
    },
    z.number().int().positive("Reference request is invalid.")
  )
});

const saveReferenceRequestSchema = referenceRequestSchema.extend({
  referenceId: z.preprocess(
    (value) => {
      if (value === null || value === undefined || value === "") {
        return undefined;
      }
      if (typeof value === "number") {
        return value;
      }
      if (typeof value === "string" && /^\d+$/.test(value.trim())) {
        return Number.parseInt(value.trim(), 10);
      }
      return value;
    },
    z.number().int().positive().optional()
  )
});

function issuePathToRequestField(path: ReadonlyArray<PropertyKey>): keyof z.infer<typeof referenceRequestSchema> | null {
  const first = path[0];
  return first === "title" ||
    first === "firstName" ||
    first === "lastName" ||
    first === "email" ||
    first === "relationship"
    ? first
    : null;
}

function issuePathToResponseField(
  path: ReadonlyArray<PropertyKey>
): keyof z.infer<typeof referenceResponseSchema> | null {
  const first = path[0];
  return typeof first === "string" ? (first as keyof z.infer<typeof referenceResponseSchema>) : null;
}

function mapRequestIssues(issues: z.ZodIssue[]): ReferenceRequestFieldErrors {
  const fieldErrors: ReferenceRequestFieldErrors = {};

  for (const issue of issues) {
    const field = issuePathToRequestField(issue.path);
    if (!field || fieldErrors[field]) {
      continue;
    }

    fieldErrors[field] = issue.message;
  }

  return fieldErrors;
}

function mapResponseIssues(issues: z.ZodIssue[]): ReferenceResponseFieldErrors {
  const fieldErrors: ReferenceResponseFieldErrors = {};

  for (const issue of issues) {
    const field = issuePathToResponseField(issue.path);
    if (!field || fieldErrors[field]) {
      continue;
    }

    fieldErrors[field] = issue.message;
  }

  return fieldErrors;
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function toReferenceTitleCode(title: string): number {
  const index = referenceResponseTitleOptions.findIndex((option) => option === title);
  return index >= 0 ? index + 1 : 1;
}

function buildReferenceResponseUrl(referenceId: number, token: string): string {
  const baseURL = getAuthEnv().baseURL.replace(/\/+$/, "");
  const searchParams = new URLSearchParams({
    referenceId: String(referenceId),
    token
  });

  return `${baseURL}/references/respond?${searchParams.toString()}`;
}

async function requireTutorSessionMemberId(): Promise<number | null> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return null;
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    return null;
  }

  return sessionMember.userId;
}

async function revalidateReferencePaths(userId: number): Promise<ReferenceProgress> {
  const progress = await getReferenceProgress(userId);

  revalidatePath(memberVerificationRoute(userId));
  revalidatePath(memberVerificationReferencesRoute(userId));
  revalidatePath(memberActivityCenterRoute(userId));

  return progress;
}

async function hasDuplicateReferenceEmail(
  userId: number,
  email: string,
  referenceId?: number
): Promise<boolean> {
  const rows = await query<ExistingReferenceRow>(
    `
      SELECT referenceId
      FROM user_reference_requested
      WHERE userId = ?
        AND LOWER(email) = ?
        AND (? IS NULL OR referenceId <> ?)
      LIMIT 1
    `,
    [userId, normalizeEmail(email), referenceId ?? null, referenceId ?? null]
  );

  return rows.length > 0;
}

export async function saveReferenceRequestForSession(
  payload: unknown
): Promise<ReferenceRequestMutationResult> {
  const sessionUserId = await requireTutorSessionMemberId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in as a tutor to manage references."
    };
  }

  const parsed = saveReferenceRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please complete the referee details before saving.",
      fieldErrors: mapRequestIssues(parsed.error.issues)
    };
  }

  const existingRequest = parsed.data.referenceId
    ? await getReferenceRequestForUser(sessionUserId, parsed.data.referenceId)
    : null;

  if (parsed.data.referenceId && !existingRequest) {
    return {
      ok: false,
      message: "That reference request could not be found."
    };
  }

  if (existingRequest?.hasResponse) {
    return {
      ok: false,
      message: "Completed references can no longer be edited."
    };
  }

  const progressBeforeSave = await getReferenceProgress(sessionUserId);
  if (!parsed.data.referenceId && progressBeforeSave.requests.length >= MAX_REFERENCE_REQUESTS) {
    return {
      ok: false,
      message: `You can keep up to ${MAX_REFERENCE_REQUESTS} referee requests at a time.`
    };
  }

  if (
    await hasDuplicateReferenceEmail(sessionUserId, parsed.data.email, parsed.data.referenceId)
  ) {
    return {
      ok: false,
      message: "That email address has already been added as a referee.",
      fieldErrors: {
        email: "That email address has already been added."
      }
    };
  }

  try {
    let detailsChanged = false;
    let wasPreviouslySent = false;
    if (parsed.data.referenceId) {
      const normalizedEmail = normalizeEmail(parsed.data.email);
      detailsChanged =
        existingRequest?.title !== parsed.data.title ||
        existingRequest?.firstName !== parsed.data.firstName ||
        existingRequest?.lastName !== parsed.data.lastName ||
        existingRequest?.email !== normalizedEmail ||
        existingRequest?.relationship !== parsed.data.relationship;
      wasPreviouslySent = (existingRequest?.sentCount ?? 0) > 0;
      await execute(
        `
          UPDATE user_reference_requested
          SET
            title = ?,
            firstname = ?,
            lastname = ?,
            email = ?,
            relationship = ?,
            lastSent = CASE WHEN ? = 1 THEN NULL ELSE lastSent END,
            verifiedBy = NULL
          WHERE userId = ?
            AND referenceId = ?
        `,
        [
          parsed.data.title,
          parsed.data.firstName,
          parsed.data.lastName,
          normalizedEmail,
          parsed.data.relationship,
          detailsChanged ? 1 : 0,
          sessionUserId,
          parsed.data.referenceId
        ]
      );

      await execute(
        "DELETE FROM user_reference_reject WHERE userId = ? AND referenceId = ?",
        [sessionUserId, parsed.data.referenceId]
      );
    } else {
      await execute(
        `
          INSERT INTO user_reference_requested (
            userId,
            title,
            firstname,
            lastname,
            email,
            relationship,
            status,
            lastSent,
            sentCount,
            verifiedBy
          ) VALUES (?, ?, ?, ?, ?, ?, 'N', NULL, 0, NULL)
        `,
        [
          sessionUserId,
          parsed.data.title,
          parsed.data.firstName,
          parsed.data.lastName,
          normalizeEmail(parsed.data.email),
          parsed.data.relationship
        ]
      );
    }

    await syncReferenceVerificationState(sessionUserId);

    return {
      ok: true,
      progress: await revalidateReferencePaths(sessionUserId),
      message: parsed.data.referenceId
        ? detailsChanged && wasPreviouslySent
          ? "Referee details updated. You can resend the request now."
          : "Referee details updated."
        : "Referee details saved."
    };
  } catch (error) {
    console.error("[references] failed to save reference request", error);
    return {
      ok: false,
      message: "Unable to save the referee details right now. Please try again."
    };
  }
}

export async function deleteReferenceRequestForSession(
  payload: unknown
): Promise<ReferenceRequestMutationResult> {
  const sessionUserId = await requireTutorSessionMemberId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in as a tutor to manage references."
    };
  }

  const parsed = referenceIdSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Reference request is invalid."
    };
  }

  const existingRequest = await getReferenceRequestForUser(sessionUserId, parsed.data.referenceId);
  if (!existingRequest) {
    return {
      ok: false,
      message: "That reference request could not be found."
    };
  }

  if (existingRequest.hasResponse) {
    return {
      ok: false,
      message: "Completed references can no longer be deleted."
    };
  }

  try {
    await execute(
      "DELETE FROM user_reference_reject WHERE userId = ? AND referenceId = ?",
      [sessionUserId, parsed.data.referenceId]
    );
    await execute(
      "DELETE FROM user_reference_requested WHERE userId = ? AND referenceId = ?",
      [sessionUserId, parsed.data.referenceId]
    );

    await syncReferenceVerificationState(sessionUserId);

    return {
      ok: true,
      progress: await revalidateReferencePaths(sessionUserId),
      message: "Reference request deleted."
    };
  } catch (error) {
    console.error("[references] failed to delete reference request", error);
    return {
      ok: false,
      message: "Unable to delete that reference request right now."
    };
  }
}

export async function sendReferenceRequestForSession(
  payload: unknown
): Promise<ReferenceRequestMutationResult> {
  const sessionUserId = await requireTutorSessionMemberId();
  if (!sessionUserId) {
    return {
      ok: false,
      message: "You must be signed in as a tutor to send references."
    };
  }

  const parsed = referenceIdSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Reference request is invalid."
    };
  }

  const existingRequest = await getReferenceRequestForUser(sessionUserId, parsed.data.referenceId);
  if (!existingRequest) {
    return {
      ok: false,
      message: "That reference request could not be found."
    };
  }

  if (existingRequest.hasResponse) {
    return {
      ok: true,
      progress: await getReferenceProgress(sessionUserId),
      message: "This reference has already been completed."
    };
  }

  if (existingRequest.sentCount > 0 && existingRequest.lastSentAt) {
    const lastSentTime = new Date(existingRequest.lastSentAt).getTime();
    if (!Number.isNaN(lastSentTime) && Date.now() - lastSentTime < REFERENCE_RESEND_COOLDOWN_MS) {
      return {
        ok: false,
        message: "You can resend this reference request once per day."
      };
    }
  }

  const publicContext = await getPublicReferenceRequestContext(parsed.data.referenceId);
  if (!publicContext || publicContext.userId !== sessionUserId) {
    return {
      ok: false,
      message: "Unable to prepare that reference request."
    };
  }

  const token = createReferenceToken({
    referenceId: publicContext.referenceId,
    userId: publicContext.userId,
    email: publicContext.email
  });
  const responseUrl = buildReferenceResponseUrl(publicContext.referenceId, token);

  try {
    await sendReferenceRequestEmail({
      to: publicContext.email,
      refereeName: publicContext.fullName,
      tutorName: publicContext.tutorDisplayName,
      responseUrl
    });

    await execute(
      `
        UPDATE user_reference_requested
        SET
          status = 'S',
          lastSent = CURRENT_TIMESTAMP,
          sentCount = sentCount + 1,
          verifiedBy = NULL
        WHERE userId = ?
          AND referenceId = ?
      `,
      [sessionUserId, parsed.data.referenceId]
    );

    await execute(
      "DELETE FROM user_reference_reject WHERE userId = ? AND referenceId = ?",
      [sessionUserId, parsed.data.referenceId]
    );

    await syncReferenceVerificationState(sessionUserId);

    return {
      ok: true,
      progress: await revalidateReferencePaths(sessionUserId),
      message: "Reference request sent."
    };
  } catch (error) {
    console.error("[references] failed to send reference request", error);
    return {
      ok: false,
      message: "Unable to send the reference email right now. Please try again."
    };
  }
}

export async function submitPublicReferenceResponse(
  payload: unknown
): Promise<PublicReferenceResponseResult> {
  const parsed = referenceResponseSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please complete the form before submitting your reference.",
      fieldErrors: mapResponseIssues(parsed.error.issues)
    };
  }

  const publicContext = await getPublicReferenceRequestContext(parsed.data.referenceId);
  if (!publicContext) {
    return {
      ok: false,
      message: "This reference request could not be found."
    };
  }

  const tokenResult = verifyReferenceToken(parsed.data.token, {
    referenceId: publicContext.referenceId,
    userId: publicContext.userId,
    email: publicContext.email
  });
  if (!tokenResult.ok) {
    return {
      ok: false,
      message: tokenResult.message
    };
  }

  if (publicContext.hasResponse) {
    return {
      ok: true,
      message: "This reference has already been submitted. Thank you."
    };
  }

  try {
    await execute(
      `
        INSERT INTO user_reference_response (
          referenceId,
          userId,
          title,
          firstName,
          lastName,
          address1,
          address2,
          town,
          county,
          postcode,
          phone,
          relationship,
          howLong,
          trustworthy,
          reliable,
          timekeeping,
          taughtBefore,
          lessons,
          favourable,
          safeguarding,
          comment
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        publicContext.referenceId,
        publicContext.userId,
        toReferenceTitleCode(parsed.data.title),
        parsed.data.firstName,
        parsed.data.lastName,
        parsed.data.address1,
        parsed.data.address2,
        parsed.data.town,
        parsed.data.county,
        parsed.data.postcode,
        parsed.data.phone,
        parsed.data.relationship,
        parsed.data.howLong,
        parsed.data.trustworthy,
        parsed.data.reliable,
        parsed.data.timekeeping,
        parsed.data.taughtBefore,
        parsed.data.lessons,
        parsed.data.favourable,
        parsed.data.safeguarding,
        parsed.data.comment
      ]
    );

    await execute(
      "DELETE FROM user_reference_reject WHERE userId = ? AND referenceId = ?",
      [publicContext.userId, publicContext.referenceId]
    );
    await execute(
      `
        UPDATE user_reference_requested
        SET
          status = 'C',
          verifiedBy = NULL
        WHERE userId = ?
          AND referenceId = ?
      `,
      [publicContext.userId, publicContext.referenceId]
    );

    await syncReferenceVerificationState(publicContext.userId);
    await revalidateReferencePaths(publicContext.userId);

    return {
      ok: true,
      message: "Thank you. Your reference has been submitted successfully."
    };
  } catch (error) {
    const duplicateKey =
      error instanceof Error &&
      (error.message.includes("Duplicate") || error.message.includes("duplicate"));

    if (duplicateKey) {
      return {
        ok: true,
        message: "This reference has already been submitted. Thank you."
      };
    }

    console.error("[references] failed to submit public response", error);
    return {
      ok: false,
      message: "Unable to submit your reference right now. Please try again shortly."
    };
  }
}
