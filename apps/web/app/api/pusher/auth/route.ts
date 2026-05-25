import { NextResponse } from "next/server";

import { getSessionMemberContext } from "@/lib/member/session-member";
import { authorizeRealtimeChannel } from "@/lib/realtime/server";
import { getUserNotificationsChannelName } from "@/lib/realtime/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readAuthRequestBody(request: Request): Promise<{
  socketId: string;
  channelName: string;
}> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as {
      socket_id?: unknown;
      socketId?: unknown;
      channel_name?: unknown;
      channelName?: unknown;
    } | null;

    return {
      socketId:
        typeof body?.socket_id === "string"
          ? body.socket_id
          : typeof body?.socketId === "string"
            ? body.socketId
            : "",
      channelName:
        typeof body?.channel_name === "string"
          ? body.channel_name
          : typeof body?.channelName === "string"
            ? body.channelName
            : ""
    };
  }

  const formData = await request.formData().catch(() => null);

  return {
    socketId: typeof formData?.get("socket_id") === "string"
      ? String(formData.get("socket_id"))
      : "",
    channelName: typeof formData?.get("channel_name") === "string"
      ? String(formData.get("channel_name"))
      : ""
  };
}

export async function POST(request: Request) {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }

  const { socketId, channelName } = await readAuthRequestBody(request);
  const expectedChannelName = getUserNotificationsChannelName(sessionMember.userId);

  if (!socketId || channelName !== expectedChannelName) {
    return NextResponse.json({ error: "Forbidden channel." }, { status: 403 });
  }

  const authResponse = authorizeRealtimeChannel(socketId, channelName);
  if (!authResponse) {
    return NextResponse.json(
      { error: "Realtime is not configured." },
      { status: 503 }
    );
  }

  return NextResponse.json(authResponse, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, no-cache, max-age=0, must-revalidate"
    }
  });
}
