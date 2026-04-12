import "server-only";

import { query, type DbRow } from "@acme/db";

import type { SessionMemberContext } from "@/lib/member/session-member";

type UserEmailRow = DbRow & {
  email?: unknown;
  emailVerified?: unknown;
};

type CountRow = DbRow & {
  totalCount?: unknown;
};

type AccountRow = DbRow & {
  providerId?: unknown;
  password?: unknown;
};

export type MemberAccountSettings = {
  email: string;
  emailVerified: boolean;
  hasCredentialAccount: boolean;
  createdWithGoogle: boolean;
};

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true" || normalized === "y";
  }

  return false;
}

function toPositiveInteger(value: unknown): number {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return Number.parseInt(value.trim(), 10);
  }

  return 0;
}

export async function getMemberAccountSettings(
  sessionMember: SessionMemberContext
): Promise<MemberAccountSettings | null> {
  const userRows = await query<UserEmailRow>(
    `
      SELECT email, emailVerified
      FROM user
      WHERE userId = ?
      LIMIT 1
    `,
    [sessionMember.userId]
  );

  const email = toText(userRows[0]?.email);
  if (!email) {
    return null;
  }

  let hasCredentialAccount = false;
  let createdWithGoogle = false;

  if (sessionMember.authUserId) {
    const accountRows = await query<AccountRow>(
      `
        SELECT providerId, password
        FROM account
        WHERE userId = ?
        ORDER BY createdAt ASC, id ASC
      `,
      [sessionMember.authUserId]
    );

    hasCredentialAccount = accountRows.some((row) => {
      const providerId = toText(row.providerId).toLowerCase();
      return providerId === "credential" && toText(row.password).length > 0;
    });

    createdWithGoogle = toText(accountRows[0]?.providerId).toLowerCase() === "google";
  }

  return {
    email,
    emailVerified: toBoolean(userRows[0]?.emailVerified),
    hasCredentialAccount,
    createdWithGoogle
  };
}
