"use server";

import { query } from "@acme/db";

import {
  blockBookingRequestSchema,
  tutorMessageSchema
} from "@/lib/member/public-tutor-schema";
import { getUserSubjectsForMember } from "@/lib/member/subject-data";
import { getSessionMemberContext } from "@/lib/member/session-member";

type PublicTutorActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

function isParentOrStudentAccountType(accountType: string | null): boolean {
  const normalized = accountType?.trim().toUpperCase();
  return normalized === "P" || normalized === "S";
}

async function requireParentOrStudentSession(): Promise<{ userId: number; accountType: string | null }> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  if (!isParentOrStudentAccountType(sessionMember.accountType)) {
    throw new Error("Parent or student access is required.");
  }

  return sessionMember;
}

export async function sendTutorMessageForSession(
  tutorUserId: number,
  input: unknown
): Promise<PublicTutorActionResult> {
  try {
    const sessionMember = await requireParentOrStudentSession();
    if (sessionMember.userId === tutorUserId) {
      return { ok: false, message: "You cannot message your own tutor profile." };
    }

    const parsed = tutorMessageSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid message." };
    }

    await query("CALL spCreateTutorMessage(?, ?, ?, ?)", [
      tutorUserId,
      sessionMember.userId,
      sessionMember.userId,
      parsed.data.message
    ]);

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

export async function createBlockBookingRequestForSession(
  tutorUserId: number,
  input: unknown
): Promise<PublicTutorActionResult> {
  try {
    const sessionMember = await requireParentOrStudentSession();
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

    await query("CALL spCreateBlockBookingRequest(?, ?, ?, ?, ?, ?, ?, ?, ?)", [
      tutorUserId,
      sessionMember.userId,
      0,
      parsed.data.subjectId ?? 0,
      parsed.data.subLevelId ?? 0,
      parsed.data.lessonsRequested,
      parsed.data.lessonDurationMinutes,
      parsed.data.preferredStartDate,
      parsed.data.note
    ]);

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
