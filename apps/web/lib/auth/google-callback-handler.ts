import { NextRequest, NextResponse } from "next/server";

import {
  appendSetCookieHeaders,
  buildAbsoluteAuthUrl,
  buildGoogleErrorSignInRoute,
  buildGoogleRegistrationRoute,
  createPendingGoogleSignupToken,
  exchangeGoogleAuthorizationCode,
  getCookieOptions,
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_PENDING_SIGNUP_COOKIE,
  GOOGLE_PENDING_SIGNUP_MAX_AGE_SECONDS,
  signInWithBetterAuthGoogleIdToken,
  verifyGoogleIdToken,
  verifyGoogleOAuthStateToken
} from "@/lib/auth/google-auth-flow";
import { buildSignInRoute } from "@/lib/auth-routes";

function clearOauthStateCookie(response: NextResponse) {
  response.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, "", getCookieOptions(0));
}

function clearPendingGoogleCookie(response: NextResponse) {
  response.cookies.set(GOOGLE_PENDING_SIGNUP_COOKIE, "", getCookieOptions(0));
}

export async function handleGoogleOAuthCallback(request: NextRequest) {
  const error = request.nextUrl.searchParams.get("error");
  const code = request.nextUrl.searchParams.get("code");
  const stateToken = request.nextUrl.searchParams.get("state");
  const nonceCookie = request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value ?? null;

  try {
    if (error || !code || !stateToken || !nonceCookie) {
      throw new Error("Unable to verify your Google sign-in.");
    }

    const state = await verifyGoogleOAuthStateToken(stateToken);
    if (state.nonce !== nonceCookie) {
      throw new Error("Google sign-in could not be verified.");
    }

    const tokenResponse = await exchangeGoogleAuthorizationCode(code);
    if (!tokenResponse.id_token) {
      throw new Error("Google did not return an ID token.");
    }

    const verifiedGoogleUser = await verifyGoogleIdToken(tokenResponse.id_token);
    const redirectTo = state.redirectTo;

    if (state.mode === "signin") {
      const result = await signInWithBetterAuthGoogleIdToken({
        idToken: verifiedGoogleUser.idToken,
        requestSignUp: false,
        redirectTo
      });

      if (result.status === "success") {
        const response = NextResponse.redirect(buildAbsoluteAuthUrl(redirectTo));
        clearOauthStateCookie(response);
        clearPendingGoogleCookie(response);
        appendSetCookieHeaders(response, result.response);
        return response;
      }

      if (result.status === "signup-disabled") {
        const pendingToken = await createPendingGoogleSignupToken({
          ...verifiedGoogleUser,
          redirectTo
        });

        const response = NextResponse.redirect(
          buildAbsoluteAuthUrl(buildGoogleRegistrationRoute(redirectTo))
        );
        clearOauthStateCookie(response);
        response.cookies.set(
          GOOGLE_PENDING_SIGNUP_COOKIE,
          pendingToken,
          getCookieOptions(GOOGLE_PENDING_SIGNUP_MAX_AGE_SECONDS)
        );
        return response;
      }

      const response = NextResponse.redirect(
        buildAbsoluteAuthUrl(buildGoogleErrorSignInRoute("linking", redirectTo))
      );
      clearOauthStateCookie(response);
      return response;
    }

    const existingUserAttempt = await signInWithBetterAuthGoogleIdToken({
      idToken: verifiedGoogleUser.idToken,
      requestSignUp: false,
      redirectTo
    });

    if (existingUserAttempt.status === "success") {
      const response = NextResponse.redirect(buildAbsoluteAuthUrl(redirectTo));
      clearOauthStateCookie(response);
      clearPendingGoogleCookie(response);
      appendSetCookieHeaders(response, existingUserAttempt.response);
      return response;
    }

    if (existingUserAttempt.status === "error") {
      const response = NextResponse.redirect(
        buildAbsoluteAuthUrl(buildGoogleErrorSignInRoute("linking", redirectTo))
      );
      clearOauthStateCookie(response);
      return response;
    }

    if (!state.signup) {
      const response = NextResponse.redirect(
        buildAbsoluteAuthUrl(buildGoogleRegistrationRoute(redirectTo, true))
      );
      clearOauthStateCookie(response);
      return response;
    }

    const signupAttempt = await signInWithBetterAuthGoogleIdToken({
      idToken: verifiedGoogleUser.idToken,
      requestSignUp: true,
      redirectTo
    });

    if (signupAttempt.status !== "success") {
      const response = NextResponse.redirect(
        buildAbsoluteAuthUrl(buildSignInRoute(null, { googleError: "failed" }))
      );
      clearOauthStateCookie(response);
      return response;
    }

    const completeUrl = buildAbsoluteAuthUrl("/auth/oauth-complete");
    completeUrl.searchParams.set("signup", state.signup);
    if (redirectTo) {
      completeUrl.searchParams.set("redirectTo", redirectTo);
    }

    const response = NextResponse.redirect(completeUrl);
    clearOauthStateCookie(response);
    clearPendingGoogleCookie(response);
    appendSetCookieHeaders(response, signupAttempt.response);
    return response;
  } catch {
    const response = NextResponse.redirect(
      buildAbsoluteAuthUrl(buildSignInRoute(null, { googleError: "failed" }))
    );
    clearOauthStateCookie(response);
    return response;
  }
}
