import { NextRequest, NextResponse } from "next/server";

import { searchSubjectsByQuery } from "@/lib/db/subjects";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";

  if (q.trim().length < 2) {
    return NextResponse.json({ subjects: [] });
  }

  try {
    const subjects = await searchSubjectsByQuery(q);
    return NextResponse.json({ subjects });
  } catch (error) {
    console.error("[api/subjects/search] failed", error);
    return NextResponse.json({ error: "Failed to search subjects." }, { status: 500 });
  }
}

