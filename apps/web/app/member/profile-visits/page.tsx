export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft, FaUserCircle } from "react-icons/fa";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Lightbulb,
  Mail,
  MapPin,
  Star,
  UsersRound
} from "lucide-react";

import { EmptyState } from "@/components/member/profile/empty-state";
import { PublicTutorFavouriteButton } from "@/components/member/public-profile/public-tutor-favourite-button";
import { Button } from "@/components/ui/button";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  getMemberProfileVisitsPageData,
  type MemberProfileVisitsPageData,
  type MemberProfileVisitListItem,
  type ProfileVisitsTab
} from "@/lib/member/profile-visits-service";
import { memberActivityCenterRoute, memberProfileRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberProfileVisitsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const PAGE_SIZE = 10;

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
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, "ellipsis", totalPages - 2, totalPages - 1, totalPages];
  }

  return [1, "ellipsis", currentPage, "ellipsis", totalPages];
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

function getAvatarClassName(userId: number): string {
  const tones = [
    "bg-[#DFF7EF] text-[#0F9F8F]",
    "bg-[#FFF1C7] text-[#D89200]",
    "bg-[#DCEEFF] text-[#2E8AD1]",
    "bg-[#F0E7FF] text-[#7C3AED]"
  ];

  return tones[userId % tones.length];
}

function getVisitDescription(tab: ProfileVisitsTab, visit: MemberProfileVisitListItem): string {
  const prefix = tab === "viewed-you" ? "Viewed your profile" : "You viewed this profile";
  return visit.visitDateShortLabel ? `${prefix} ${visit.visitDateShortLabel}` : prefix;
}

function formatHourlyRate(value: number | null): string | null {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }

  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0
  }).format(value);
}

