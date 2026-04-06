"use server";

import { revalidatePath } from "next/cache";

import { createBookingRequest } from "@/lib/member/booking-request-service";
import { getPublicTutorAvailabilityPanel } from "@/lib/member/public-tutor-profile-data";
import type { PublicTutorAvailabilityPanel } from "@/lib/member/public-tutor-profile-data";
import { sendMailMessageForUser } from "@/lib/mail/service";
import {
  blockBookingRequestSchema,
  tutorMessageSchema
} from "@/lib/member/public-tutor-schema";
import { getUserSubjectsForMember } from "@/lib/member/subject-data";
import { getSessionMemberContext } from "@/lib/member/session-member";

type PublicTutorActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

type PublicTutorAvailabilityActionResult =
  | { ok: true; availability: PublicTutorAvailabilityPanel }
  | { ok: false; message: string };

async function requireAuthenticatedSession(): Promise<{ userId: number; accountType: string | null }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  return sessionMember;
}

export async function sendTutorMessageForSession(
  tutorUserId: number,
  input: unknown
): Promise<PublicTutorActionResult> {
  try {
    const sessionMember = await requireAuthenticatedSession();
    if (sessionMember.userId === tutorUserId) {
      return { ok: false, message: "You cannot message your own tutor profile." };
    }

    const parsed = tutorMessageSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid message." };
    }

    await sendMailMessageForUser({
      senderUserId: sessionMember.userId,
      recipientId: tutorUserId,
      recipientKind: "user",
      message: parsed.data.message
    });

    revalidatePath("/member/messages");
    revalidatePath("/", "layout");

    return {
      ok: true,
      message: "Message sent to the tutor."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to send message."
    };
  }
}

export async function getPublicTutorAvailabilityForWeek(
  tutorUserId: number,
  selectedDate: string
): Promise<PublicTutorAvailabilityActionResult> {
  try {
    const availability = await getPublicTutorAvailabilityPanel(tutorUserId, selectedDate);
    if (!availability) {
      return {
        ok: false,
        message: "Tutor availability could not be loaded."
      };
    }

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

export async function createBlockBookingRequestForSession(
  tutorUserId: number,
  input: unknown
): Promise<PublicTutorActionResult> {
  try {
    const sessionMember = await requireAuthenticatedSession();
    if (sessionMember.userId === tutorUserId) {
      return {
        ok: false,
        message: "You cannot create a block booking for your own tutor profile."
      };
    }

    const parsed = blockBookingRequestSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid block booking request."
      };
    }

    const tutorSubjects = await getUserSubjectsForMember(tutorUserId);

    if (parsed.data.subjectId !== null) {
      const matchingSubject = tutorSubjects.filter(
        (subject) => subject.subjectId === parsed.data.subjectId
      );
      if (matchingSubject.length === 0) {
        return { ok: false, message: "Select a subject taught by this tutor." };
      }

      if (
        parsed.data.subLevelId !== null &&
        !matchingSubject.some((subject) => subject.subLevelId === parsed.data.subLevelId)
      ) {
        return { ok: false, message: "Select a level taught by this tutor." };
      }
    }

    await createBookingRequest({
      tutorUserId,
      requesterUserId: sessionMember.userId,
      studentUserId: null,
      subjectId: parsed.data.subjectId,
      subLevelId: parsed.data.subLevelId,
      lessonsRequested: parsed.data.lessonsRequested,
      lessonDurationMinutes: parsed.data.lessonDurationMinutes,
      preferredStartDate: parsed.data.preferredStartDate,
      preferredEndDate: parsed.data.preferredEndDate,
      noEndDate: parsed.data.noEndDate,
      weekdays: parsed.data.weekdays,
      preferredStartTimeLocal: parsed.data.preferredStartTimeLocal,
      preferredEndTimeLocal: parsed.data.preferredEndTimeLocal,
      repeatEveryWeeks: parsed.data.repeatEveryWeeks,
      repeatUnit: parsed.data.weekdays.length > 0 ? "weeks" : null,
      lessonLocation: parsed.data.lessonLocation,
      message: parsed.data.note
    });

    revalidatePath("/member/requests");
    revalidatePath("/member/schedule");
    revalidatePath("/", "layout");

    return {
      ok: true,
      message: "Block booking request sent to the tutor."
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to create block booking request."
    };
  }
}
