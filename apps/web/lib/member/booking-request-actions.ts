"use server";

import { revalidatePath } from "next/cache";
import type { ZodError } from "zod";

import {
  bookingRequestCancelSchema,
  bookingRequestMessageSchema,
  bookingRequestProposalUpdateSchema,
  publicBookingRequestSchema
} from "@/lib/member/booking-request-schema";
import {
  acceptBookingRequest,
  buildBookingRequestFromPublicWizard,
  cancelBookingRequest,
  createBookingRequest,
  deleteBookingRequestForUser,
  sendBookingRequestMessage,
  updateBookingRequestProposal
} from "@/lib/member/booking-request-service";
import type { TutorWeeklyAvailabilityWindow } from "@/lib/member/availability-models";
import { getTutorWeekAvailabilityView } from "@/lib/member/availability-service";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { getUserSubjectsForMember } from "@/lib/member/subject-data";

type BookingRequestActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

function getValidationMessage(error: ZodError, fallbackMessage: string): string {
  const firstIssue = error.issues[0];
  if (!firstIssue) {
    return fallbackMessage;
  }

  if (!firstIssue.message.startsWith("Invalid input:")) {
    return firstIssue.message;
  }

  const firstPathSegment = firstIssue.path[0];
  if (firstPathSegment === "selectedDate") {
    return "Choose an available lesson day.";
  }

  if (firstPathSegment === "repeatEndDate") {
    return "Choose the last day for the repeating request or leave the request open ended.";
  }

  if (firstPathSegment === "preferredStartTimeLocal" || firstPathSegment === "preferredEndTimeLocal") {
    return "Choose a valid lesson time.";
  }

  if (firstPathSegment === "lessonLocation") {
    return "Choose where the lesson should be held.";
  }

  if (firstPathSegment === "subjectId") {
    return "Choose the subject you would like help with.";
  }

  if (firstPathSegment === "subLevelId") {
    return "Choose the level you would like help with.";
  }

  if (firstPathSegment === "message") {
    return "Add a short message for the tutor.";
  }

  return fallbackMessage;
}

async function requireSessionMember() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  return sessionMember;
}

function refreshBookingRequestSurfaces(): void {
  revalidatePath("/member/requests");
  revalidatePath("/member/schedule");
  revalidatePath("/", "layout");
}

function bookingRequestFitsAvailabilityWindow(
  preferredStartTimeLocal: string,
  preferredEndTimeLocal: string,
  window: TutorWeeklyAvailabilityWindow
): boolean {
  return (
    preferredStartTimeLocal >= window.startTimeLocal &&
    preferredEndTimeLocal <= window.endTimeLocal &&
    preferredStartTimeLocal < preferredEndTimeLocal
  );
}

export async function createPublicBookingRequestForSession(
  tutorUserId: number,
  input: unknown
): Promise<BookingRequestActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    if (sessionMember.userId === tutorUserId) {
      return { ok: false, message: "You cannot request a booking for your own tutor profile." };
    }

    const parsed = publicBookingRequestSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the booking request details and try again.") };
    }

    const availability = await getTutorWeekAvailabilityView(tutorUserId, parsed.data.selectedDate);
    const selectedDay = availability.days.find((day) => day.localDate === parsed.data.selectedDate);
    const hasMatchingWindow =
      selectedDay?.windows.some((window) =>
        bookingRequestFitsAvailabilityWindow(
          parsed.data.preferredStartTimeLocal,
          parsed.data.preferredEndTimeLocal,
          window
        )
      ) ?? false;

    if (!selectedDay || selectedDay.windows.length === 0) {
      return {
        ok: false,
        message: "That lesson day is no longer available. Please choose another available day."
      };
    }

    if (!hasMatchingWindow) {
      return {
        ok: false,
        message: "Choose a lesson time that sits inside one of the tutor's available time blocks."
      };
    }

    const tutorSubjects = await getUserSubjectsForMember(tutorUserId);
    const matchingSubject = tutorSubjects.filter(
      (subject) => subject.subjectId === parsed.data.subjectId
    );

    if (matchingSubject.length === 0) {
      return { ok: false, message: "Select a subject taught by this tutor." };
    }

    if (!matchingSubject.some((subject) => subject.subLevelId === parsed.data.subLevelId)) {
      return { ok: false, message: "Select a level taught by this tutor." };
    }

    await createBookingRequest(
      buildBookingRequestFromPublicWizard({
        tutorUserId,
        requesterUserId: sessionMember.userId,
        ...parsed.data
      })
    );

    refreshBookingRequestSurfaces();
    return { ok: true, message: "Booking request sent to the tutor." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to create booking request."
    };
  }
}

