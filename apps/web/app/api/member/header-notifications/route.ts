import { NextResponse } from "next/server";

import { getHeaderNotificationsData } from "@/lib/header-notifications/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }

  const data = await getHeaderNotificationsData(sessionMember.userId);

  return NextResponse.json(data, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate"
    }
  });
}
