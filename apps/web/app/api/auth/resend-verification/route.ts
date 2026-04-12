import { NextRequest, NextResponse } from "next/server";
import { createEmailVerificationToken } from "better-auth/api";
import { z } from "zod";

import { query, type DbRow } from "@acme/db";
import { buildSignInRoute } from "@/lib/auth-routes";
import { getAuthEnv } from "@/lib/auth-env";
import { sendVerifyEmail } from "@/lib/email/auth-email";

export const runtime = "nodejs";

const resendVerificationSchema = z.object({
  email: z.string().trim().email(),
  callbackURL: z.string().trim().url().optional()
});

type UserRow = DbRow & {
  email?: string | null;
  emailVerified?: boolean | number | null;
  name?: string | null;
};

function isEmailVerified(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

function resolveUserName(value: unknown): string {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return "there";
}

export async function POST(request: NextRequest) {
  try {
    const parsed = resendVerificationSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { status: "error", message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const [user] = await query<UserRow>(
      "SELECT email, emailVerified, name FROM `user` WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );

    if (user && isEmailVerified(user.emailVerified)) {
      return NextResponse.json({
        status: "already-verified",
        message: "Your account is already verified. Please sign in to continue.",
        redirectTo: buildSignInRoute(null, { alreadyVerified: true })
      });
    }

    if (user?.email) {
      const authEnv = getAuthEnv();
      const callbackURL =
        parsed.data.callbackURL?.trim() ||
        `${authEnv.baseURL}${buildSignInRoute(null, { verified: true })}`;
      const token = await createEmailVerificationToken(authEnv.secret, user.email);
      const verificationUrl = `${authEnv.baseURL}/verify-email?token=${token}&callbackURL=${encodeURIComponent(callbackURL)}`;

      await sendVerifyEmail({
        to: user.email,
        userName: resolveUserName(user.name),
        verificationUrl
      });
    }

    return NextResponse.json({ status: "sent" });
  } catch (error) {
    console.error("[api/auth/resend-verification] failed", error);
    return NextResponse.json(
      { status: "error", message: "Unable to send verification email." },
      { status: 500 }
    );
  }
}
