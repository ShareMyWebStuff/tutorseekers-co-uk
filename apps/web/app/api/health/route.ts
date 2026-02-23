import { NextResponse } from "next/server";

import { triggerStartupDbConnectivityProbe } from "@/lib/db/startup-probe";

export const runtime = "nodejs";

export async function GET() {
  const probeState = triggerStartupDbConnectivityProbe();

  return NextResponse.json(
    {
      ok: true,
      service: "web",
      dbProbeStatus: probeState.status,
      timestamp: new Date().toISOString()
    },
    { status: 200 }
  );
}
