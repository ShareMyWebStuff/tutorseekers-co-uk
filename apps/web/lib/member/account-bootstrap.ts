import "server-only";

import { execute, query, type DbRow } from "@acme/db";

type UserIdRow = DbRow & {
  userId: number | string | null;
};

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

async function resolveNumericUserIdByAuthId(authUserId: string): Promise<number> {
  const rows = await query<UserIdRow>("SELECT userId FROM `user` WHERE id = ? LIMIT 1", [authUserId]);
  const userId = toPositiveInteger(rows[0]?.userId);

  if (!userId) {
    throw new Error("Unable to resolve numeric userId for account bootstrap.");
  }

  return userId;
}

export async function ensureBootstrapRowsForUserId(userId: number): Promise<void> {
  await execute(
    `
      INSERT INTO messages_unseen (
        user_grp_id,
        user_acc,
        no_messages,
        no_profile_visits,
        no_favourites,
        reload_profile
      ) VALUES (?, true, 0, 0, 0, false)
      ON DUPLICATE KEY UPDATE user_grp_id = VALUES(user_grp_id)
    `,
    [userId]
  );

  await execute(
    `
      INSERT INTO user_verifications (
        userId,
        outstanding,
        profilePhoto,
        profileVideo,
        photo_vs_photo_id,
        photo,
        photoId,
        addressId,
        dbs,
        reference,
        groupName,
        addSubject,
        profileTitle,
        about,
        qualCert
      ) VALUES (?, false, false, false, false, false, false, false, false, false, false, false, false, false, false)
      ON DUPLICATE KEY UPDATE userId = VALUES(userId)
    `,
    [userId]
  );

  await execute(
    `
      INSERT INTO user_account_verification_status (
        userId,
        validatedMobile,
        verified,
        idVerified,
        photoVerified,
        idPhotoVerified,
        addrVerified,
        dbsVerified,
        refsVerified
      ) VALUES (?, false, false, false, false, false, false, false, false)
      ON DUPLICATE KEY UPDATE userId = VALUES(userId)
    `,
    [userId]
  );
}

export async function ensureBootstrapRowsForAuthUserId(authUserId: string): Promise<void> {
  const userId = await resolveNumericUserIdByAuthId(authUserId);
  await ensureBootstrapRowsForUserId(userId);
}
