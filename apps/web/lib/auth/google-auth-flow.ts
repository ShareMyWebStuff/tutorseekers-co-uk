import "server-only";

import { randomUUID } from "node:crypto";

import {
  createRemoteJWKSet,
  decodeProtectedHeader,
  jwtVerify,
  SignJWT,
  type JWTPayload
} from "jose";
import { NextResponse } from "next/server";

import { getAuthEnv } from "@/lib/auth-env";
import { buildSignInRoute, buildSignUpRoute, resolvePostLoginRedirectPath } from "@/lib/auth-routes";

export const GOOGLE_OAUTH_STATE_COOKIE = "tutorseekers_google_oauth_state";
export const GOOGLE_PENDING_SIGNUP_COOKIE = "tutorseekers_google_pending_signup";
export const GOOGLE_OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;
export const GOOGLE_PENDING_SIGNUP_MAX_AGE_SECONDS = 30 * 60;

const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export type GoogleOAuthMode = "signin" | "signup";

export type GoogleOAuthError = "linking" | "failed";

export type GoogleOAuthState = {
  mode: GoogleOAuthMode;
  nonce: string;
  redirectTo: string;
  signup?: string | null;
};

export type PendingGoogleSignup = {
  email: string;
  name: string | null;
  givenName: string | null;
  familyName: string | null;
  picture: string | null;
  subject: string;
  idToken: string;
  redirectTo: string;
};

type GoogleIdTokenClaims = JWTPayload & {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
};

type GoogleTokenResponse = {
  id_token?: string;
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

type BetterAuthGoogleResult =
  | {
      status: "success";
      response: Response;
    }
  | {
      status: "signup-disabled";
      message: string;
    }
  | {
      status: "error";
      message: string;
    };

function getSigningKey(): Uint8Array {
  return new TextEncoder().encode(getAuthEnv().secret);
}

function isSecureCookie(): boolean {
  return process.env.NODE_ENV === "production" || getAuthEnv().baseURL.startsWith("https://");
}

function normalizeSignupPayload(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function getResponseSetCookies(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };

  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }

  const rawHeader = response.headers.get("set-cookie");
  return rawHeader ? [rawHeader] : [];
}

export function appendSetCookieHeaders(target: NextResponse, response: Response): void {
  for (const cookie of getResponseSetCookies(response)) {
    target.headers.append("set-cookie", cookie);
  }
}

export async function createGoogleOAuthStateToken(state: GoogleOAuthState): Promise<string> {
  return await new SignJWT({
    mode: state.mode,
    nonce: state.nonce,
    redirectTo: resolvePostLoginRedirectPath(state.redirectTo),
    signup: normalizeSignupPayload(state.signup)
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${GOOGLE_OAUTH_STATE_MAX_AGE_SECONDS}s`)
    .sign(getSigningKey());
}

export async function verifyGoogleOAuthStateToken(token: string): Promise<GoogleOAuthState> {
  const { payload } = await jwtVerify(token, getSigningKey(), {
    algorithms: ["HS256"]
  });

  const mode = payload.mode;
  const nonce = payload.nonce;
  const redirectTo = payload.redirectTo;
  const signup = payload.signup;

  if ((mode !== "signin" && mode !== "signup") || typeof nonce !== "string" || typeof redirectTo !== "string") {
    throw new Error("Invalid Google OAuth state.");
  }

  return {
    mode,
    nonce,
    redirectTo: resolvePostLoginRedirectPath(redirectTo),
    signup: typeof signup === "string" ? signup : null
  };
}

export async function createPendingGoogleSignupToken(state: PendingGoogleSignup): Promise<string> {
  return await new SignJWT({
    email: state.email,
    name: state.name,
    givenName: state.givenName,
    familyName: state.familyName,
    picture: state.picture,
    subject: state.subject,
    idToken: state.idToken,
    redirectTo: resolvePostLoginRedirectPath(state.redirectTo)
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${GOOGLE_PENDING_SIGNUP_MAX_AGE_SECONDS}s`)
    .sign(getSigningKey());
}

export async function verifyPendingGoogleSignupToken(token: string): Promise<PendingGoogleSignup> {
  const { payload } = await jwtVerify(token, getSigningKey(), {
    algorithms: ["HS256"]
  });

  if (
    typeof payload.email !== "string" ||
    typeof payload.subject !== "string" ||
    typeof payload.idToken !== "string" ||
    typeof payload.redirectTo !== "string"
  ) {
    throw new Error("Invalid Google signup state.");
  }

  return {
    email: payload.email,
    name: typeof payload.name === "string" ? payload.name : null,
    givenName: typeof payload.givenName === "string" ? payload.givenName : null,
    familyName: typeof payload.familyName === "string" ? payload.familyName : null,
    picture: typeof payload.picture === "string" ? payload.picture : null,
    subject: payload.subject,
    idToken: payload.idToken,
    redirectTo: resolvePostLoginRedirectPath(payload.redirectTo)
  };
}

export function createGoogleOauthNonce(): string {
  return randomUUID();
}

export function getGoogleRedirectUri(): string {
  return `${getAuthEnv().baseURL}/api/auth/callback/google`;
}

export function buildAbsoluteAuthUrl(path: string): URL {
  return new URL(path, getAuthEnv().baseURL);
}

export function buildGoogleAuthorizationUrl(stateToken: string): string {
  const authEnv = getAuthEnv();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");

  url.searchParams.set("client_id", authEnv.googleClientId);
  url.searchParams.set("redirect_uri", getGoogleRedirectUri());
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", stateToken);
  url.searchParams.set("prompt", "select_account");

  return url.toString();
}

export async function exchangeGoogleAuthorizationCode(code: string): Promise<GoogleTokenResponse> {
  const authEnv = getAuthEnv();
  const body = new URLSearchParams({
    code,
    client_id: authEnv.googleClientId,
    client_secret: authEnv.googleClientSecret,
    redirect_uri: getGoogleRedirectUri(),
    grant_type: "authorization_code"
  });

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: body.toString(),
    cache: "no-store"
  });

  const payload = (await response.json()) as GoogleTokenResponse;
  if (!response.ok) {
    throw new Error(payload.error_description || payload.error || "Unable to complete Google sign in.");
  }

  return payload;
}

