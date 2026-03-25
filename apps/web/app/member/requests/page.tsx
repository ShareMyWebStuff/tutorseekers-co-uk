export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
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

function getStatusVariant(statusLabel: string) {
  if (statusLabel === "Accepted") {
    return "success" as const;
  }

  if (statusLabel === "Awaiting you") {
    return "warning" as const;
  }

  return "secondary" as const;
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
              Manage booking requests, discuss changes, and accept or cancel proposed lessons.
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
                  <CardTitle className="text-xl text-[#1c4966]">All requests</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.requests.map((request) => {
                    const isSelected =
                      data.selectedRequest?.blockBookingRequestId === request.blockBookingRequestId;

                    return (
                      <Link
                        key={request.blockBookingRequestId}
                        href={`${memberRequestsRoute()}?request=${request.blockBookingRequestId}`}
                        className={
                          isSelected
                            ? "block rounded-2xl border border-[#1c4966] bg-[#f3f8fc] p-4"
                            : "block rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 transition-colors hover:bg-[#f3f8fc]"
                        }
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-base font-semibold text-[#1c4966]">{request.counterpartName}</p>
                            <p className="text-xs text-muted-foreground">{request.lastMessageAtLabel}</p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <Badge variant={getStatusVariant(request.statusLabel)}>{request.statusLabel}</Badge>
                            {request.unreadCount > 0 ? (
                              <Badge variant="default">{request.unreadCount}</Badge>
                            ) : null}
                          </div>
                        </div>

                        <p className="mt-3 text-sm text-[#1c4966]">{request.scheduleSummary}</p>
                        {request.latestMessagePreview ? (
                          <p className="mt-3 text-sm text-muted-foreground">
                            {request.latestMessagePreview}
                          </p>
                        ) : null}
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
