export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { TutorFinancesClient } from "@/components/member/business/tutor-finances-client";
import { BusinessPageShell } from "@/components/member/business/business-page-shell";
import { Button } from "@/components/ui/button";
import { getTutorFinancesPageData } from "@/lib/business/service";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberFinancesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function normalizeQueryValue(value: string | string[] | undefined): string | null {
  return typeof value === "string" ? value.trim() : Array.isArray(value) ? (value[0]?.trim() ?? null) : null;
}

function getTodayDateOnly(): string {
  return new Date().toISOString().slice(0, 10);
}

function getMonthStart(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

export default async function MemberFinancesPage({ searchParams }: MemberFinancesPageProps) {
  const [resolvedSearchParams, sessionMember] = await Promise.all([
    searchParams,
    getSessionMemberContext()
  ]);

  if (!sessionMember) {
    redirect("/");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  const today = getTodayDateOnly();
  const fromDate = normalizeQueryValue(resolvedSearchParams.fromDate) ?? getMonthStart(today);
  const toDate = normalizeQueryValue(resolvedSearchParams.toDate) ?? today;
  const data = await getTutorFinancesPageData({
    tutorUserId: sessionMember.userId,
    fromDate,
    toDate
  });

  return (
    <BusinessPageShell
      title="Finances"
      description="Track payments received, record business purchases, and apply prepaid lessons to unpaid teaching."
      backHref={memberActivityCenterRoute(sessionMember.userId)}
    >
      <form className="grid gap-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 md:grid-cols-[1fr_1fr_auto]">
        <div className="space-y-2">
          <label htmlFor="fromDate" className="text-sm font-medium text-[#1c4966]">
            From
          </label>
          <input
            id="fromDate"
            name="fromDate"
            type="date"
            defaultValue={data.fromDate}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="toDate" className="text-sm font-medium text-[#1c4966]">
            To
          </label>
          <input
            id="toDate"
            name="toDate"
            type="date"
            defaultValue={data.toDate}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end">
          <Button type="submit">Apply Range</Button>
        </div>
      </form>

      <TutorFinancesClient data={data} />
    </BusinessPageShell>
  );
}