export async function sendBookingRequestMessageForSession(
  blockBookingRequestId: number,
  input: unknown
): Promise<BookingRequestActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = bookingRequestMessageSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the message and try again.") };
    }

    await sendBookingRequestMessage({
      blockBookingRequestId,
      actorUserId: sessionMember.userId,
      message: parsed.data.message
    });

    refreshBookingRequestSurfaces();
    return { ok: true, message: "Message sent." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to send message."
    };
  }
}

export async function updateBookingRequestProposalForSession(
  blockBookingRequestId: number,
  input: unknown
): Promise<BookingRequestActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = bookingRequestProposalUpdateSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: getValidationMessage(parsed.error, "Check the booking request changes and try again.") };
    }

    const repeatUnit = parsed.data.repeatEnabled ? parsed.data.repeatUnit : null;
    const weekdays =
      parsed.data.repeatEnabled && repeatUnit === "weeks"
        ? [new Date(`${parsed.data.preferredStartDate}T00:00:00Z`).getUTCDay()]
        : [];

    await updateBookingRequestProposal({
      blockBookingRequestId,
      actorUserId: sessionMember.userId,
      preferredStartDate: parsed.data.preferredStartDate,
      preferredEndDate: parsed.data.repeatEnabled ? parsed.data.preferredEndDate : null,
      noEndDate: parsed.data.repeatEnabled ? parsed.data.noEndDate : false,
      weekdays,
      preferredStartTimeLocal: parsed.data.preferredStartTimeLocal,
      preferredEndTimeLocal: parsed.data.preferredEndTimeLocal,
      repeatEveryWeeks: parsed.data.repeatEnabled ? parsed.data.repeatEveryWeeks : 1,
      repeatUnit,
      lessonLocation: parsed.data.lessonLocation,
      message: parsed.data.message
    });

    refreshBookingRequestSurfaces();
    return { ok: true, message: "Booking request updated." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to update booking request."
    };
  }
}

export async function acceptBookingRequestForSession(
  blockBookingRequestId: number
): Promise<BookingRequestActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    await acceptBookingRequest({
      blockBookingRequestId,
      actorUserId: sessionMember.userId
    });

    refreshBookingRequestSurfaces();
    return { ok: true, message: "Booking request accepted." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to accept booking request."
    };
  }
}

export async function cancelBookingRequestForSession(
  blockBookingRequestId: number,
  input: unknown
): Promise<BookingRequestActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    const parsed = bookingRequestCancelSchema.safeParse(input);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const message =
        firstIssue && !firstIssue.message.startsWith("Invalid input:")
          ? firstIssue.message
          : "Enter a reason for rejecting this request.";
      return { ok: false, message };
    }

    await cancelBookingRequest({
      blockBookingRequestId,
      actorUserId: sessionMember.userId,
      message: parsed.data.message
    });

    refreshBookingRequestSurfaces();
    return { ok: true, message: "Booking request rejected." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to reject booking request."
    };
  }
}

export async function deleteBookingRequestForSession(
  blockBookingRequestId: number
): Promise<BookingRequestActionResult> {
  try {
    const sessionMember = await requireSessionMember();
    await deleteBookingRequestForUser({
      blockBookingRequestId,
      actorUserId: sessionMember.userId
    });

    refreshBookingRequestSurfaces();
    return { ok: true, message: "Booking request archived." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to archive booking request."
    };
  }
}
