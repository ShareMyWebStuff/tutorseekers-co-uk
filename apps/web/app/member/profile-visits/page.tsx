export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft, FaUserCircle } from "react-icons/fa";

import { EmptyState } from "@/components/member/profile/empty-state";
import { Button } from "@/components/ui/button";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  getMemberProfileVisitsPageData,
  type ProfileVisitsTab
} from "@/lib/member/profile-visits-service";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberProfileVisitsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readPageSearchParam(value: string | string[] | undefined): number {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (typeof rawValue !== "string" || !/^\d+$/.test(rawValue.trim())) {
    return 1;
  }

  const parsed = Number.parseInt(rawValue.trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function readTabSearchParam(
  value: string | string[] | undefined,
  defaultTab: ProfileVisitsTab
): ProfileVisitsTab {
  const rawValue = Array.isArray(value) ? value[0] : value;
  return rawValue === "viewed-you" || rawValue === "visited" ? rawValue : defaultTab;
}

function buildMemberProfileVisitsPageHref(
  tab: ProfileVisitsTab,
  page: number,
  defaultTab: ProfileVisitsTab
): string {
  const searchParams = new URLSearchParams();

  if (tab !== defaultTab) {
    searchParams.set("tab", tab);
  }

  if (page > 1) {
    searchParams.set("page", String(page));
  }

  const queryString = searchParams.toString();
  return queryString.length > 0 ? `/member/profile-visits?${queryString}` : "/member/profile-visits";
}

function buildPageList(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, "ellipsis", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages];
}

function getInitials(name: string): string {
  const initials = name
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return initials.length > 0 ? initials : "TS";
}

function getTabLabel(tab: ProfileVisitsTab, count: number): string {
  if (tab === "viewed-you") {
    return `${count} viewer${count === 1 ? "" : "s"} recorded`;
  }

  return `${count} profile${count === 1 ? "" : "s"} visited`;
}

function getVisitDateDescription(tab: ProfileVisitsTab, visitDateLabel: string): string | null {
  if (!visitDateLabel) {
    return null;
  }

  return tab === "viewed-you"
    ? `Viewed your profile ${visitDateLabel}`
    : `Last visited ${visitDateLabel}`;
}

function renderPagination(
  activeTab: ProfileVisitsTab,
  currentPage: number,
  totalPages: number,
  defaultTab: ProfileVisitsTab
) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPageList(currentPage, totalPages);
  const previousPage = currentPage > 1 ? currentPage - 1 : null;
  const nextPage = currentPage < totalPages ? currentPage + 1 : null;

  return (
    <nav aria-label="Profile visits pages" className="flex flex-wrap items-center gap-2">
      <Link
        href={previousPage ? buildMemberProfileVisitsPageHref(activeTab, previousPage, defaultTab) : "#"}
        aria-disabled={!previousPage}
        className={
          previousPage
            ? "inline-flex h-10 items-center justify-center rounded-md border border-[#d4dce4] bg-white px-4 text-sm font-medium text-[#1c4966] hover:bg-[#f8fafc]"
            : "pointer-events-none inline-flex h-10 items-center justify-center rounded-md border border-[#e3e8ee] bg-[#f8fafc] px-4 text-sm font-medium text-muted-foreground"
        }
      >
        Previous
      </Link>

      {pages.map((page, index) =>
        page === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="px-2 text-sm text-muted-foreground">
            ...
          </span>
        ) : (
          <Link
            key={page}
            href={buildMemberProfileVisitsPageHref(activeTab, page, defaultTab)}
            aria-current={page === currentPage ? "page" : undefined}
            className={
              page === currentPage
                ? "inline-flex h-10 min-w-10 items-center justify-center rounded-md border border-[#1c4966] bg-[#1c4966] px-3 text-sm font-medium text-white"
                : "inline-flex h-10 min-w-10 items-center justify-center rounded-md border border-[#d4dce4] bg-white px-3 text-sm font-medium text-[#1c4966] hover:bg-[#f8fafc]"
            }
          >
            {page}
          </Link>
        )
      )}

      <Link
        href={nextPage ? buildMemberProfileVisitsPageHref(activeTab, nextPage, defaultTab) : "#"}
        aria-disabled={!nextPage}
        className={
          nextPage
            ? "inline-flex h-10 items-center justify-center rounded-md border border-[#d4dce4] bg-white px-4 text-sm font-medium text-[#1c4966] hover:bg-[#f8fafc]"
            : "pointer-events-none inline-flex h-10 items-center justify-center rounded-md border border-[#e3e8ee] bg-[#f8fafc] px-4 text-sm font-medium text-muted-foreground"
        }
      >
        Next
      </Link>
    </nav>
  );
}

