import { NextResponse } from "next/server";

import { getHeaderNotificationsData } from "@/lib/header-notifications/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    return NextResponse.json(
      {
        isSignedIn: false,
        userId: null,
        notifications: null
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate"
        }
      }
    );
  }

  const notifications = await getHeaderNotificationsData(sessionMember.userId).catch(() => null);

  return NextResponse.json(
    {
      isSignedIn: true,
      userId: sessionMember.userId,
      notifications
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate"
      }
    }
  );
}
