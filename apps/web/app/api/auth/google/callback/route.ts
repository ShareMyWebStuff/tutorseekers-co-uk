import { NextRequest } from "next/server";

import { handleGoogleOAuthCallback } from "@/lib/auth/google-callback-handler";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return handleGoogleOAuthCallback(request);
}
