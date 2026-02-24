import "server-only";

import { headers } from "next/headers";

import { query, type DbRow } from "@acme/db";
import { auth } from "@/lib/auth";

type SessionUser = {
  id?: string | null;
  userId?: number | string | null;
  accountType?: string | null;
};

type UserIdentityRow = DbRow & {
  userId: number | string | null;
  accountType: string | null;
};

export type SessionMemberContext = {
  authUserId: string | null;
  userId: number;
  accountType: string | null;
};

function normalizeNumericUserId(rawUserId: unknown): number | null {
  if (typeof rawUserId === "number" && Number.isInteger(rawUserId) && rawUserId > 0) {
    return rawUserId;
  }

  if (typeof rawUserId === "string") {
    const trimmed = rawUserId.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }

    const parsed = Number.parseInt(trimmed, 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
}

function normalizeAccountType(accountType: unknown): string | null {
  if (typeof accountType !== "string") {
    return null;
  }

  const normalized = accountType.trim().toUpperCase();
  return normalized.length > 0 ? normalized : null;
}

async function lookupUserIdentityByAuthId(
  authUserId: string
): Promise<{ userId: number | null; accountType: string | null } | null> {
  const rows = await query<UserIdentityRow>(
    "SELECT userId, accountType FROM user WHERE id = ? LIMIT 1",
    [authUserId]
  );

  if (rows.length === 0) {
    return null;
  }

  return {
    userId: normalizeNumericUserId(rows[0].userId),
    accountType: normalizeAccountType(rows[0].accountType)
  };
}

export async function getSessionMemberContext(): Promise<SessionMemberContext | null> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    return null;
  }

  const sessionUser = session.user as SessionUser;

  const authUserId =
    typeof sessionUser.id === "string" && sessionUser.id.trim().length > 0
      ? sessionUser.id
      : null;

  const sessionUserId = normalizeNumericUserId(sessionUser.userId);
  const sessionAccountType = normalizeAccountType(sessionUser.accountType);

  if (sessionUserId !== null && sessionAccountType !== null) {
    return {
      authUserId,
      userId: sessionUserId,
      accountType: sessionAccountType
    };
  }

  if (!authUserId) {
    if (sessionUserId === null) {
      return null;
    }

    return {
      authUserId: null,
      userId: sessionUserId,
      accountType: sessionAccountType
    };
  }

  const dbIdentity = await lookupUserIdentityByAuthId(authUserId);
  if (!dbIdentity) {
    if (sessionUserId === null) {
      return null;
    }

    return {
      authUserId,
      userId: sessionUserId,
      accountType: sessionAccountType
    };
  }

  const resolvedUserId = sessionUserId ?? dbIdentity.userId;
  if (resolvedUserId === null) {
    return null;
  }

  return {
    authUserId,
    userId: resolvedUserId,
    accountType: sessionAccountType ?? dbIdentity.accountType
  };
}

