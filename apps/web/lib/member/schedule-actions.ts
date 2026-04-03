"use server";

import { revalidatePath } from "next/cache";
import type { ZodError } from "zod";

import {
  cancelMemberDiaryLesson,
  moveMemberDiaryBookingSeries,
  moveMemberDiaryLesson
} from "@/lib/member/schedule-service";
import {
  memberDiaryCancelLessonSchema,
  memberDiaryMoveLessonSchema,
  memberDiaryMoveSeriesSchema
} from "@/lib/member/schedule-schema";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberDiaryActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

function getValidationMessage(error: ZodError, fallbackMessage: string): string {
  return error.issues[0]?.message ?? fallbackMessage;
}

async function requireSessionMember() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  return sessionMember;
}

function refreshDiarySurfaces(bookingId: number | null, options?: { includeMessages?: boolean }) {
  revalidatePath("/member/schedule");
  revalidatePath("/member/requests");

  if (bookingId) {
    revalidatePath(`/member/bookings/${bookingId}`);
  }

  if (options?.includeMessages) {
    revalidatePath("/member/messages");
    revalidatePath("/", "layout");
  }
}

export async function cancelMemberDiaryLessonForSession(
  lessonBookingId: number,
  input: unknown
): Promise<MemberDiaryActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberDiaryCancelLessonSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the cancellation reason and try again.") };
    }

    const result = await cancelMemberDiaryLesson({
      lessonBookingId,
      actorUserId: sessionMember.userId,
      reason: parsed.data.reason
    });

    refreshDiarySurfaces(result.bookingId, { includeMessages: result.notificationSent });
    return {
      ok: true,
      message: result.notificationSent
        ? "Lesson cancelled."
        : "Lesson cancelled, but we couldn't send the update message."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to cancel the lesson."
    };
  }
}

export async function moveMemberDiaryLessonForSession(
  lessonBookingId: number,
  input: unknown
): Promise<MemberDiaryActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberDiaryMoveLessonSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the new lesson date and time.") };
    }

    const result = await moveMemberDiaryLesson({
      lessonBookingId,
      actorUserId: sessionMember.userId,
      localDate: parsed.data.localDate,
      startTimeLocal: parsed.data.startTimeLocal,
      endTimeLocal: parsed.data.endTimeLocal
    });

    refreshDiarySurfaces(result.bookingId, { includeMessages: result.notificationSent });
    return {
      ok: true,
      message: result.notificationSent
        ? "Lesson moved."
        : "Lesson moved, but we couldn't send the update message."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to move the lesson."
    };
  }
}

export async function moveMemberDiaryBookingSeriesForSession(
  lessonBookingId: number,
  input: unknown
): Promise<MemberDiaryActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberDiaryMoveSeriesSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the new series schedule and try again.") };
    }

    const result = await moveMemberDiaryBookingSeries({
      lessonBookingId,
      actorUserId: sessionMember.userId,
      startTimeLocal: parsed.data.startTimeLocal,
      endTimeLocal: parsed.data.endTimeLocal,
      weekday: parsed.data.weekday ?? null,
      startDate: parsed.data.startDate
    });

    refreshDiarySurfaces(result.bookingId, { includeMessages: result.notificationSent });
    return {
      ok: true,
      message: result.notificationSent
        ? "Booking series moved."
        : "Booking series moved, but we couldn't send the update message."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to move the booking series."
    };
  }
}
