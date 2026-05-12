"use server";

import { getPool, query, type DbRow } from "@acme/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getProfileOverviewData, type ProfileOverviewData } from "@/lib/member/profile-overview-data";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  profileOverviewFormSchema,
  profileOverviewParentStudentFormSchema,
  personalInfoFormSchema,
  toPersonalInfoFormValues,
  type PersonalInfoFormErrors,
  type PersonalInfoFormValues,
  type ProfileOverviewFormErrors,
  type ProfileOverviewFormField,
  type ProfileOverviewParentStudentFormValues,
  type ProfileOverviewFormValues
} from "@/lib/member/profile-overview-schema";
import {
  moderateTutorProfileContent,
  rewriteTutorProfileContent,
  type TutorProfileModerationDecision,
  type TutorProfileModerationHighlight
} from "@/lib/moderation/tutor-profile-moderation";
import {
  memberPersonalInfoRoute,
  memberProfileRoute,
  memberProfileSectionRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type SaveProfileOverviewResult =
  | {
      ok: true;
      values: ProfileOverviewFormValues;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: ProfileOverviewFormErrors;
      profileTitleFeedback?: ProfileTitleFeedback;
    };

export type ProfileTitleFeedback = {
  message: string;
  highlights: TutorProfileModerationHighlight[];
};

type SuggestProfileTitleRewriteResult =
  | {
      ok: true;
      rewrittenText: string;
    }
  | {
      ok: false;
      message: string;
    };

type SubmitProfileTitleForAdminReviewResult =
  | {
      ok: true;
      message: string;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: ProfileOverviewFormErrors;
    };

type SavePersonalInfoResult =
  | {
      ok: true;
      values: PersonalInfoFormValues;
    }
  | {
      ok: false;
      message: string;
      fieldErrors?: PersonalInfoFormErrors;
    };

type GetProfileOverviewResult =
  | {
      ok: true;
      data: ProfileOverviewData;
    }
  | {
      ok: false;
      message: string;
    };

type DiscardProfileOverviewChangesResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      message: string;
    };

type CountryLookupRow = DbRow & {
  country?: unknown;
};

type CurrentProfileTitleRow = DbRow & {
  profileTitle?: unknown;
};

type ProcedureStatusRow = {
  success?: unknown;
  countryFound?: unknown;
  msg?: unknown;
};

const profileTitleRewriteSchema = z.object({
  text: z.string().trim().min(1, "Enter a profile title before requesting a rewrite.").max(200),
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

const profileTitleAdminReviewSchema = z.object({
  profileTitle: z.string().trim().min(1, "Enter a profile title before sending it to admin review.").max(200)
});

function issuePathToFieldName(path: ReadonlyArray<PropertyKey>): ProfileOverviewFormField | null {
  const first = path[0];

  return first === "profileTitle" ||
    first === "preferredName" ||
    first === "title" ||
    first === "firstName" ||
    first === "lastName" ||
    first === "phone" ||
    first === "mobile" ||
    first === "address1" ||
    first === "address2" ||
    first === "town" ||
    first === "county" ||
    first === "postcode" ||
    first === "countryId" ||
    first === "tutorsHome" ||
    first === "tutorTravels" ||
    first === "tutorOnline" ||
    first === "teacher" ||
    first === "student" ||
    first === "degree"
    ? first
    : null;
}

function mapZodIssuesToFieldErrors(issues: z.ZodIssue[]): ProfileOverviewFormErrors {
  const fieldErrors: ProfileOverviewFormErrors = {};

  for (const issue of issues) {
    const fieldName = issuePathToFieldName(issue.path);
    if (!fieldName || fieldErrors[fieldName]) {
      continue;
    }

    fieldErrors[fieldName] = issue.message;
  }

  return fieldErrors;
}

function mapZodIssuesToPersonalInfoFieldErrors(issues: z.ZodIssue[]): PersonalInfoFormErrors {
  const fieldErrors: PersonalInfoFormErrors = {};

  for (const issue of issues) {
    const fieldName = issue.path[0];
    if (
      typeof fieldName !== "string" ||
      fieldErrors[fieldName as keyof PersonalInfoFormErrors]
    ) {
      continue;
    }

    if (
      fieldName === "preferredName" ||
      fieldName === "title" ||
      fieldName === "firstName" ||
      fieldName === "lastName" ||
      fieldName === "phone" ||
      fieldName === "mobile" ||
      fieldName === "address1" ||
      fieldName === "address2" ||
      fieldName === "town" ||
      fieldName === "county" ||
      fieldName === "postcode" ||
      fieldName === "countryId"
    ) {
      fieldErrors[fieldName] = issue.message;
    }
  }

  return fieldErrors;
}

function moderationDecisionToProfileTitleFeedback(
  result: TutorProfileModerationDecision
): ProfileTitleFeedback {
  return {
    message: result.message,
    highlights: result.highlights.map((highlight) => ({
      quote: highlight.quote,
      reason: highlight.reason,
      suggestion: highlight.suggestion
    }))
  };
}

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function toUnsignedSmallInt(value: string): number {
  if (!/^\d+$/.test(value.trim())) {
    return 0;
  }

  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}

function toNullableText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toProfileTitleProcedureText(value: string): string {
  return value.trim();
}

function toRequiredText(value: string): string {
  return value.trim();
}

function toNullableDbText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (value === 0) {
      return false;
    }

    if (value === 1) {
      return true;
    }
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "0" || normalized === "false") {
      return false;
    }

    if (normalized === "1" || normalized === "true") {
      return true;
    }
  }

  return null;
}

