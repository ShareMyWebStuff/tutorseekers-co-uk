import "server-only";

import { getPool } from "@acme/db";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

import { getAuthEnv } from "@/lib/auth-env";
import {
  sendPasswordResetConfirmationEmail,
  sendResetPasswordEmail,
  sendVerifyEmail,
  sendWelcomeEmail
} from "@/lib/email/auth-email";
import { ensureBootstrapRowsForAuthUserId } from "@/lib/member/account-bootstrap";

const env = getAuthEnv();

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
    }
  },
  socialProviders: {
    google: {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret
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
    afterEmailVerification: async (user) => {
      void sendWelcomeEmail({
        to: user.email,
        userName: user.name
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