export async function verifyGoogleIdToken(idToken: string): Promise<PendingGoogleSignup> {
  const authEnv = getAuthEnv();
  const { alg } = decodeProtectedHeader(idToken);
  if (!alg) {
    throw new Error("Google did not return a valid ID token.");
  }

  const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
    algorithms: [alg],
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: authEnv.googleClientId,
    maxTokenAge: "1h"
  });

  const claims = payload as GoogleIdTokenClaims;

  if (!claims.sub || !claims.email || claims.email_verified !== true) {
    throw new Error("Google did not return a verified email address.");
  }

  return {
    email: claims.email.toLowerCase(),
    name: claims.name?.trim() || null,
    givenName: claims.given_name?.trim() || null,
    familyName: claims.family_name?.trim() || null,
    picture: claims.picture?.trim() || null,
    subject: claims.sub,
    idToken,
    redirectTo: "/auth/post-login"
  };
}

export async function signInWithBetterAuthGoogleIdToken(options: {
  idToken: string;
  requestSignUp: boolean;
  redirectTo?: string | null;
}): Promise<BetterAuthGoogleResult> {
  const authEnv = getAuthEnv();
  const response = await fetch(`${authEnv.baseURL}/api/auth/sign-in/social`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      provider: "google",
      callbackURL: `${authEnv.baseURL}${resolvePostLoginRedirectPath(options.redirectTo)}`,
      requestSignUp: options.requestSignUp,
      idToken: {
        token: options.idToken
      }
    }),
    cache: "no-store"
  });

  if (response.ok) {
    return {
      status: "success",
      response
    };
  }

  const payload = (await response.json().catch(() => null)) as { message?: string } | null;
  const message = payload?.message?.trim() || "Unable to continue with Google.";

  if (message.toLowerCase() === "signup disabled") {
    return {
      status: "signup-disabled",
      message
    };
  }

  return {
    status: "error",
    message
  };
}

export function buildGoogleErrorSignInRoute(error: GoogleOAuthError, redirectTo?: string | null): string {
  return buildSignInRoute(redirectTo, { googleError: error });
}

export function buildGoogleRegistrationRoute(redirectTo?: string | null, expired = false): string {
  return buildSignUpRoute({
    redirectTo,
    googleRegistrationRequired: !expired,
    googleExpired: expired
  });
}

export function getCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureCookie(),
    path: "/",
    maxAge
  };
}
