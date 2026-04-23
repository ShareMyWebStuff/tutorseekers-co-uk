"use server";

import { getPool, query, type DbRow } from "@acme/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getProfileOverviewData, type ProfileOverviewData } from "@/lib/member/profile-overview-data";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  profileOverviewFormSchema,
  profileOverviewParentStudentFormSchema,
  type ProfileOverviewFormErrors,
  type ProfileOverviewFormField,
  type ProfileOverviewParentStudentFormValues,
  type ProfileOverviewFormValues
} from "@/lib/member/profile-overview-schema";
import { moderateTutorProfileContent } from "@/lib/moderation/tutor-profile-moderation";
import { memberProfileRoute, memberProfileSectionRoute } from "@/lib/member/profile-routes";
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
        return {
          ok: false,
          message:
            "We could not publish your profile title yet. Please update it using the guidance below.",
          fieldErrors: {
            profileTitle: profileTitleDecision.message
          }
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