export default async function MemberProfileVisitsPage({
  searchParams
}: MemberProfileVisitsPageProps) {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  const defaultTab: ProfileVisitsTab = roleFlags.isTutor ? "viewed-you" : "visited";
  const resolvedSearchParams = await searchParams;
  const requestedPage = readPageSearchParam(resolvedSearchParams.page);
  const activeTab = readTabSearchParam(resolvedSearchParams.tab, defaultTab);
  const pageData = await getMemberProfileVisitsPageData(
    sessionMember.userId,
    activeTab,
    requestedPage
  );
  const returnToHref = buildMemberProfileVisitsPageHref(pageData.activeTab, pageData.currentPage, defaultTab);
  const tabLinks = roleFlags.isTutor
    ? [
        {
          tab: "viewed-you" as const,
          label: "Who Has Viewed Your Profile",
          count: pageData.viewedYouTotalCount
        },
        {
          tab: "visited" as const,
          label: "Profiles You Have Visited",
          count: pageData.visitedTotalCount
        }
      ]
    : [
        {
          tab: "visited" as const,
          label: "Profiles You Have Visited",
          count: pageData.visitedTotalCount
        },
        {
          tab: "viewed-you" as const,
          label: "Who Has Viewed Your Profile",
          count: pageData.viewedYouTotalCount
        }
      ];

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(sessionMember.userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Profile Visits</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Review the tutor profiles you have visited and see which members have recently opened your public profile.
          </p>
        </div>

        <div className="rounded-2xl border border-[#d4dce4] bg-white p-2 shadow-sm">
          <nav aria-label="Profile visits sections" className="grid gap-2 md:grid-cols-2">
            {tabLinks.map((tabLink) => (
              <Link
                key={tabLink.tab}
                href={buildMemberProfileVisitsPageHref(tabLink.tab, 1, defaultTab)}
                aria-current={pageData.activeTab === tabLink.tab ? "page" : undefined}
                className={
                  pageData.activeTab === tabLink.tab
                    ? "rounded-xl bg-[#1c4966] px-4 py-3 text-sm font-semibold text-white"
                    : "rounded-xl px-4 py-3 text-sm font-semibold text-[#1c4966] hover:bg-[#f8fafc]"
                }
              >
                {tabLink.label}
                <span
                  className={
                    pageData.activeTab === tabLink.tab
                      ? "ml-2 text-white/85"
                      : "ml-2 text-muted-foreground"
                  }
                >
                  ({tabLink.count})
                </span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-[#1c4966]">
              {getTabLabel(pageData.activeTab, pageData.totalCount)}
            </p>
            <p className="text-sm text-muted-foreground">
              Page {pageData.currentPage} of {pageData.totalPages}
            </p>
          </div>

          {renderPagination(pageData.activeTab, pageData.currentPage, pageData.totalPages, defaultTab)}
        </div>

        {pageData.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d4dce4] bg-white p-8">
            <EmptyState
              message={
                pageData.activeTab === "viewed-you"
                  ? "Nobody has viewed your profile yet."
                  : "You have not visited any tutor profiles yet."
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            {pageData.items.map((visit) => {
              const visitDateDescription = getVisitDateDescription(
                pageData.activeTab,
                visit.visitDateLabel
              );

              return (
                <article
                  key={visit.memberUserId}
                  className="flex flex-col gap-4 rounded-2xl border border-[#d4dce4] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#d4dce4] bg-[#eef4fa]">
                      {visit.profilePhotoUrl ? (
                        <Image
                          src={visit.profilePhotoUrl}
                          alt={`${visit.preferredName} profile`}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef4fa] to-[#dde9f4]">
                          <FaUserCircle className="h-10 w-10 text-[#86a4bd]" aria-hidden="true" />
                          <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#1c4966]">
                            {getInitials(visit.preferredName)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold text-[#1c4966]">
                        {visit.preferredName}
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {visit.profileTitle ?? "Member profile"}
                      </p>
                      {visitDateDescription ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {visitDateDescription}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {visit.profileHref ? (
                    <Button asChild className="sm:shrink-0">
                      <Link href={`${visit.profileHref}?returnTo=${encodeURIComponent(returnToHref)}`}>
                        View profile
                      </Link>
                    </Button>
                  ) : (
                    <span className="text-sm font-medium text-muted-foreground sm:shrink-0">
                      Profile unavailable
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {renderPagination(pageData.activeTab, pageData.currentPage, pageData.totalPages, defaultTab)}
      </section>
    </main>
  );
}
