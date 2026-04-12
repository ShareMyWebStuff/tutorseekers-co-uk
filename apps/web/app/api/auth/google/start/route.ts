import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  buildAbsoluteAuthUrl,
  buildGoogleAuthorizationUrl,
  createGoogleOauthNonce,
  createGoogleOAuthStateToken,
  getCookieOptions,
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_OAUTH_STATE_MAX_AGE_SECONDS,
  type GoogleOAuthMode
} from "@/lib/auth/google-auth-flow";
import { buildSignInRoute, buildSignUpRoute, resolvePostLoginRedirectPath } from "@/lib/auth-routes";

export const runtime = "nodejs";

const googleStartSchema = z.object({
  mode: z.enum(["signin", "signup"]),
  redirectTo: z.string().optional(),
  signup: z.string().optional()
});

export async function GET(request: NextRequest) {
  const parsed = googleStartSchema.safeParse({
    mode: request.nextUrl.searchParams.get("mode"),
    redirectTo: request.nextUrl.searchParams.get("redirectTo") || undefined,
    signup: request.nextUrl.searchParams.get("signup") || undefined
  });

  if (!parsed.success) {
    return NextResponse.redirect(buildAbsoluteAuthUrl(buildSignInRoute()));
  }

  const mode = parsed.data.mode as GoogleOAuthMode;
  const redirectTo = resolvePostLoginRedirectPath(parsed.data.redirectTo);
  const signup = parsed.data.signup?.trim() || null;

  if (mode === "signup" && !signup) {
    return NextResponse.redirect(buildAbsoluteAuthUrl(buildSignUpRoute({ redirectTo })));
  }

  const nonce = createGoogleOauthNonce();
  const stateToken = await createGoogleOAuthStateToken({
    mode,
    nonce,
    redirectTo,
    signup
  });

  const response = NextResponse.redirect(buildGoogleAuthorizationUrl(stateToken));
  response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, nonce, getCookieOptions(GOOGLE_OAUTH_STATE_MAX_AGE_SECONDS));
  return response;
}
