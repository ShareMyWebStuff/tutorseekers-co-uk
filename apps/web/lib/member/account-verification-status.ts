import "server-only";

import { execute } from "@acme/db";

export async function syncTutorAccountVerifiedFlag(userId: number): Promise<void> {
  await execute(
    `
      UPDATE user_account_verification_status
      SET verified = CASE
        WHEN idPhotoVerified = true
          AND addrVerified = true
          AND refsVerified = true
        THEN true
        ELSE false
      END
      WHERE userId = ?
    `,
    [userId]
  );
}