function formatRating(value: number | null): string | null {
  if (value === null || !Number.isFinite(value)) {
    return null;
  }

  return value.toFixed(1);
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
    <nav aria-label="Profile visits pages" className="flex items-center justify-center gap-2">
      <Link
        href={previousPage ? buildMemberProfileVisitsPageHref(activeTab, previousPage, defaultTab) : "#"}
        aria-disabled={!previousPage}
        className={
          previousPage
            ? "inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
            : "pointer-events-none inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#e3e8ee] bg-[#f8fafc] text-[#9AAABB]"
        }
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </Link>

      {pages.map((page, index) =>
        page === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="px-1 text-sm text-[#71869A]">
            ...
          </span>
        ) : (
          <Link
            key={page}
            href={buildMemberProfileVisitsPageHref(activeTab, page, defaultTab)}
            aria-current={page === currentPage ? "page" : undefined}
            className={
              page === currentPage
                ? "inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-[#0F9F8F] bg-[#0F9F8F] px-3 text-sm font-semibold text-white"
                : "inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-[#d4dce4] bg-white px-3 text-sm font-medium text-[#1c4966] hover:bg-[#f8fafc]"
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
            ? "inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
            : "pointer-events-none inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#e3e8ee] bg-[#f8fafc] text-[#9AAABB]"
        }
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </nav>
  );
}

function ProfileVisitRow({
  visit,
  activeTab,
  returnToHref
}: {
  visit: MemberProfileVisitListItem;
  activeTab: ProfileVisitsTab;
  returnToHref: string;
}) {
  const profileHref = visit.profileHref
    ? `${visit.profileHref}?returnTo=${encodeURIComponent(returnToHref)}`
    : null;

  return (
    <article className="grid gap-4 border-b border-[#E6EDF4] bg-white px-5 py-5 last:border-b-0 lg:grid-cols-[minmax(280px,1.25fr)_minmax(180px,0.8fr)_minmax(170px,0.75fr)_auto] lg:items-center">
      <div className="flex min-w-0 items-center gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#eef4fa]">
          {visit.profilePhotoUrl ? (
            <Image
              src={visit.profilePhotoUrl}
              alt={`${visit.preferredName} profile`}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <div
              className={`flex h-full w-full items-center justify-center text-xl font-semibold ${getAvatarClassName(
                visit.memberUserId
              )}`}
            >
              {getInitials(visit.preferredName)}
            </div>
          )}
          {visit.profilePhotoUrl ? null : (
            <FaUserCircle className="sr-only" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold text-[#102F45]">{visit.preferredName}</h2>
            {visit.isNew ? (
              <span className="rounded-full bg-[#DFF7EF] px-2 py-0.5 text-xs font-semibold text-[#0F9F8F]">
                New
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm font-medium text-[#31536A]">{visit.accountTypeLabel}</p>
          <p className="mt-1 text-sm text-[#52677A]">{getVisitDescription(activeTab, visit)}</p>
        </div>
      </div>

      <div className="flex gap-3 text-sm">
        <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#52677A]" aria-hidden="true" />
        <div>
          <p className="font-semibold text-[#102F45]">Location</p>
          <p className="mt-1 font-medium text-[#102F45]">{visit.locationLabel}</p>
        </div>
      </div>

      <div className="flex gap-3 text-sm">
        <Clock className="mt-1 h-4 w-4 shrink-0 text-[#52677A]" aria-hidden="true" />
        <div>
          <p className="font-semibold text-[#102F45]">Last active</p>
          <p className="mt-1 font-medium text-[#102F45]">{visit.lastActiveLabel}</p>
          <p className="mt-1 flex items-center gap-2 text-xs text-[#52677A]">
            <span
              className={`h-2 w-2 rounded-full ${visit.isOnline ? "bg-[#13B981]" : "bg-[#9AAABB]"}`}
              aria-hidden="true"
            />
            {visit.isOnline ? "Online" : "Offline"}
          </p>
        </div>
      </div>

      <div className="flex justify-start lg:justify-end">
        {profileHref ? (
          <Link
            href={profileHref}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F9F8F] hover:text-[#0D8277]"
          >
            View profile
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="text-sm font-medium text-[#71869A]">Profile unavailable</span>
        )}
      </div>
    </article>
  );
}

function StudentParentTutorRow({
  tutor,
  returnToHref
}: {
  tutor: MemberProfileVisitListItem;
  returnToHref: string;
}) {
  const profileHref = tutor.profileHref
    ? `${tutor.profileHref}?returnTo=${encodeURIComponent(returnToHref)}`
    : null;
  const messageHref = tutor.messageHref
    ? `${tutor.messageHref}?returnTo=${encodeURIComponent(returnToHref)}`
    : null;
  const hourlyRate = formatHourlyRate(tutor.minHourlyRate);
  const rating = formatRating(tutor.rating);
  const showTopRated = (tutor.rating ?? 0) >= 4.8;

  return (
    <article className="grid gap-4 border-b border-[#E6EDF4] bg-white px-5 py-5 last:border-b-0 lg:grid-cols-[minmax(300px,1.25fr)_minmax(180px,0.85fr)_auto] lg:items-center">
      <div className="flex min-w-0 items-center gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#E6F4F1]">
          {tutor.profilePhotoUrl ? (
            <Image
              src={tutor.profilePhotoUrl}
              alt={`${tutor.preferredName} profile`}
              fill
              sizes="64px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-[#0F9F8F]">
              {getInitials(tutor.preferredName)}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold text-[#102F45]">{tutor.preferredName}</h2>
            {showTopRated ? (
              <span className="rounded-full bg-[#DDF8DA] px-2 py-0.5 text-xs font-semibold text-[#248B3E]">
                Top Rated
              </span>
            ) : tutor.isNew ? (
              <span className="rounded-full bg-[#DFF7EF] px-2 py-0.5 text-xs font-semibold text-[#0F9F8F]">
                New
              </span>
            ) : null}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-[#31536A]">
            {tutor.subjectSummary ? <span>{tutor.subjectSummary}</span> : null}
            {tutor.levelSummary ? (
              <>
                <span aria-hidden="true">•</span>
                <span>{tutor.levelSummary}</span>
              </>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#31536A]">
            {rating ? (
              <span className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-[#F5B942] text-[#F5B942]" aria-hidden="true" />
                <span>
                  {rating}
                  {tutor.reviewCount ? ` (${tutor.reviewCount} reviews)` : ""}
                </span>
              </span>
            ) : null}
            {hourlyRate ? <span className="font-semibold text-[#102F45]">{hourlyRate} / hour</span> : null}
          </div>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <p className="flex items-center gap-2 font-semibold text-[#102F45]">
          <MapPin className="h-4 w-4 text-[#52677A]" aria-hidden="true" />
          {tutor.locationLabel}
        </p>
        <p className="flex items-center gap-2 text-[#52677A]">
          <span
            className={`h-2 w-2 rounded-full ${tutor.isOnline ? "bg-[#13B981]" : "bg-[#7F9BB4]"}`}
            aria-hidden="true"
          />
          Active {tutor.lastActiveLabel.toLowerCase()}
        </p>
      </div>

      <div className="flex flex-wrap gap-3 lg:justify-end">
        {profileHref ? (
          <Button
            asChild
            variant="outline"
            className="h-11 min-w-32 border-[#C8D6E2] bg-white text-[#0F9F8F] hover:bg-[#F7FAFC]"
          >
            <Link href={profileHref}>View profile</Link>
          </Button>
        ) : null}

        {messageHref ? (
          <Button asChild className="h-11 min-w-32 bg-[#0F9F8F] text-white hover:bg-[#0D8277]">
            <Link href={messageHref}>Message</Link>
          </Button>
        ) : null}

        <PublicTutorFavouriteButton
          tutorUserId={tutor.memberUserId}
          preferredName={tutor.preferredName}
          initialIsFavourite={tutor.isFavourite}
          mode="icon"
          className="space-y-0"
        />
      </div>
    </article>
  );
}

function StudentParentProfileVisitsPage({
  pageData,
  returnToHref,
  userId
}: {
  pageData: MemberProfileVisitsPageData;
  returnToHref: string;
  userId: number;
}) {
  return (
    <main className="flex-1 bg-[#F7FAFC] py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">My Tutors</h1>
          <p className="text-sm text-[#52677A]">
            Keep track of the tutors you've viewed.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#D9E2EC] bg-white shadow-sm">
          <div className="border-b border-[#E6EDF4] px-5 py-5">
            <div className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F9F8F]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-[#102F45]">Recently viewed tutors</h2>
                <p className="mt-1 text-sm text-[#52677A]">
                  Tutors you've looked at in the past 30 days.
                </p>
              </div>
            </div>
          </div>

          {pageData.items.length === 0 ? (
            <div className="bg-white p-8">
              <EmptyState message="You have not viewed any tutor profiles yet." />
            </div>
          ) : (
            <div>
              {pageData.items.map((tutor) => (
                <StudentParentTutorRow
                  key={tutor.memberUserId}
                  tutor={tutor}
                  returnToHref={returnToHref}
                />
              ))}
            </div>
          )}

        </div>

        {renderPagination(pageData.activeTab, pageData.currentPage, pageData.totalPages, "visited")}

        <div className="flex flex-col gap-4 rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0F9F8F]">
              <Lightbulb className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#102F45]">Need help choosing?</h2>
              <p className="mt-1 text-sm text-[#31536A]">
                Use our quick guide to compare tutors and find the right fit for your goals.
              </p>
            </div>
          </div>
          <Button asChild className="bg-[#0F9F8F] text-white hover:bg-[#0D8277]">
            <Link href="/member/profile-visits/guidance">
              View tutor guide
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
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
  const requestedTab = readTabSearchParam(resolvedSearchParams.tab, defaultTab);
  let pageData = await getMemberProfileVisitsPageData(
    sessionMember.userId,
    roleFlags.isTutor ? requestedTab : "visited",
    requestedPage,
    {
      onlyTutors: !roleFlags.isTutor,
      visitedOnlyTutors: roleFlags.isTutor,
      recentDays: 30
    }
  );

  if (roleFlags.isTutor && pageData.activeTab === "visited" && pageData.visitedTotalCount === 0) {
    pageData = await getMemberProfileVisitsPageData(
      sessionMember.userId,
      "viewed-you",
      requestedPage,
      {
        visitedOnlyTutors: true,
        recentDays: 30
      }
    );
  }

  const returnToHref = buildMemberProfileVisitsPageHref(pageData.activeTab, pageData.currentPage, defaultTab);
  const showingStart = pageData.totalCount === 0 ? 0 : (pageData.currentPage - 1) * PAGE_SIZE + 1;
  const showingEnd = Math.min(pageData.currentPage * PAGE_SIZE, pageData.totalCount);
  const showTutorTabs = roleFlags.isTutor && pageData.visitedTotalCount > 0;
  const tabLinks = [
    {
      tab: "viewed-you" as const,
      label: "Recently viewed you",
      count: pageData.viewedYouTotalCount,
      icon: UsersRound
    },
    {
      tab: "visited" as const,
      label: "Tutors you've viewed",
      count: pageData.visitedTotalCount,
      icon: Eye
    }
  ];
  if (!roleFlags.isTutor) {
    return (
      <StudentParentProfileVisitsPage
        pageData={pageData}
        returnToHref={returnToHref}
        userId={sessionMember.userId}
      />
    );
  }

  return (
    <main className="flex-1 bg-[#F7FAFC] py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(sessionMember.userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">Profile Visits</h1>
            <p className="max-w-3xl text-sm text-[#52677A]">
              See who has viewed your tutor profile recently.
            </p>
          </div>

          <div className="flex min-w-[300px] items-center gap-4 rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-4 shadow-sm">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
              <UsersRound className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#102F45]">Profile activity this week</p>
              <p className="mt-1 text-3xl font-semibold text-[#1c4966]">{pageData.viewedYouWeekCount}</p>
              <p className="text-sm text-[#52677A]">people viewed your profile</p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#D9E2EC] bg-white shadow-sm">
          {showTutorTabs ? (
            <nav aria-label="Profile visits sections" className="grid md:grid-cols-2">
              {tabLinks.map(({ tab, label, count, icon: Icon }) => (
                <Link
                  key={tab}
                  href={buildMemberProfileVisitsPageHref(tab, 1, defaultTab)}
                  aria-current={pageData.activeTab === tab ? "page" : undefined}
                  className={
                    pageData.activeTab === tab
                      ? "flex items-center gap-3 border-t-2 border-[#0F9F8F] bg-white px-5 py-4 text-sm font-semibold text-[#0F9F8F]"
                      : "flex items-center gap-3 border-t-2 border-transparent bg-[#F7FAFC] px-5 py-4 text-sm font-semibold text-[#52677A] hover:bg-white"
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {label} ({count})
                </Link>
              ))}
            </nav>
          ) : null}

          <div className="flex flex-col gap-3 border-b border-[#E6EDF4] bg-[#E6F4F1] px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-3">
              <Star className="mt-1 h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-[#102F45]">
                  {pageData.activeTab === "visited" ? "Recently viewed tutors" : "Recently viewed you"}
                </h2>
                <p className="mt-1 text-sm text-[#31536A]">
                  {pageData.activeTab === "visited"
                    ? "Tutors you've looked at in the last 30 days."
                    : "People who have viewed you in the last 30 days."}
                </p>
              </div>
            </div>
            {pageData.activeTab === "viewed-you" ? (
              <Button asChild variant="outline" className="border-[#0F9F8F] bg-white text-[#0F9F8F]">
                <Link href="/member/profile-visits/profile-tips">
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                  View profile tips
                </Link>
              </Button>
            ) : null}
          </div>

          {pageData.items.length === 0 ? (
            <div className="bg-white p-8">
              <EmptyState
                message={
                  pageData.activeTab === "viewed-you"
                    ? "Nobody has viewed your profile in the last 30 days."
                    : "You have not visited any tutor profiles yet."
                }
              />
            </div>
          ) : (
            <div>
              {pageData.items.map((visit) => (
                <ProfileVisitRow
                  key={visit.memberUserId}
                  visit={visit}
                  activeTab={pageData.activeTab}
                  returnToHref={returnToHref}
                />
              ))}
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-[#E6EDF4] bg-white px-5 py-4 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-[#52677A]">
              Showing {showingStart}-{showingEnd} of {pageData.totalCount}
            </p>
            {renderPagination(pageData.activeTab, pageData.currentPage, pageData.totalPages, defaultTab)}
          </div>
        </div>

        {roleFlags.isTutor ? (
          <div className="flex flex-col gap-4 rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
                <Mail className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#102F45]">Want more profile views?</h2>
                <p className="mt-1 text-sm text-[#31536A]">
                  Complete your profile and add more details to increase your chances of getting noticed.
                </p>
              </div>
            </div>
            <Button asChild>
              <Link
                href={`${memberProfileRoute(sessionMember.userId)}?returnTo=${encodeURIComponent(
                  "/member/profile-visits"
                )}`}
              >
                Improve my profile
              </Link>
            </Button>
          </div>
        ) : null}
      </section>
    </main>
  );
}
