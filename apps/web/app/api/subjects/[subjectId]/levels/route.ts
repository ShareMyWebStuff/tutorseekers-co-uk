import { NextResponse } from "next/server";

import { getSubjectLevelsBySubjectId } from "@/lib/db/subjects";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ subjectId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { subjectId: rawSubjectId } = await params;
  const subjectId = Number.parseInt(rawSubjectId, 10);

  if (!Number.isInteger(subjectId) || subjectId <= 0) {
    return NextResponse.json({ error: "Invalid subjectId." }, { status: 400 });
  }

  try {
    const data = await getSubjectLevelsBySubjectId(subjectId);
    if (!data) {
      return NextResponse.json({ error: "Subject not found." }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("[api/subjects/[subjectId]/levels] failed", error);
    return NextResponse.json({ error: "Failed to load subject levels." }, { status: 500 });
  }
}

