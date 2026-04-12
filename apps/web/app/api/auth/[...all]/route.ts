import { NextRequest } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";

import { handleGoogleOAuthCallback } from "@/lib/auth/google-callback-handler";
import { auth } from "@/lib/auth";

const authHandlers = toNextJsHandler(auth);

export async function GET(request: NextRequest) {
  if (request.nextUrl.pathname.endsWith("/api/auth/callback/google")) {
    return handleGoogleOAuthCallback(request);
  }

  return authHandlers.GET(request);
}

export const POST = authHandlers.POST;
