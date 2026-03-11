import { NextRequest, NextResponse } from "next/server";

import { searchSubjectsByQuery } from "@/lib/db/subjects";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";

  if (q.trim().length < 2) {
    return NextResponse.json({ subjects: [] });
  }

  const subjects = await searchSubjectsByQuery(q);
  return NextResponse.json({ subjects });
}
