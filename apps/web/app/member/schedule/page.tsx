export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { EmptyState } from "@/components/member/profile/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildSignInRoute } from "@/lib/auth-routes";
import { getMemberDiaryPageData } from "@/lib/member/booking-request-service";
import {
  addDaysToDateOnly,
  compareDateOnly,
  getCurrentDateInTimeZone,
  parseDateOnly
} from "@/lib/member/availability-time";
import { getWeekStartDate } from "@/lib/member/availability-rules";
import { memberScheduleRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberSchedulePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function formatWeekRangeLabel(weekStartDate: string, weekEndDate: string): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });

  return `${formatter.format(new Date(`${weekStartDate}T00:00:00Z`))} - ${formatter.format(new Date(`${weekEndDate}T00:00:00Z`))}`;
}

function getSelectedDate(rawValue: string | string[] | undefined): string {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  if (typeof value === "string" && parseDateOnly(value)) {
    return value;
  }

  return new Date().toISOString().slice(0, 10);
}

export default async function MemberSchedulePage({
  searchParams
}: MemberSchedulePageProps) {
  const [rawSearchParams, sessionMember] = await Promise.all([
    searchParams,
    getSessionMemberContext()
  ]);

  if (!sessionMember) {
    redirect(buildSignInRoute(memberScheduleRoute()));
  }

  const selectedDate = getSelectedDate(rawSearchParams.week);
  const diary = await getMemberDiaryPageData(sessionMember.userId, selectedDate);
  const currentWeekStart = getWeekStartDate(getCurrentDateInTimeZone("Europe/London"));
  const canGoBack = compareDateOnly(diary.weekStartDate, currentWeekStart) > 0;
  const previousHref = `${memberScheduleRoute()}?week=${addDaysToDateOnly(diary.weekStartDate, -7)}`;
  const nextHref = `${memberScheduleRoute()}?week=${addDaysToDateOnly(diary.weekStartDate, 7)}`;

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1180px] px-4 md:px-6">
        <div className="space-y-6">
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Diary</h1>
              <p className="text-sm text-muted-foreground">
                View booked lessons and accepted request lessons for the selected week.
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-base font-semibold text-[#1c4966]">
                {formatWeekRangeLabel(diary.weekStartDate, diary.weekEndDate)}
              </p>
              <div className="flex items-center justify-end gap-2">
                {canGoBack ? (
                  <Button asChild variant="outline" size="icon" className="border-[#c8d6e2] bg-white text-[#1c4966]">
                    <Link href={previousHref} aria-label="Show previous week">
                      <ChevronLeft className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="border-[#c8d6e2] bg-white text-[#1c4966]"
                    disabled
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                )}

                <Button asChild variant="outline" size="icon" className="border-[#c8d6e2] bg-white text-[#1c4966]">
                  <Link href={nextHref} aria-label="Show next week">
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </header>

          {diary.totalEntryCount === 0 ? (
            <Card className="border-[#d4dce4] bg-white shadow-sm">
              <CardContent className="pt-6">
                <EmptyState message="No lessons are scheduled for this week." />
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {diary.days.map((day) => (
                <Card key={day.localDate} className="border-[#d4dce4] bg-white shadow-sm">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl text-[#1c4966]">{day.weekdayLabel}</CardTitle>
                    <p className="text-sm text-muted-foreground">{day.dateLabel}</p>
                  </CardHeader>
                  <CardContent>
                    {day.entries.length === 0 ? (
                      <EmptyState message="No lessons scheduled." />
                    ) : (
                      <div className="space-y-3">
                        {day.entries.map((entry) => (
                          <div
                            key={entry.entryId}
                            className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-base font-semibold text-[#1c4966]">
                                  {entry.startTimeLocal} - {entry.endTimeLocal}
                                </p>
                                <p className="text-sm text-muted-foreground">{entry.sourceLabel}</p>
                              </div>
                            </div>

                            <p className="mt-3 text-sm font-medium text-[#1c4966]">{entry.title}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              With {entry.counterpartName}
                            </p>
                            {entry.note ? (
                              <p className="mt-3 text-sm text-[#1c4966]">{entry.note}</p>
                            ) : null}
                            {entry.requestHref ? (
                              <Button asChild variant="outline" size="sm" className="mt-4 border-[#c8d6e2] bg-white text-[#1c4966]">
                                <Link href={entry.requestHref}>Open request</Link>
                              </Button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