function extractProcedureStatusRow(rawResult: unknown): ProcedureStatusRow | null {
  const visit = (node: unknown): ProcedureStatusRow | null => {
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = visit(item);
        if (found) {
          return found;
        }
      }
      return null;
    }

    if (!isObjectRecord(node)) {
      return null;
    }

    if ("success" in node || "countryFound" in node || "msg" in node) {
      return node as ProcedureStatusRow;
    }

    return null;
  };

  return visit(rawResult);
}

async function resolveCountryName(countryId: number): Promise<string | null> {
  const rows = await query<CountryLookupRow>(
    "SELECT country FROM geo_countries WHERE countryId = ? LIMIT 1",
    [countryId]
  );

  const country = rows[0]?.country;
  if (typeof country !== "string") {
    return null;
  }

  const trimmed = country.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function syncPendingProfileTitleState(
  userId: number,
  submittedProfileTitle: string
): Promise<void> {
  const rows = await query<CurrentProfileTitleRow>(
    `
      SELECT profileTitle
      FROM user_details
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  const approvedProfileTitle = toNullableDbText(rows[0]?.profileTitle);
  const pendingProfileTitle = toNullableText(submittedProfileTitle);

  if ((approvedProfileTitle ?? "") !== (pendingProfileTitle ?? "")) {
    await query(
      `
        INSERT INTO user_profile_title_new (userId, profileTitleNew)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE
          profileTitleNew = VALUES(profileTitleNew)
      `,
      [userId, pendingProfileTitle]
    );
    await query("DELETE FROM user_profile_title_error WHERE userId = ?", [userId]);
    await query("DELETE FROM user_details_unverified WHERE userId = ?", [userId]);
    await query(
      `
        UPDATE user_verifications
        SET profileTitle = true,
            outstanding = true
        WHERE userId = ?
      `,
      [userId]
    );
    return;
  }

  await query("DELETE FROM user_profile_title_new WHERE userId = ?", [userId]);
  await query("DELETE FROM user_profile_title_error WHERE userId = ?", [userId]);
  await query("DELETE FROM user_details_unverified WHERE userId = ?", [userId]);
  await query(
    `
      UPDATE user_verifications
      SET profileTitle = false,
          outstanding = CASE
            WHEN profilePhoto OR profileVideo OR photo_vs_photo_id OR photo OR photoId OR addressId OR dbs OR reference OR groupName OR addSubject OR about OR qualCert
            THEN true
            ELSE false
          END
      WHERE userId = ?
    `,
    [userId]
  );
}

async function getApprovedProfileTitle(userId: number): Promise<string | null> {
  const rows = await query<CurrentProfileTitleRow>(
    `
      SELECT profileTitle
      FROM user_details
      WHERE userId = ?
      LIMIT 1
    `,
    [userId]
  );

  return toNullableDbText(rows[0]?.profileTitle);
}

async function publishProfileTitleWithoutVerification(
  userId: number,
  profileTitle: string
): Promise<void> {
  await query(
    `
      UPDATE user_details
      SET profileTitle = ?
      WHERE userId = ?
    `,
    [toNullableText(profileTitle), userId]
  );

  await syncPendingProfileTitleState(userId, profileTitle);
}

function mergeParentStudentOverviewValues(
  currentValues: ProfileOverviewFormValues,
  submittedValues: ProfileOverviewParentStudentFormValues
): ProfileOverviewFormValues {
  return {
    ...currentValues,
    ...submittedValues
  };
}

export async function getProfileOverviewForSession(
  memberId: number
): Promise<GetProfileOverviewResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to view profile details."
    };
  }

  if (sessionMember.userId !== memberId) {
    return {
      ok: false,
      message: "You can only edit your own profile."
    };
  }

  const data = await getProfileOverviewData(sessionMember.userId);
  if (!data) {
    return {
      ok: false,
      message: "Profile details could not be loaded."
    };
  }

  return {
    ok: true,
    data
  };
}

export async function discardProfileOverviewChanges(): Promise<DiscardProfileOverviewChangesResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to discard your changes."
    };
  }

  try {
    const approvedProfileTitle = await getApprovedProfileTitle(sessionMember.userId);
    await syncPendingProfileTitleState(sessionMember.userId, approvedProfileTitle ?? "");

    revalidatePath(memberProfileRoute(sessionMember.userId));
    revalidatePath(memberProfileSectionRoute(sessionMember.userId, "overview"));

    return {
      ok: true
    };
  } catch (error) {
    console.error("[profile-overview] failed to discard profile title changes", error);
    return {
      ok: false,
      message: "Unable to discard your changes right now. Please try again."
    };
  }
}

export async function saveProfileOverviewValues(
  rawInput: ProfileOverviewFormValues
): Promise<SaveProfileOverviewResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to save your profile."
    };
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  let values: ProfileOverviewFormValues;

  if (roleFlags.isParentOrStudent) {
    const currentOverviewData = await getProfileOverviewData(sessionMember.userId);
    if (!currentOverviewData) {
      return {
        ok: false,
        message: "Profile details could not be loaded."
      };
    }

    const parsedParentStudent = profileOverviewParentStudentFormSchema.safeParse(rawInput);
    if (!parsedParentStudent.success) {
      return {
        ok: false,
        message: "Please correct the highlighted fields.",
        fieldErrors: mapZodIssuesToFieldErrors(parsedParentStudent.error.issues)
      };
    }

    values = mergeParentStudentOverviewValues(currentOverviewData.values, parsedParentStudent.data);
  } else {
    const parsed = profileOverviewFormSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        message: "Please correct the highlighted fields.",
        fieldErrors: mapZodIssuesToFieldErrors(parsed.error.issues)
      };
    }

    values = parsed.data;
  }

  const countryId = toPositiveInteger(values.countryId);
  if (!countryId) {
    return {
      ok: false,
      message: "Please select a valid country.",
      fieldErrors: { countryId: "Please select a valid country." }
    };
  }

  const countryName = await resolveCountryName(countryId);
  if (!countryName) {
    return {
      ok: false,
      message: "Please select a valid country.",
      fieldErrors: { countryId: "Please select a valid country." }
    };
  }

  const approvedProfileTitle = roleFlags.isParentOrStudent
    ? null
    : await getApprovedProfileTitle(sessionMember.userId);
  const shouldModerateProfileTitle =
    !roleFlags.isParentOrStudent &&
    values.profileTitle.length > 0 &&
    (approvedProfileTitle ?? "") !== values.profileTitle;

  let profileTitleModerationResult:
    | Awaited<ReturnType<typeof moderateTutorProfileContent>>
    | null = null;

  if (shouldModerateProfileTitle) {
    profileTitleModerationResult = await moderateTutorProfileContent([
      { section: "profileTitle" as const, text: values.profileTitle }
    ]);

    if (profileTitleModerationResult.status === "completed") {
      const profileTitleDecision = profileTitleModerationResult.results.find(
        (result) => result.section === "profileTitle"
      );

      if (profileTitleDecision?.decision === "rejected") {
        const profileTitleFeedback = moderationDecisionToProfileTitleFeedback(profileTitleDecision);
        return {
          ok: false,
          message:
            "We could not publish your profile title yet. Please update it, use a rewrite suggestion, or send it to admin review.",
          fieldErrors: {
            profileTitle: profileTitleFeedback.message
          },
          profileTitleFeedback
        };
      }
    }
  }

  try {
    const [rawResult] = await getPool().query(
      `
        CALL spSaveProfileOverview(
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `,
      [
        sessionMember.userId,
        toProfileTitleProcedureText(values.profileTitle),
        toRequiredText(values.preferredName),
        toUnsignedSmallInt(values.title),
        toRequiredText(values.firstName),
        toRequiredText(values.lastName),
        toNullableText(values.phone),
        toNullableText(values.mobile),
        toRequiredText(values.address1),
        toNullableText(values.address2),
        toRequiredText(values.town),
        toRequiredText(values.county),
        toRequiredText(values.postcode),
        countryName,
        toUnsignedSmallInt(values.tutorsHome),
        toUnsignedSmallInt(values.tutorTravels),
        toUnsignedSmallInt(values.tutorOnline),
        toUnsignedSmallInt(values.teacher),
        toUnsignedSmallInt(values.student),
        toUnsignedSmallInt(values.degree)
      ]
    );

    const statusRow = extractProcedureStatusRow(rawResult);
    if (statusRow) {
      const countryFound = toBoolean(statusRow.countryFound);
      if (countryFound === false) {
        return {
          ok: false,
          message:
            typeof statusRow.msg === "string" && statusRow.msg.trim().length > 0
              ? statusRow.msg
              : "Please select a valid country.",
          fieldErrors: { countryId: "Please select a valid country." }
        };
      }

      const success = toBoolean(statusRow.success);
      if (success === false) {
        return {
          ok: false,
          message:
            typeof statusRow.msg === "string" && statusRow.msg.trim().length > 0
              ? statusRow.msg
              : "Unable to save your profile details right now. Please try again."
        };
      }
    }

    if (roleFlags.isParentOrStudent) {
      await publishProfileTitleWithoutVerification(sessionMember.userId, values.profileTitle);
    } else {
      if ((approvedProfileTitle ?? "") === values.profileTitle) {
        await syncPendingProfileTitleState(sessionMember.userId, values.profileTitle);
      } else if (values.profileTitle.length === 0) {
        await publishProfileTitleWithoutVerification(sessionMember.userId, values.profileTitle);
      } else if (profileTitleModerationResult?.status === "completed") {
        await publishProfileTitleWithoutVerification(sessionMember.userId, values.profileTitle);
      } else {
        await syncPendingProfileTitleState(sessionMember.userId, values.profileTitle);
      }
    }

    revalidatePath(memberProfileRoute(sessionMember.userId));
    revalidatePath(memberProfileSectionRoute(sessionMember.userId, "overview"));

    return {
      ok: true,
      values
    };
  } catch (error) {
    console.error("[profile-overview] failed to save profile details", error);
    return {
      ok: false,
      message: "Unable to save your profile details right now. Please try again."
    };
  }
}

export async function suggestProfileTitleRewrite(
  rawInput: unknown
): Promise<SuggestProfileTitleRewriteResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to request a rewrite."
    };
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    return {
      ok: false,
      message: "Rewrite suggestions are only available for tutor profiles."
    };
  }

  const parsed = profileTitleRewriteSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Enter a profile title before requesting a rewrite."
    };
  }

  const result = await rewriteTutorProfileContent({
    section: "profileTitle",
    text: parsed.data.text,
    feedback: parsed.data.feedback
  });

  if (result.status !== "completed") {
    return {
      ok: false,
      message:
        "Unable to suggest a rewrite right now. You can edit the title yourself or send it to admin review."
    };
  }

  return {
    ok: true,
    rewrittenText: result.rewrittenText
  };
}

export async function submitProfileTitleForAdminReview(
  rawInput: unknown
): Promise<SubmitProfileTitleForAdminReviewResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to send your profile title for admin review."
    };
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    return {
      ok: false,
      message: "Admin review is only available for tutor profiles."
    };
  }

  const parsed = profileTitleAdminReviewSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: {
        profileTitle:
          parsed.error.issues[0]?.message ?? "Enter a profile title before sending it to admin review."
      }
    };
  }

  try {
    await syncPendingProfileTitleState(sessionMember.userId, parsed.data.profileTitle);

    revalidatePath(memberProfileRoute(sessionMember.userId));
    revalidatePath(memberProfileSectionRoute(sessionMember.userId, "overview"));

    return {
      ok: true,
      message: "Your profile title has been sent to the TutorSeekers team for admin review."
    };
  } catch (error) {
    console.error("[profile-overview] failed to submit profile title for admin review", error);
    return {
      ok: false,
      message: "Unable to send your profile title for admin review right now. Please try again."
    };
  }
}

export async function savePersonalInfoValues(
  rawInput: PersonalInfoFormValues
): Promise<SavePersonalInfoResult> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return {
      ok: false,
      message: "You must be signed in to save your personal info."
    };
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    return {
      ok: false,
      message: "Personal info editing is only available for tutor accounts."
    };
  }

  const parsed = personalInfoFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: mapZodIssuesToPersonalInfoFieldErrors(parsed.error.issues)
    };
  }

  const currentOverviewData = await getProfileOverviewData(sessionMember.userId);
  if (!currentOverviewData) {
    return {
      ok: false,
      message: "Personal info could not be loaded."
    };
  }

  const countryId = toPositiveInteger(parsed.data.countryId);
  if (!countryId) {
    return {
      ok: false,
      message: "Please select a valid country.",
      fieldErrors: { countryId: "Please select a valid country." }
    };
  }

  const countryName = await resolveCountryName(countryId);
  if (!countryName) {
    return {
      ok: false,
      message: "Please select a valid country.",
      fieldErrors: { countryId: "Please select a valid country." }
    };
  }

  const approvedProfileTitle = await getApprovedProfileTitle(sessionMember.userId);
  const values: ProfileOverviewFormValues = {
    ...currentOverviewData.values,
    ...parsed.data,
    profileTitle: approvedProfileTitle ?? ""
  };

  try {
    const [rawResult] = await getPool().query(
      `
        CALL spSaveProfileOverview(
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
      `,
      [
        sessionMember.userId,
        toProfileTitleProcedureText(values.profileTitle),
        toRequiredText(values.preferredName),
        toUnsignedSmallInt(values.title),
        toRequiredText(values.firstName),
        toRequiredText(values.lastName),
        toNullableText(values.phone),
        toNullableText(values.mobile),
        toRequiredText(values.address1),
        toNullableText(values.address2),
        toRequiredText(values.town),
        toRequiredText(values.county),
        toRequiredText(values.postcode),
        countryName,
        toUnsignedSmallInt(values.tutorsHome),
        toUnsignedSmallInt(values.tutorTravels),
        toUnsignedSmallInt(values.tutorOnline),
        toUnsignedSmallInt(values.teacher),
        toUnsignedSmallInt(values.student),
        toUnsignedSmallInt(values.degree)
      ]
    );

    const statusRow = extractProcedureStatusRow(rawResult);
    if (statusRow) {
      const countryFound = toBoolean(statusRow.countryFound);
      if (countryFound === false) {
        return {
          ok: false,
          message:
            typeof statusRow.msg === "string" && statusRow.msg.trim().length > 0
              ? statusRow.msg
              : "Please select a valid country.",
          fieldErrors: { countryId: "Please select a valid country." }
        };
      }

      const success = toBoolean(statusRow.success);
      if (success === false) {
        return {
          ok: false,
          message:
            typeof statusRow.msg === "string" && statusRow.msg.trim().length > 0
              ? statusRow.msg
              : "Unable to save your personal info right now. Please try again."
        };
      }
    }

    revalidatePath(memberProfileRoute(sessionMember.userId));
    revalidatePath(memberProfileSectionRoute(sessionMember.userId, "overview"));
    revalidatePath(memberPersonalInfoRoute(sessionMember.userId));

    return {
      ok: true,
      values: toPersonalInfoFormValues(values)
    };
  } catch (error) {
    console.error("[personal-info] failed to save personal info", error);
    return {
      ok: false,
      message: "Unable to save your personal info right now. Please try again."
    };
  }
}
