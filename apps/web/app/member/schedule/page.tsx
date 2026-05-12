export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa6";

import { MemberDiaryClient } from "@/components/member/schedule/member-diary-client";
import { Button } from "@/components/ui/button";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  getCurrentDateInTimeZone,
  parseDateOnly
} from "@/lib/member/availability-time";
import {
  memberActivityCenterRoute,
  memberScheduleRoute
} from "@/lib/member/profile-routes";
import {
  getMemberDiaryCalendarData,
  type MemberDiaryView
} from "@/lib/member/schedule-service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberSchedulePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getSelectedDate(rawValue: string | string[] | undefined): string {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  if (typeof value === "string" && parseDateOnly(value)) {
    return value;
  }

  return getCurrentDateInTimeZone("Europe/London");
}

function getSelectedView(rawValue: string | string[] | undefined): MemberDiaryView {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  return value === "day" || value === "month" ? value : "week";
}

export default async function MemberSchedulePage({
  searchParams
}: MemberSchedulePageProps) {
  const [rawSearchParams, sessionMember] = await Promise.all([
    searchParams,
    getSessionMemberContext()
  ]);

  const selectedView = getSelectedView(rawSearchParams.view);
  const selectedDate = getSelectedDate(rawSearchParams.date ?? rawSearchParams.week);

  if (!sessionMember) {
    redirect(buildSignInRoute(memberScheduleRoute({ view: selectedView, date: selectedDate })));
  }

  const data = await getMemberDiaryCalendarData(sessionMember.userId, selectedView, selectedDate);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(sessionMember.userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <MemberDiaryClient data={data} />
      </section>
    </main>
  );
}
