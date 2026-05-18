import { NextResponse } from "next/server";

import { createEmailPasswordSignup } from "@/app/auth/sign-up/actions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type EmailPasswordSignupRequest = {
  values?: unknown;
  callbackURL?: unknown;
};

export async function POST(request: Request) {
  let payload: EmailPasswordSignupRequest;

  try {
    payload = (await request.json()) as EmailPasswordSignupRequest;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid signup request." },
      { status: 400 }
    );
  }

  const result = await createEmailPasswordSignup(payload.values, payload.callbackURL);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
