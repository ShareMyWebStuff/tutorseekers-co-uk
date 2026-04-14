import "server-only";

import { getPool } from "@acme/db";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import { getAuthEnv } from "@/lib/auth-env";
import {
  sendChangeEmailConfirmationEmail,
  sendPasswordResetConfirmationEmail,
  sendResetPasswordEmail,
  sendVerifyEmail,
  sendWelcomeEmail
} from "@/lib/email/auth-email";
import { ensureBootstrapRowsForAuthUserId } from "@/lib/member/account-bootstrap";

const env = getAuthEnv();

async function lookupVerifiedUserAccountType(authId: string): Promise<string | null> {
  const [rows] = await getPool().query("SELECT accountType FROM user WHERE id = ? LIMIT 1", [authId]);
  const firstRow = Array.isArray(rows) ? rows[0] : null;
  const accountType = firstRow && typeof firstRow === "object" ? Reflect.get(firstRow, "accountType") : null;

  return typeof accountType === "string" && accountType.trim().length > 0
    ? accountType.trim().toUpperCase()
    : null;
}

function isChangeEmailVerificationRequest(request: Request | undefined): boolean {
  if (!request) {
    return false;
  }

  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return false;
  }

  const payload = token.split(".")[1];
  if (!payload) {
    return false;
  }

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as {
      requestType?: unknown;
      updateTo?: unknown;
    };

    return (
      typeof decoded.updateTo === "string" ||
      (typeof decoded.requestType === "string" && decoded.requestType.startsWith("change-email"))
    );
  } catch {
    return false;
  }
}

export const auth = betterAuth({
  appName: "TutorSeekers",
  baseURL: env.baseURL,
  secret: env.secret,
  database: getPool(),
  trustedOrigins: [env.baseURL],
  user: {
    additionalFields: {
      userId: {
        type: "number",
        input: false
      },
      accountType: {
        type: "string",
        input: true,
        required: false,
        defaultValue: " "
      },
      agreedAccountChecks: {
        type: "boolean",
        input: true,
        required: false,
        defaultValue: false
      }
    },
    changeEmail: {
      enabled: true,
      sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
        void sendChangeEmailConfirmationEmail({
          to: user.email,
          userName: user.name,
          newEmail,
          confirmUrl: url
        });
      }
    }
  },
  socialProviders: {
    google: {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
      disableImplicitSignUp: true
    }
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      void sendResetPasswordEmail({
        to: user.email,
        userName: user.name,
        resetUrl: url
      });
    },
    onPasswordReset: async ({ user }) => {
      void sendPasswordResetConfirmationEmail({
        to: user.email,
        userName: user.name
      });
    }
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      void sendVerifyEmail({
        to: user.email,
        userName: user.name,
        verificationUrl: url
      });
    },
    afterEmailVerification: async (user, request) => {
      if (isChangeEmailVerificationRequest(request)) {
        return;
      }

      const accountType = await lookupVerifiedUserAccountType(user.id).catch(() => null);

      void sendWelcomeEmail({
        to: user.email,
        userName: user.name,
        accountType
      });
    }
  },
  advanced: {
    cookiePrefix: env.cookiePrefix,
    useSecureCookies: env.cookieSecure,
    defaultCookieAttributes: {
      path: "/",
      sameSite: env.cookieSameSite,
      secure: env.cookieSecure,
      httpOnly: true,
      domain: env.cookieDomain
    },
    cookies: {
      session_token: {
        name: env.sessionCookieName,
        attributes: {
          path: "/",
          sameSite: env.cookieSameSite,
          secure: env.cookieSecure,
          httpOnly: true,
          domain: env.cookieDomain
        }
      },
      session_data: {
        name: env.sessionDataCookieName,
        attributes: {
          path: "/",
          sameSite: env.cookieSameSite,
          secure: env.cookieSecure,
          httpOnly: true,
          domain: env.cookieDomain
        }
      }
    }
  },
  plugins: [nextCookies()],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await ensureBootstrapRowsForAuthUserId(user.id);
        }
      }
    }
  }
});
