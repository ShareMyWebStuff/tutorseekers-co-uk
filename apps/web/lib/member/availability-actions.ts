"use server";

import { revalidatePath } from "next/cache";
import { query } from "@acme/db";

import { getMemberRoleFlags } from "@/lib/member/account-type";
import type {
  BookLessonResult,
  TutorAvailabilityBlock,
  TutorAvailabilityEditorData,
  TutorAvailabilityOverride,
  TutorWeeklyAvailabilityView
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
  getMemberAvailabilityOverridesEditorData,
  getLessonBookingBySlotId,
  getTutorAvailabilityEditorData,
  getTutorWeekAvailabilityView
} from "@/lib/member/availability-service";
import {
  rulesOverlap,
  toAvailabilityBookingModeCode,
  toAvailabilityRecurrenceCode,
  weekdayMaskFromWeekdays
} from "@/lib/member/availability-rules";
import {
  localDateTimeToUtc,
  rangesOverlap
} from "@/lib/member/availability-time";
import {
  memberProfileRoute,
  memberScheduleRoute,
  membersTutorBookingRoute,
  membersTutorProfileRoute
} from "@/lib/member/profile-routes";
import { refreshTutorAvailabilitySurfaces } from "@/lib/member/profile-revalidation";
import { getSessionMemberContext } from "@/lib/member/session-member";

type AvailabilityMutationResult =
  | { ok: true; data: TutorAvailabilityEditorData }
  | { ok: false; message: string };

type LessonBookingActionResult =
  | { ok: true; booking: BookLessonResult }
  | { ok: false; message: string };

type AvailabilityWeekActionResult =
  | { ok: true; availability: TutorWeeklyAvailabilityView }
  | { ok: false; message: string };

function revalidateBookingSurfaces(tutorUserId: number): void {
  revalidatePath(membersTutorProfileRoute(tutorUserId));
  revalidatePath(membersTutorBookingRoute(tutorUserId));
  revalidatePath(memberProfileRoute(tutorUserId));
  revalidatePath(memberScheduleRoute());
  revalidatePath("/tutor-search");
  refreshTutorAvailabilitySurfaces(tutorUserId);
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

async function requireAvailabilityOwnerSessionUserId(): Promise<number> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (roleFlags.isAdmin) {
    throw new Error("Member access is required.");
  }

  return sessionMember.userId;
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

    refreshTutorAvailabilitySurfaces(userId);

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

export async function getTutorAvailabilityForWeekForSession(
  selectedDate: string
): Promise<AvailabilityWeekActionResult> {
  try {
    const userId = await requireTutorSessionUserId();
    const availability = await getTutorWeekAvailabilityView(userId, selectedDate);

    return {
      ok: true,
      availability
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to load tutor availability."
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

    const effectiveEndDate =
      parsed.data.recurrenceType === "once"
        ? parsed.data.effectiveStartDate
        : parsed.data.effectiveEndDate;
    const weekdayMask = weekdayMaskFromWeekdays(parsed.data.weekdays);
    const conflictState = await getAvailabilityConflictState(userId);
    const hasConflict = conflictState.rules.some((rule) => {
      if (parsed.data.availabilityRuleId && rule.availabilityRuleId === parsed.data.availabilityRuleId) {
        return false;
      }

      return rulesOverlap(rule, {
        recurrenceType: parsed.data.recurrenceType,
        weekdayMask,
        weekdays: parsed.data.weekdays,
        startTimeLocal: parsed.data.startTimeLocal,
        endTimeLocal: parsed.data.endTimeLocal,
        effectiveStartDate: parsed.data.effectiveStartDate,
        effectiveEndDate
      });
    });

    if (hasConflict) {
      return {
        ok: false,
        message: "This availability rule overlaps an existing rule."
      };
    }

    await query("CALL spUpsertTutorAvailabilityRule(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
      userId,
      parsed.data.availabilityRuleId ?? 0,
      toAvailabilityRecurrenceCode(parsed.data.recurrenceType),
      weekdayMask,
      parsed.data.startTimeLocal,
      parsed.data.endTimeLocal,
      parsed.data.effectiveStartDate,
      effectiveEndDate,
      toAvailabilityBookingModeCode(parsed.data.bookingMode),
      parsed.data.isActive ? 1 : 0
    ]);

    await query("CALL spUpsertTutorAvailabilitySetting(?, ?, ?)", [
      userId,
      parsed.data.timeZone,
      parsed.data.slotDurationMinutes
    ]);

    refreshTutorAvailabilitySurfaces(userId);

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
    refreshTutorAvailabilitySurfaces(userId);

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

    refreshTutorAvailabilitySurfaces(userId);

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
    refreshTutorAvailabilitySurfaces(userId);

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
    const userId = await requireAvailabilityOwnerSessionUserId();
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

    const editorData = await getMemberAvailabilityOverridesEditorData(userId);
    if (
      hasUtcRangeConflict(
        editorData.overrides,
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

    refreshTutorAvailabilitySurfaces(userId);

    return {
      ok: true,
      data: await getMemberAvailabilityOverridesEditorData(userId)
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
    const userId = await requireAvailabilityOwnerSessionUserId();
    const parsed = deleteAvailabilityItemSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: "Invalid blocked period selection." };
    }

    await query("CALL spDeleteTutorAvailabilityOverride(?, ?)", [userId, parsed.data.id]);
    refreshTutorAvailabilitySurfaces(userId);

    return {
      ok: true,
      data: await getMemberAvailabilityOverridesEditorData(userId)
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

    revalidateBookingSurfaces(tutorUserId);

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
