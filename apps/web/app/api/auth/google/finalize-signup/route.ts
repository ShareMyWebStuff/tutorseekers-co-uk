import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  appendSetCookieHeaders,
  getCookieOptions,
  GOOGLE_PENDING_SIGNUP_COOKIE,
  signInWithBetterAuthGoogleIdToken,
  verifyPendingGoogleSignupToken
} from "@/lib/auth/google-auth-flow";

export const runtime = "nodejs";

const finalizeSignupSchema = z.object({
  signup: z.string().trim().min(1)
});

function clearPendingGoogleCookie(response: NextResponse) {
  response.cookies.set(GOOGLE_PENDING_SIGNUP_COOKIE, "", getCookieOptions(0));
}

export async function POST(request: NextRequest) {
  try {
    const parsed = finalizeSignupSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Complete the registration details before finishing with Google." },
        { status: 400 }
      );
    }

    const pendingToken = request.cookies.get(GOOGLE_PENDING_SIGNUP_COOKIE)?.value ?? null;
    if (!pendingToken) {
      return NextResponse.json(
        { message: "Your Google verification has expired. Please continue with Google again." },
        { status: 401 }
      );
    }

    const pendingGoogleSignup = await verifyPendingGoogleSignupToken(pendingToken);

    const existingUserAttempt = await signInWithBetterAuthGoogleIdToken({
      idToken: pendingGoogleSignup.idToken,
      requestSignUp: false,
      redirectTo: pendingGoogleSignup.redirectTo
    });

    if (existingUserAttempt.status === "success") {
      const response = NextResponse.json({
        redirectTo: pendingGoogleSignup.redirectTo
      });
      clearPendingGoogleCookie(response);
      appendSetCookieHeaders(response, existingUserAttempt.response);
      return response;
    }

    if (existingUserAttempt.status === "error") {
      return NextResponse.json(
        { message: "We could not link this Google account. Please sign in with your existing method instead." },
        { status: 409 }
      );
    }

    const signupAttempt = await signInWithBetterAuthGoogleIdToken({
      idToken: pendingGoogleSignup.idToken,
      requestSignUp: true,
      redirectTo: pendingGoogleSignup.redirectTo
    });

    if (signupAttempt.status !== "success") {
      return NextResponse.json(
        { message: "Unable to finish creating your account with Google." },
        { status: 500 }
      );
    }

    const completeUrl = new URL("/auth/oauth-complete", request.url);
    completeUrl.searchParams.set("signup", parsed.data.signup);
    if (pendingGoogleSignup.redirectTo) {
      completeUrl.searchParams.set("redirectTo", pendingGoogleSignup.redirectTo);
    }

    const response = NextResponse.json({
      redirectTo: `${completeUrl.pathname}${completeUrl.search}`
    });
    clearPendingGoogleCookie(response);
    appendSetCookieHeaders(response, signupAttempt.response);
    return response;
  } catch {
    return NextResponse.json(
      { message: "Your Google verification has expired. Please continue with Google again." },
      { status: 401 }
    );
  }
}
