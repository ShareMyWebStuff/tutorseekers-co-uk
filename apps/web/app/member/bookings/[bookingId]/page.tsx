export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { MemberBookingDetailClient } from "@/components/member/bookings/member-booking-detail-client";
import { buildSignInRoute } from "@/lib/auth-routes";
import { knowledgeCentreImagePurpose } from "@/lib/knowledge-centre/constants";
import { searchKnowledgeCentreImages } from "@/lib/knowledge-centre/service";
import { getMemberBookingPageData } from "@/lib/member/bookings-service";
import {
  memberBookingRoute,
  memberRequestsRoute,
  memberScheduleRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberBookingPageProps = {
  params: Promise<{ bookingId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parsePositiveInteger(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }

  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function normalizeReturnTo(rawValue: string | string[] | undefined): string | null {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed.startsWith("/member/")) {
    return null;
  }

  return trimmed;
}

function getBackLabel(returnTo: string): string {
  if (returnTo.startsWith(memberScheduleRoute())) {
    return "Back to Diary";
  }

  if (returnTo.startsWith(memberRequestsRoute())) {
    return "Back to Requests";
  }

  return "Back";
}

export default async function MemberBookingPage({
  params,
  searchParams
}: MemberBookingPageProps) {
  const [resolvedParams, resolvedSearchParams, sessionMember] = await Promise.all([
    params,
    searchParams,
    getSessionMemberContext()
  ]);

  const bookingId = parsePositiveInteger(resolvedParams.bookingId);
  if (!bookingId) {
    redirect(memberRequestsRoute());
  }

  const returnTo = normalizeReturnTo(resolvedSearchParams.returnTo) ?? memberRequestsRoute();

  if (!sessionMember) {
    redirect(buildSignInRoute(memberBookingRoute(bookingId, { returnTo })));
  }

  const booking = await getMemberBookingPageData(sessionMember.userId, bookingId);
  const imageLibrary =
    booking.canEditLessonFields
      ? await searchKnowledgeCentreImages(
          {
            keywords: [],
            purpose: knowledgeCentreImagePurpose.CONTENT
          },
          sessionMember
        )
      : [];

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <MemberBookingDetailClient
          data={booking}
          imageLibrary={imageLibrary}
          backHref={returnTo}
          backLabel={getBackLabel(returnTo)}
        />
      </section>
    </main>
  );
}
