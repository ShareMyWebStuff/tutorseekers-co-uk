import { NextResponse } from "next/server";

import { getUserReviewsForMember } from "@/lib/member/review-data";
import { parseMemberUserIdParam } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import type { ProfileReview } from "@/lib/member/profile-ui";

type ReviewsRouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

function formatReviewDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(parsed);
}

export async function GET(_request: Request, context: ReviewsRouteContext) {
  const { userId: rawUserId } = await context.params;
  const userId = parseMemberUserIdParam(rawUserId);

  if (!userId) {
    return NextResponse.json({ error: "Invalid member." }, { status: 400 });
  }

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
  }

  if (sessionMember.userId !== userId) {
    return NextResponse.json({ error: "You cannot view these reviews." }, { status: 403 });
  }

  const reviews: ProfileReview[] = (await getUserReviewsForMember(userId)).map((review) => ({
    reviewer: review.reviewer,
    date: formatReviewDate(review.reviewDate),
    rating: review.rating,
    comment: review.review
  }));

  return NextResponse.json({ reviews });
}
