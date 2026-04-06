"use server";

import { revalidatePath } from "next/cache";

import { getSessionMemberContext } from "@/lib/member/session-member";
import {
  createMailGroupSchema,
  deleteMailMessageSchema,
  deleteMailThreadSchema,
  searchMailUsersSchema,
  sendMailMessageSchema
} from "@/lib/mail/schema";
import {
  createMailGroupForUser,
  deleteMailMessageForUser,
  deleteMailThreadForUser,
  searchMailUsersForUser,
  sendMailMessageForUser
} from "@/lib/mail/service";
import type { MailActionResult, MailUserOption } from "@/lib/mail/types";

async function requireSessionUserId(): Promise<number> {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    throw new Error("You must be signed in.");
  }

  return sessionMember.userId;
}

function refreshMailSurfaces(): void {
  revalidatePath("/member/messages");
  revalidatePath("/", "layout");
}

export async function searchMailUsersForSession(input: unknown): Promise<MailUserOption[]> {
  const userId = await requireSessionUserId();
  const parsed = searchMailUsersSchema.safeParse(input);
  if (!parsed.success) {
    return [];
  }

  return searchMailUsersForUser(userId, parsed.data.search);
}

export async function sendMailMessageForSession(input: unknown): Promise<MailActionResult> {
  try {
    const userId = await requireSessionUserId();
    const parsed = sendMailMessageSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid message." };
    }

    const result = await sendMailMessageForUser({
      senderUserId: userId,
      message: parsed.data.message,
      recipientId: parsed.data.recipientId ?? null,
      recipientKind: parsed.data.recipientKind ?? null,
      threadId: parsed.data.threadId ?? null
    });

    refreshMailSurfaces();
    return { ok: true, message: result.message, threadId: result.threadId };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to send message."
    };
  }
}

export async function deleteMailMessageForSession(input: unknown): Promise<MailActionResult> {
  try {
    const userId = await requireSessionUserId();
    const parsed = deleteMailMessageSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid message." };
    }

    await deleteMailMessageForUser(userId, parsed.data.msgId);
    refreshMailSurfaces();
    return { ok: true, message: "Message deleted." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete message."
    };
  }
}

export async function deleteMailThreadForSession(input: unknown): Promise<MailActionResult> {
  try {
    const userId = await requireSessionUserId();
    const parsed = deleteMailThreadSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid conversation." };
    }

    await deleteMailThreadForUser(userId, parsed.data.threadId);
    refreshMailSurfaces();
    return { ok: true, message: "Conversation deleted." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to delete conversation."
    };
  }
}

export async function createMailGroupForSession(input: unknown): Promise<MailActionResult> {
  try {
    const userId = await requireSessionUserId();
    const parsed = createMailGroupSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid group." };
    }

    const result = await createMailGroupForUser({
      ownerUserId: userId,
      groupName: parsed.data.groupName,
      memberUserIds: parsed.data.memberUserIds
    });

    refreshMailSurfaces();
    return { ok: true, message: result.message, groupId: result.groupId };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Unable to create group."
    };
  }
}
