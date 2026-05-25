import { NextResponse } from "next/server";

import { getMailInboxPageData } from "@/lib/mail/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function parseThreadId(rawThreadId: string | null): number | null {
  if (!rawThreadId || !/^\d+$/.test(rawThreadId)) {
    return null;
  }

  const parsed = Number.parseInt(rawThreadId, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function GET(request: Request) {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }

  const selectedThreadId = parseThreadId(new URL(request.url).searchParams.get("thread"));
  const data = await getMailInboxPageData(sessionMember.userId, selectedThreadId);

  return NextResponse.json(data, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate"
    }
  });
}
