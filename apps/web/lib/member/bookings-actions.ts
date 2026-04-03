"use server";

import { revalidatePath } from "next/cache";
import type { ZodError } from "zod";

import {
  memberBookingCourseRequirementsSchema,
  memberBookingHomeworkMessageSchema,
  memberBookingLastLessonDateSchema,
  memberBookingLessonContentSchema,
  memberBookingLessonPaidSchema,
  memberBookingNameSchema,
  memberBookingOverviewSchema
} from "@/lib/member/bookings-schema";
import {
  addMemberBookingHomeworkMessage,
  setMemberBookingLastLessonDate,
  updateMemberBookingCourseRequirements,
  updateMemberBookingLessonContent,
  updateMemberBookingLessonPaid,
  updateMemberBookingName,
  updateMemberBookingOverview
} from "@/lib/member/bookings-service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberBookingActionResult =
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

function refreshBookingSurfaces(bookingId: number, options?: { includeMessages?: boolean }) {
  revalidatePath(`/member/bookings/${bookingId}`);
  revalidatePath("/member/requests");
  revalidatePath("/member/schedule");

  if (options?.includeMessages) {
    revalidatePath("/member/messages");
    revalidatePath("/", "layout");
  }
}

export async function updateMemberBookingNameForSession(
  bookingId: number,
  input: unknown
): Promise<MemberBookingActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberBookingNameSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the booking name and try again.") };
    }

    await updateMemberBookingName({
      bookingId,
      actorUserId: sessionMember.userId,
      bookingName: parsed.data.bookingName
    });

    refreshBookingSurfaces(bookingId);
    return { ok: true, message: "Booking name saved." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the booking name."
    };
  }
}

export async function updateMemberBookingOverviewForSession(
  bookingId: number,
  input: unknown
): Promise<MemberBookingActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberBookingOverviewSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the overview and try again.") };
    }

    await updateMemberBookingOverview({
      bookingId,
      actorUserId: sessionMember.userId,
      content: parsed.data.content
    });

    refreshBookingSurfaces(bookingId);
    return { ok: true, message: "Overview saved." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the overview."
    };
  }
}

export async function updateMemberBookingCourseRequirementsForSession(
  bookingId: number,
  input: unknown
): Promise<MemberBookingActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberBookingCourseRequirementsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the course requirements and try again.")
      };
    }

    const result = await updateMemberBookingCourseRequirements({
      bookingId,
      actorUserId: sessionMember.userId,
      content: parsed.data.content
    });

    refreshBookingSurfaces(bookingId, { includeMessages: result.notificationSent });
    return {
      ok: true,
      message: result.notificationSent
        ? "Course requirements saved and shared."
        : "Course requirements saved, but we couldn't send the update message."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the course requirements."
    };
  }
}

export async function updateMemberBookingLessonContentForSession(
  lessonBookingId: number,
  input: unknown
): Promise<MemberBookingActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberBookingLessonContentSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the lesson content and try again.") };
    }

    const result = await updateMemberBookingLessonContent({
      lessonBookingId,
      actorUserId: sessionMember.userId,
      field: parsed.data.field,
      content: parsed.data.content
    });

    refreshBookingSurfaces(result.bookingId);
    return { ok: true, message: "Lesson details saved." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the lesson details."
    };
  }
}

export async function updateMemberBookingLessonPaidForSession(
  lessonBookingId: number,
  input: unknown
): Promise<MemberBookingActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberBookingLessonPaidSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the paid status and try again.") };
    }

    const result = await updateMemberBookingLessonPaid({
      lessonBookingId,
      actorUserId: sessionMember.userId,
      paid: parsed.data.paid
    });

    refreshBookingSurfaces(result.bookingId);
    return { ok: true, message: parsed.data.paid ? "Lesson marked paid." : "Lesson marked unpaid." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to update the paid status."
    };
  }
}

export async function setMemberBookingLastLessonDateForSession(
  bookingId: number,
  input: unknown
): Promise<MemberBookingActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberBookingLastLessonDateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the last lesson date and try again.")
      };
    }

    const result = await setMemberBookingLastLessonDate({
      bookingId,
      actorUserId: sessionMember.userId,
      lastLessonDate: parsed.data.lastLessonDate
    });

    refreshBookingSurfaces(bookingId, { includeMessages: result.notificationSent });
    return {
      ok: true,
      message: result.notificationSent
        ? "Last lesson date saved."
        : "Last lesson date saved, but we couldn't send the update message."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to save the last lesson date."
    };
  }
}

export async function addMemberBookingHomeworkMessageForSession(
  lessonBookingId: number,
  input: unknown
): Promise<MemberBookingActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = memberBookingHomeworkMessageSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: getValidationMessage(parsed.error, "Check the homework message and try again.")
      };
    }

    const result = await addMemberBookingHomeworkMessage({
      lessonBookingId,
      actorUserId: sessionMember.userId,
      message: parsed.data.message
    });

    refreshBookingSurfaces(result.bookingId, { includeMessages: result.notificationSent });
    return { ok: true, message: "Homework message sent." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to send the homework message."
    };
  }
}
