"use server";

import { headers } from "next/headers";

import { execute } from "@acme/db";
import { auth } from "@/lib/auth";

type CompleteOAuthSignupInput = {
  accountType: "P" | "S" | "T";
  agreedAccountChecks: boolean;
};

export async function completeOAuthSignup(input: CompleteOAuthSignupInput): Promise<void> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    throw new Error("Not authenticated");
  }

  await execute(
    "UPDATE user SET accountType = ?, agreedAccountChecks = ?, updatedAt = CURRENT_TIMESTAMP(3) WHERE id = ?",
    [input.accountType, input.agreedAccountChecks ? 1 : 0, session.user.id]
  );
}