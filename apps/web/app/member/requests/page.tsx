export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, CalendarDays, Clock3, Monitor } from "lucide-react";
import { FaArrowLeft } from "react-icons/fa6";

import { EmptyState } from "@/components/member/profile/empty-state";
import { MemberBookingRequestDetail } from "@/components/member/requests/member-booking-request-detail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  getBookingRequestsPageData,
  markBookingRequestsReadForUser
} from "@/lib/member/booking-request-service";
import {
  memberActivityCenterRoute,
  memberRequestsRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberRequestsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parseRequestId(rawValue: string | string[] | undefined): number | null {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  if (typeof value !== "string" || !/^\d+$/.test(value.trim())) {
    return null;
  }

  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function getStatusBadgeClassName(statusLabel: string): string {
  if (statusLabel === "Rejected") {
    return "border border-[#F4B7B7] bg-[#FFF1F1] text-[#B42318] hover:bg-[#FFF1F1]";
  }

  if (statusLabel === "Accepted") {
    return "border border-[#B7E3DC] bg-[#DFF6EF] text-[#0F7F72] hover:bg-[#DFF6EF]";
  }

  if (statusLabel === "Awaiting you") {
    return "border border-[#9FD9D3] bg-[#E6F4F1] text-[#0F766E] hover:bg-[#E6F4F1]";
  }

  return "border border-[#B7E3DC] bg-[#DFF6EF] text-[#0F7F72] hover:bg-[#DFF6EF]";
}

export default async function MemberRequestsPage({
  searchParams
}: MemberRequestsPageProps) {
  const [rawSearchParams, sessionMember] = await Promise.all([
    searchParams,
    getSessionMemberContext()
  ]);

  if (!sessionMember) {
    redirect(buildSignInRoute(memberRequestsRoute()));
  }

  await markBookingRequestsReadForUser(sessionMember.userId);
  const data = await getBookingRequestsPageData(
    sessionMember.userId,
    parseRequestId(rawSearchParams.request)
  );
  const awaitingCurrentUserCount = data.requests.filter((request) => request.actionRequiredByCurrentUser).length;

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <div className="space-y-6">
          <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
            <Link href={memberActivityCenterRoute(sessionMember.userId)}>
              <FaArrowLeft className="h-4 w-4" />
              Back to Activity Centre
            </Link>
          </Button>

          <header className="space-y-2">
            <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Requests</h1>
            <p className="text-sm text-muted-foreground">
              Manage booking requests, discuss changes, and accept or reject proposed lessons.
            </p>
          </header>

          {data.requests.length === 0 ? (
            <Card className="border-[#d4dce4] bg-white shadow-sm">
              <CardContent className="pt-6">
                <EmptyState message="You do not have any booking requests yet." />
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
              <Card className="border-[#d4dce4] bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-xl text-[#1c4966]">
                    <span>All requests</span>
                    {awaitingCurrentUserCount > 0 ? (
                      <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-[#dff8f4] px-2 text-sm font-semibold text-[#008f83]">
                        {awaitingCurrentUserCount}
                      </span>
                    ) : null}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.requests.map((request) => {
                    const isSelected =
                      data.selectedRequest?.blockBookingRequestId === request.blockBookingRequestId;

                    return (
                      <Link
                        key={request.blockBookingRequestId}
                        href={`${memberRequestsRoute()}?request=${request.blockBookingRequestId}`}
                        aria-current={isSelected ? "page" : undefined}
                        className={
                          isSelected
                            ? "block rounded-2xl border border-[#0F9F8F] bg-[#E6F4F1] p-4 shadow-[0_10px_24px_rgba(15,159,143,0.12)] ring-2 ring-[#0F9F8F]/15"
                            : "block rounded-2xl border border-[#c8d6e2] bg-[#eefbf8] p-4 transition-colors hover:border-[#7bded8] hover:bg-[#e5f8f5]"
                        }
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-lg font-semibold text-[#0b2f4a]">{request.counterpartName}</p>
                          <Badge className={getStatusBadgeClassName(request.statusLabel)}>
                            {request.statusLabel}
                          </Badge>
                        </div>

                        <div className="mt-4 space-y-3 text-sm text-[#0b2f4a]">
                          <p className="flex items-center gap-2">
                            <CalendarDays className="h-4 w-4 text-[#009688]" aria-hidden="true" />
                            <span>{request.startDateLabel || request.dateRangeLabel}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Clock3 className="h-4 w-4 text-[#009688]" aria-hidden="true" />
                            <span>{request.timeRangeLabel}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Monitor className="h-4 w-4 text-[#009688]" aria-hidden="true" />
                            <span>{request.locationLabel}</span>
                          </p>
                          <p className="flex items-center gap-2 font-semibold">
                            <BookOpen className="h-4 w-4 text-[#009688]" aria-hidden="true" />
                            <span>{request.repeatLabel}</span>
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>

              <div>
                {data.selectedRequest ? (
                  <MemberBookingRequestDetail
                    key={`${data.selectedRequest.blockBookingRequestId}-${data.selectedRequest.lastMessageAtLabel}`}
                    request={data.selectedRequest}
                  />
                ) : (
                  <Card className="border-[#d4dce4] bg-white shadow-sm">
                    <CardContent className="pt-6">
                      <EmptyState message="Select a request to view the full conversation." />
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
