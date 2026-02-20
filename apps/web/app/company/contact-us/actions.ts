"use server";

import "server-only";

import { headers } from "next/headers";

import { execute, query, type DbRow } from "@acme/db";
import { auth } from "@/lib/auth";
import { contactUsSchema, type ContactUsInput } from "@/lib/contact-us-schema";

type ContactUserIdRow = DbRow & {
  userId: number;
};

export type SubmitContactUsResult =
  | { ok: true }
  | { ok: false; error: string };

function normalizeSessionUserId(rawUserId: unknown): number | null {
  if (typeof rawUserId === "number" && Number.isInteger(rawUserId) && rawUserId > 0) {
    return rawUserId;
  }

  if (typeof rawUserId === "string") {
    const parsed = Number.parseInt(rawUserId, 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

async function resolveSignedInUserId(): Promise<number | null> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return null;
  }

  const sessionUser = session.user as {
    id?: string;
    userId?: number | string | null;
  };

  const fromSession = normalizeSessionUserId(sessionUser.userId);
  if (fromSession !== null) {
    return fromSession;
  }

  if (!sessionUser.id) {
    return null;
  }

  const rows = await query<ContactUserIdRow>(
    "SELECT userId FROM user WHERE id = ? LIMIT 1",
    [sessionUser.id]
  );

  if (rows.length === 0) {
    return null;
  }

  return normalizeSessionUserId(rows[0].userId);
}

export async function submitContactUs(
  rawInput: unknown
): Promise<SubmitContactUsResult> {
  const parsed = contactUsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Please check the form fields and try again." };
  }

  const input: ContactUsInput = parsed.data;

  try {
    const userId = await resolveSignedInUserId();

    await execute(
      `
        INSERT INTO contact_us (userId, name, email, message)
        VALUES (?, ?, ?, ?)
      `,
      [userId, input.name.trim(), input.email.trim().toLowerCase(), input.message.trim()]
    );

    return { ok: true };
  } catch (error) {
    console.error("[contact-us] failed to submit message", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
