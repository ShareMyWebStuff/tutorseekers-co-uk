"use server";

import { query } from "@acme/db";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import type {
  BookLessonResult,
  TutorAvailabilityBlock,
  TutorAvailabilityEditorData,
  TutorAvailabilityOverride,
  TutorAvailabilityRule
} from "@/lib/member/availability-models";
import {
  availabilityBlockSchema,
  availabilityOverrideSchema,
  availabilityRuleSchema,
  availabilitySettingsSchema,
  deleteAvailabilityItemSchema,
  lessonBookingSchema
} from "@/lib/member/availability-schema";
import {
  getAvailabilityConflictState,
  getLessonBookingBySlotId,
  getTutorAvailabilityEditorData
} from "@/lib/member/availability-service";
import {
  compareDateOnly,
  localDateTimeToUtc,
  rangesOverlap
} from "@/lib/member/availability-time";
import { getSessionMemberContext } from "@/lib/member/session-member";

type AvailabilityMutationResult =
  | { ok: true; data: TutorAvailabilityEditorData }
  | { ok: false; message: string };

type LessonBookingActionResult =
  | { ok: true; booking: BookLessonResult }
  | { ok: false; message: string };

function dateRangesOverlap(
  leftStart: string | null,
  leftEnd: string | null,
  rightStart: string | null,
  rightEnd: string | null
): boolean {
  const effectiveStart =
    leftStart === null
      ? rightStart
      : rightStart === null
        ? leftStart
        : compareDateOnly(leftStart, rightStart) > 0
          ? leftStart
          : rightStart;

  const effectiveEnd =
    leftEnd === null ? rightEnd : rightEnd === null ? leftEnd : compareDateOnly(leftEnd, rightEnd) < 0 ? leftEnd : rightEnd;

  if (effectiveStart === null || effectiveEnd === null) {
    return true;
  }

  return compareDateOnly(effectiveStart, effectiveEnd) <= 0;
}

function ruleTimeRangesOverlap(
  existing: TutorAvailabilityRule,
  proposed: {
    weekday: number;
    startTimeLocal: string;
    endTimeLocal: string;
    effectiveStartDate: string | null;
    effectiveEndDate: string | null;
  }
): boolean {
  if (existing.weekday !== proposed.weekday) {
    return false;
  }

  if (
    !dateRangesOverlap(
      existing.effectiveStartDate,
      existing.effectiveEndDate,
      proposed.effectiveStartDate,
      proposed.effectiveEndDate
    )
  ) {
    return false;
  }

  const existingStart = existing.startTimeLocal;
  const existingEnd = existing.endTimeLocal;
  return existingStart < proposed.endTimeLocal && proposed.startTimeLocal < existingEnd;
}

function hasUtcRangeConflict(
  existingRows: Array<
    Pick<TutorAvailabilityBlock, "startAtUtc" | "endAtUtc" | "availabilityBlockId"> |
    Pick<TutorAvailabilityOverride, "startAtUtc" | "endAtUtc" | "availabilityOverrideId">
  >,
  currentId: number | undefined,
  startAtUtc: Date,
  endAtUtc: Date
): boolean {
  return existingRows.some((row) => {
    const rowId =
      "availabilityBlockId" in row ? row.availabilityBlockId : row.availabilityOverrideId;
    if (currentId && rowId === currentId) {
      return false;
    }

    return rangesOverlap(startAtUtc, endAtUtc, new Date(row.startAtUtc), new Date(row.endAtUtc));
  });
}

async function requireTutorSessionUserId(): Promise<number> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    throw new Error("Tutor access is required.");
  }

  return sessionMember.userId;
}

async function requireBookerSession(): Promise<{ userId: number; accountType: string | null }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in to book a lesson.");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (roleFlags.isTutor) {
    throw new Error("Tutor accounts cannot book lessons from this flow.");
  }

  return sessionMember;
}

export async function saveTutorAvailabilitySettingsForSession(
  input: unknown
): Promise<AvailabilityMutationResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const parsed = availabilitySettingsSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid availability settings." };
    }

    await query("CALL spUpsertTutorAvailabilitySetting(?, ?, ?)", [
      userId,
      parsed.data.timeZone,
      parsed.data.slotDurationMinutes
    ]);

    return {
      ok: true,
      data: await getTutorAvailabilityEditorData(userId)
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save availability settings."
    };
  }
}

export async function saveTutorAvailabilityRuleForSession(
  input: unknown
): Promise<AvailabilityMutationResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const parsed = availabilityRuleSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid recurring availability." };
    }

    const conflictState = await getAvailabilityConflictState(userId);
    const hasConflict = conflictState.rules.some((rule) => {
      if (parsed.data.availabilityRuleId && rule.availabilityRuleId === parsed.data.availabilityRuleId) {
        return false;
      }

      return ruleTimeRangesOverlap(rule, parsed.data);
    });

    if (hasConflict) {
      return {
        ok: false,
        message: "This recurring availability overlaps an existing recurring availability rule."
      };
    }

    await query("CALL spUpsertTutorAvailabilityRule(?, ?, ?, ?, ?, ?, ?, ?)", [
      userId,
      parsed.data.availabilityRuleId ?? 0,
      parsed.data.weekday,
      parsed.data.startTimeLocal,
      parsed.data.endTimeLocal,
      parsed.data.effectiveStartDate,
      parsed.data.effectiveEndDate,
      parsed.data.isActive ? 1 : 0
    ]);

    await query("CALL spUpsertTutorAvailabilitySetting(?, ?, ?)", [
      userId,
      parsed.data.timeZone,
      parsed.data.slotDurationMinutes
    ]);

    return {
      ok: true,
      data: await getTutorAvailabilityEditorData(userId)
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save recurring availability."
    };
  }
}

