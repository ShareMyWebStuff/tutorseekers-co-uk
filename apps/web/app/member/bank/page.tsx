export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { TutorBankClient } from "@/components/member/business/tutor-bank-client";
import {
  getTutorBankStatementPageData
} from "@/lib/business/service";
import {
  getCurrentDateInTimeZone,
  parseDateOnly
} from "@/lib/member/availability-time";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberActivityCenterRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberBankPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getQueryValue(value: string | string[] | undefined): string | null {
  return typeof value === "string" ? value.trim() : Array.isArray(value) ? (value[0]?.trim() ?? null) : null;
}

function getCurrentMonthKey(today: string): string {
  return today.slice(0, 7);
}

function isValidMonthKey(value: string | null): value is string {
  return value !== null && /^\d{4}-\d{2}$/.test(value) && Boolean(parseDateOnly(`${value}-01`));
}

function getMonthRange(monthKey: string): { fromDate: string; toDate: string } {
  const [yearPart, monthPart] = monthKey.split("-");
  const year = Number.parseInt(yearPart ?? "", 10);
  const monthIndex = Number.parseInt(monthPart ?? "", 10) - 1;
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0));

  return {
    fromDate: firstDay.toISOString().slice(0, 10),
    toDate: lastDay.toISOString().slice(0, 10)
  };
}

function formatMonthLabel(monthKey: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${monthKey}-01T00:00:00Z`));
}

function formatRangeDateLabel(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(`${value}T00:00:00Z`));
}

function resolveStatementRange(rawSearchParams: Record<string, string | string[] | undefined>): {
  viewMode: "month" | "custom";
  selectedMonth: string;
  fromDate: string;
  toDate: string;
  currentMonth: string;
  headerLabel: string;
  rangeLabel: string;
} {
  const today = getCurrentDateInTimeZone("Europe/London");
  const currentMonth = getCurrentMonthKey(today);
  const rawFromDate = getQueryValue(rawSearchParams.fromDate);
  const rawToDate = getQueryValue(rawSearchParams.toDate);

  if (rawFromDate && rawToDate && parseDateOnly(rawFromDate) && parseDateOnly(rawToDate) && rawFromDate <= rawToDate) {
    return {
      viewMode: "custom",
      selectedMonth: rawFromDate.slice(0, 7),
      fromDate: rawFromDate,
      toDate: rawToDate,
      currentMonth,
      headerLabel: "Custom Statement",
      rangeLabel: `${formatRangeDateLabel(rawFromDate)} - ${formatRangeDateLabel(rawToDate)}`
    };
  }

  const monthKey = isValidMonthKey(getQueryValue(rawSearchParams.month))
    ? (getQueryValue(rawSearchParams.month) as string)
    : currentMonth;
  const { fromDate, toDate } = getMonthRange(monthKey);

  return {
    viewMode: "month",
    selectedMonth: monthKey,
    fromDate,
    toDate,
    currentMonth,
    headerLabel: `${formatMonthLabel(monthKey)} Statement`,
    rangeLabel: `${formatRangeDateLabel(fromDate)} - ${formatRangeDateLabel(toDate)}`
  };
}

export default async function MemberBankPage({ searchParams }: MemberBankPageProps) {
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

  const statementRange = resolveStatementRange(resolvedSearchParams);
  const data = await getTutorBankStatementPageData({
    tutorUserId: sessionMember.userId,
    fromDate: statementRange.fromDate,
    toDate: statementRange.toDate
  });

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <TutorBankClient
          data={data}
          backHref={memberActivityCenterRoute(sessionMember.userId)}
          viewMode={statementRange.viewMode}
          selectedMonth={statementRange.selectedMonth}
          currentMonth={statementRange.currentMonth}
          headerLabel={statementRange.headerLabel}
          rangeLabel={statementRange.rangeLabel}
        />
      </section>
    </main>
  );
}
