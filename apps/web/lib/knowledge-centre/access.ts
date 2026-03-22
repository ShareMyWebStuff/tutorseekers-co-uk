import "server-only";

import { query, type DbRow } from "@acme/db";

import { ACCOUNT_TYPE_STUDENT, ACCOUNT_TYPE_TUTOR } from "@/lib/member/account-type";
import { KNOWLEDGE_CENTRE_SERVICE_CODE } from "@/lib/knowledge-centre/constants";
import type { SessionMemberContext } from "@/lib/member/session-member";

type EntitlementRow = DbRow & {
  total?: unknown;
};

export function isKnowledgeCentreReviewer(sessionMember: SessionMemberContext | null): boolean {
  if (!sessionMember?.accountType) {
    return false;
  }

  const normalized = sessionMember.accountType.trim().toUpperCase();
  return normalized === ACCOUNT_TYPE_STUDENT || normalized === ACCOUNT_TYPE_TUTOR;
}

export async function hasKnowledgeCentreSubscriberAccess(
  userId: number | null | undefined
): Promise<boolean> {
  if (!userId) {
    return false;
  }

  const rows = await query<EntitlementRow>(
    `
      SELECT COUNT(*) AS total
      FROM user_service_entitlement
      WHERE userId = ?
        AND serviceCode = ?
        AND entitlementStatus = 'A'
        AND (startsAt IS NULL OR startsAt <= UTC_TIMESTAMP())
        AND (endsAt IS NULL OR endsAt >= UTC_TIMESTAMP())
    `,
    [userId, KNOWLEDGE_CENTRE_SERVICE_CODE]
  );

  const total = Number(rows[0]?.total ?? 0);
  return Number.isFinite(total) && total > 0;
}