export async function deleteTutorAvailabilityRuleForSession(
  input: unknown
): Promise<AvailabilityMutationResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const parsed = deleteAvailabilityItemSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: "Invalid recurring availability selection." };
    }

    await query("CALL spDeleteTutorAvailabilityRule(?, ?)", [userId, parsed.data.id]);
    return {
      ok: true,
      data: await getTutorAvailabilityEditorData(userId)
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete recurring availability."
    };
  }
}

export async function saveTutorAvailabilityBlockForSession(
  input: unknown
): Promise<AvailabilityMutationResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const parsed = availabilityBlockSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid one-off availability block." };
    }

    const startAtUtc = localDateTimeToUtc(
      parsed.data.localDate,
      parsed.data.startTimeLocal,
      parsed.data.timeZone
    );
    const endAtUtc = localDateTimeToUtc(
      parsed.data.localDate,
      parsed.data.endTimeLocal,
      parsed.data.timeZone
    );

    const conflictState = await getAvailabilityConflictState(userId);
    if (
      hasUtcRangeConflict(
        conflictState.blocks,
        parsed.data.availabilityBlockId,
        startAtUtc,
        endAtUtc
      )
    ) {
      return {
        ok: false,
        message: "This one-off availability overlaps an existing one-off availability block."
      };
    }

    await query("CALL spUpsertTutorAvailabilityBlock(?, ?, ?, ?)", [
      userId,
      parsed.data.availabilityBlockId ?? 0,
      startAtUtc,
      endAtUtc
    ]);

    await query("CALL spUpsertTutorAvailabilitySetting(?, ?, ?)", [
      userId,
      parsed.data.timeZone,
      parsed.data.slotDurationMinutes
    ]);

    return {
      ok: true,
      data: await getTutorAvailabilityEditorData(userId)
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save one-off availability."
    };
  }
}

export async function deleteTutorAvailabilityBlockForSession(
  input: unknown
): Promise<AvailabilityMutationResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const parsed = deleteAvailabilityItemSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: "Invalid one-off availability selection." };
    }

    await query("CALL spDeleteTutorAvailabilityBlock(?, ?)", [userId, parsed.data.id]);
    return {
      ok: true,
      data: await getTutorAvailabilityEditorData(userId)
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete one-off availability."
    };
  }
}

export async function saveTutorAvailabilityOverrideForSession(
  input: unknown
): Promise<AvailabilityMutationResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const parsed = availabilityOverrideSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid blocked period." };
    }

    const startAtUtc = localDateTimeToUtc(
      parsed.data.localDate,
      parsed.data.startTimeLocal,
      parsed.data.timeZone
    );
    const endAtUtc = localDateTimeToUtc(
      parsed.data.localDate,
      parsed.data.endTimeLocal,
      parsed.data.timeZone
    );

    const conflictState = await getAvailabilityConflictState(userId);
    if (
      hasUtcRangeConflict(
        conflictState.overrides,
        parsed.data.availabilityOverrideId,
        startAtUtc,
        endAtUtc
      )
    ) {
      return {
        ok: false,
        message: "This blocked period overlaps an existing blocked period."
      };
    }

    await query("CALL spUpsertTutorAvailabilityOverride(?, ?, ?, ?, ?)", [
      userId,
      parsed.data.availabilityOverrideId ?? 0,
      startAtUtc,
      endAtUtc,
      parsed.data.note
    ]);

    await query("CALL spUpsertTutorAvailabilitySetting(?, ?, ?)", [
      userId,
      parsed.data.timeZone,
      parsed.data.slotDurationMinutes
    ]);

    return {
      ok: true,
      data: await getTutorAvailabilityEditorData(userId)
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save blocked period."
    };
  }
}

export async function deleteTutorAvailabilityOverrideForSession(
  input: unknown
): Promise<AvailabilityMutationResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const parsed = deleteAvailabilityItemSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: "Invalid blocked period selection." };
    }

    await query("CALL spDeleteTutorAvailabilityOverride(?, ?)", [userId, parsed.data.id]);
    return {
      ok: true,
      data: await getTutorAvailabilityEditorData(userId)
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete blocked period."
    };
  }
}

export async function bookTutorLessonForSession(
  tutorUserId: number,
  input: unknown
): Promise<LessonBookingActionResult> {
  try {
    const sessionMember = await requireBookerSession();
    if (sessionMember.userId === tutorUserId) {
      return { ok: false, message: "You cannot book your own availability." };
    }

    const parsed = lessonBookingSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid lesson booking." };
    }

    await query("CALL spCreateLessonBooking(?, ?, ?, ?)", [
      parsed.data.availabilitySlotId,
      sessionMember.userId,
      0,
      parsed.data.note
    ]);

    const booking = await getLessonBookingBySlotId(parsed.data.availabilitySlotId);
    if (!booking) {
      return { ok: false, message: "The booking was created, but the booking details could not be loaded." };
    }

    if (booking.tutorUserId !== tutorUserId) {
      return { ok: false, message: "The selected slot does not belong to this tutor." };
    }

    return {
      ok: true,
      booking
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to create lesson booking."
    };
  }
}
