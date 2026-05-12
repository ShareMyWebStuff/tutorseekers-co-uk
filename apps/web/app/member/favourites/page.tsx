export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";
import {
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Heart,
  Info,
  MapPin,
  PencilLine,
  Scale,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  UserRound
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { toggleTutorFavouriteForSession } from "@/lib/member/favourites-actions";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  getMemberFavouritesPageData,
  type MemberFavouriteListItem,
  type MemberFavouritesPageData
} from "@/lib/member/favourites-service";
import {
  memberActivityCenterRoute,
  memberProfileRoute,
  membersTutorProfileRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberFavouritesPageProps = {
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

function buildMemberFavouritesPageHref(page: number): string {
  return page <= 1 ? "/member/favourites" : `/member/favourites?page=${page}`;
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
  void userId;
  return "bg-[#DFF7EF] text-[#0F9F8F]";
}

function renderPagination(currentPage: number, totalPages: number) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPageList(currentPage, totalPages);
  const previousPage = currentPage > 1 ? currentPage - 1 : null;
  const nextPage = currentPage < totalPages ? currentPage + 1 : null;

  return (
    <nav aria-label="Favourites pages" className="flex items-center justify-center gap-2">
      <Link
        href={previousPage ? buildMemberFavouritesPageHref(previousPage) : "#"}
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
            href={buildMemberFavouritesPageHref(page)}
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
        href={nextPage ? buildMemberFavouritesPageHref(nextPage) : "#"}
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

function FavouriteAvatar({ favourite }: { favourite: MemberFavouriteListItem }) {
  return (
    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-[#eef4fa]">
      {favourite.profilePhotoUrl ? (
        <Image
          src={favourite.profilePhotoUrl}
          alt={`${favourite.preferredName} profile`}
          fill
          sizes="56px"
          className="object-cover"
        />
      ) : (
        <div
          className={`flex h-full w-full items-center justify-center text-lg font-semibold ${getAvatarClassName(
            favourite.userId
          )}`}
        >
          {getInitials(favourite.preferredName)}
        </div>
      )}
    </div>
  );
}

function formatSavedTutorCount(count: number): string {
  return `${count} tutor${count === 1 ? "" : "s"} saved`;
}

function formatHourlyRate(rate: number | null): string | null {
  if (rate === null || !Number.isFinite(rate) || rate <= 0) {
    return null;
  }

  const rounded = Number.isInteger(rate) ? rate.toFixed(0) : rate.toFixed(2);
  return `£${rounded}`;
}

function formatRating(rating: number | null): string | null {
  if (rating === null || !Number.isFinite(rating) || rating <= 0) {
    return null;
  }

  return rating.toFixed(1);
}

function TutorEmptyFavourites({
  userId,
  editProfileHref
}: {
  userId: number;
  editProfileHref: string;
}) {
  return (
    <div className="rounded-xl border border-[#D9E2EC] bg-white p-8 shadow-sm">
      <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-center">
        <div className="flex justify-center">
          <div className="relative flex h-52 w-52 items-center justify-center rounded-full bg-[#F0F4F7] text-[#0F9F8F]">
            <Heart className="h-24 w-24" strokeWidth={1.5} aria-hidden="true" />
            <span className="absolute left-8 top-8 text-[#0F9F8F]">+</span>
            <span className="absolute bottom-10 left-4 text-[#B7E3DC]">+</span>
            <span className="absolute right-8 top-16 text-[#B7E3DC]">+</span>
          </div>
        </div>

        <div className="text-center lg:text-left">
          <h2 className="text-2xl font-semibold text-[#102F45]">You don't have any favourites yet</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#52677A]">
            Get your profile in front of more students and start building meaningful connections.
          </p>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: UserRound,
                title: "Complete your profile",
                text: "Add a photo, bio and your subjects."
              },
              {
                icon: CalendarDays,
                title: "Set your availability",
                text: "Let students know when you're available."
              },
              {
                icon: Star,
                title: "Highlight your strengths",
                text: "Showcase your experience and results."
              }
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="text-center">
                <Icon className="mx-auto h-9 w-9 text-[#0F9F8F]" aria-hidden="true" />
                <h3 className="mt-4 text-sm font-semibold text-[#102F45]">{title}</h3>
                <p className="mt-2 text-sm leading-5 text-[#31536A]">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
            <Button asChild>
              <Link href={editProfileHref}>Edit Profile</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TipsCard({ publicProfileHref }: { publicProfileHref: string }) {
  return (
    <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-[#102F45]">Tips to get more favourites</h2>
      <div className="mt-6 space-y-6">
        {[
          {
            icon: UserRound,
            title: "Add a profile photo",
            text: "Profiles with a photo get up to 3x more favourites."
          },
          {
            icon: PencilLine,
            title: "Write a strong bio",
            text: "Tell students what makes your teaching unique."
          },
          {
            icon: CalendarDays,
            title: "Keep your availability up to date",
            text: "Students can only book when you're available."
          }
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4">
            <Icon className="mt-1 h-8 w-8 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[#102F45]">{title}</h3>
              <p className="mt-1 text-sm leading-5 text-[#31536A]">{text}</p>
            </div>
          </div>
        ))}
      </div>
      <Button asChild variant="outline" className="mt-7 w-full border-[#c8d6e2] bg-white text-[#0F766E]">
        <Link href={publicProfileHref}>
          View My Public Profile
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Button>
    </div>
  );
}

function TutorFavouriteRows({
  pageData,
  returnToHref
}: {
  pageData: MemberFavouritesPageData;
  returnToHref: string;
}) {
  if (pageData.items.length === 0) {
    return null;
  }

  const showingStart = (pageData.currentPage - 1) * PAGE_SIZE + 1;
  const showingEnd = Math.min(pageData.currentPage * PAGE_SIZE, pageData.totalCount);

  return (
    <div className="overflow-hidden rounded-xl border border-[#D9E2EC] bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-[#E6EDF4] px-5 py-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#102F45]">
            {pageData.totalCount} student{pageData.totalCount === 1 ? "" : "s"} have favourited your tutor profile
          </h2>
          <p className="mt-1 text-sm text-[#52677A]">Students who are interested in your tutoring.</p>
        </div>
      </div>

      <div>
        {pageData.items.map((favourite) => (
          <article
            key={favourite.userId}
            className="grid gap-4 border-b border-[#E6EDF4] px-5 py-4 last:border-b-0 md:grid-cols-[minmax(260px,1fr)_180px_auto] md:items-center"
          >
            <div className="flex min-w-0 items-center gap-4">
              <FavouriteAvatar favourite={favourite} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-base font-semibold text-[#102F45]">{favourite.preferredName}</h3>
                  {favourite.favouriteDateLabel ? (
                    <span className="rounded-full bg-[#DFF7EF] px-2 py-0.5 text-xs font-semibold text-[#0F9F8F]">
                      New
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm font-medium text-[#31536A]">
                  {favourite.accountTypeLabel ?? "Student"}
                </p>
                {favourite.locationLabel ? (
                  <p className="mt-1 text-sm text-[#52677A]">{favourite.locationLabel}</p>
                ) : null}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-[#52677A]">Favourited on</p>
              <p className="mt-1 text-sm text-[#31536A]">{favourite.favouriteDateLabel ?? "Recently"}</p>
            </div>

            <div className="flex justify-start md:justify-end">
              <Link
                href={`${favourite.profileHref}?returnTo=${encodeURIComponent(returnToHref)}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F9F8F]"
              >
                View profile
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div className="flex flex-col gap-3 border-t border-[#E6EDF4] px-5 py-4 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-[#52677A]">
          Showing {showingStart} to {showingEnd} of {pageData.totalCount} students
        </p>
        {renderPagination(pageData.currentPage, pageData.totalPages)}
      </div>
    </div>
  );
}

function TutorFavouritesPage({
  userId,
  pageData,
  returnToHref
}: {
  userId: number;
  pageData: MemberFavouritesPageData;
  returnToHref: string;
}) {
  const publicProfileHref = membersTutorProfileRoute(userId);
  const publicProfileReturnHref = `${publicProfileHref}?returnTo=${encodeURIComponent(returnToHref)}`;
  const editProfileHref = `${memberProfileRoute(userId)}?returnTo=${encodeURIComponent(returnToHref)}`;

  return (
    <main className="flex-1 bg-[#F7FAFC] py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px] lg:items-start">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">Favourites</h1>
            <p className="max-w-3xl text-sm leading-6 text-[#52677A]">
              Students who favourite you are more likely to book lessons.
              <br />
              Reach out to them to get started.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-[#D9E2EC] bg-white p-4 shadow-sm">
            <Heart className="h-10 w-10 text-[#EC4C7A]" strokeWidth={1.8} aria-hidden="true" />
            <div>
              <p className="text-2xl font-semibold text-[#102F45]">{pageData.totalCount}</p>
              <p className="inline-flex items-center gap-1 text-sm text-[#52677A]">
                Total favourites
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            {pageData.items.length === 0 ? (
              <TutorEmptyFavourites userId={userId} editProfileHref={editProfileHref} />
            ) : (
              <TutorFavouriteRows pageData={pageData} returnToHref={returnToHref} />
            )}
          </div>

          <aside className="space-y-5">
            <TipsCard publicProfileHref={publicProfileReturnHref} />
          </aside>
        </div>
      </section>
    </main>
  );
}

function SavedTutorsPage({
  userId,
  pageData,
  returnToHref
}: {
  userId: number;
  pageData: MemberFavouritesPageData;
  returnToHref: string;
}) {
  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Favourites</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Review the tutors you have saved, then jump back into their profiles when you are ready.
          </p>
        </div>

        {pageData.items.length === 0 ? (
          <div className="rounded-xl border border-[#D9E2EC] bg-white p-8 shadow-sm md:p-10">
            <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-center">
              <div className="flex justify-center">
                <div className="relative flex h-56 w-56 items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-[#F0F4F7]" />
                  <Heart className="relative h-24 w-24 text-[#0F9F8F]" strokeWidth={1.5} aria-hidden="true" />
                  <span className="absolute left-8 top-8 text-[#0F9F8F]">+</span>
                  <span className="absolute bottom-10 left-4 text-[#B7E3DC]">+</span>
                  <span className="absolute right-8 top-16 text-[#B7E3DC]">+</span>
                </div>
              </div>

              <div className="text-center lg:text-left">
                <h2 className="text-2xl font-semibold text-[#102F45]">No favourites yet</h2>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-[#52677A]">
                  You haven't saved any tutors yet. When you find tutors you like, click the star on
                  their profile to add them here.
                </p>

                <div className="mt-8 grid gap-6 md:grid-cols-3">
                  {[
                    {
                      icon: Bookmark,
                      title: "Save tutors",
                      text: "Shortlist tutors you like for later."
                    },
                    {
                      icon: Scale,
                      title: "Compare easily",
                      text: "Compare tutors side by side to find the best match."
                    },
                    {
                      icon: Heart,
                      title: "Find the right fit",
                      text: "Choose the perfect tutor for your learning goals."
                    }
                  ].map(({ icon: Icon, title, text }, index) => (
                    <div
                      key={title}
                      className={
                        index === 0
                          ? "text-center md:text-left"
                          : "border-t border-[#D9E2EC] pt-6 text-center md:border-l md:border-t-0 md:pl-6 md:pt-0 md:text-left"
                      }
                    >
                      <Icon className="mx-auto h-8 w-8 text-[#0F9F8F] md:mx-0" aria-hidden="true" />
                      <h3 className="mt-3 text-sm font-semibold text-[#102F45]">{title}</h3>
                      <p className="mt-2 text-sm leading-5 text-[#31536A]">{text}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex justify-center lg:justify-start">
                  <Button asChild>
                    <Link href="/tutor-search">
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Find a Tutor
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-xl border border-[#D9E2EC] bg-white p-5 shadow-sm md:p-6">
              <h2 className="text-base font-semibold text-[#102F45]">
                {formatSavedTutorCount(pageData.totalCount)}
              </h2>

              <div className="mt-6 space-y-5">
                {pageData.items.map((favourite) => {
                  const hourlyRate = formatHourlyRate(favourite.minHourlyRate);
                  const rating = formatRating(favourite.rating);

                  return (
                    <article
                      key={favourite.userId}
                      className="grid gap-6 rounded-xl border border-[#D9E2EC] bg-white p-5 shadow-sm lg:grid-cols-[minmax(0,1fr)_220px]"
                    >
                      <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
                        <FavouriteAvatar favourite={favourite} />
                        <div className="min-w-0">
                          <h3 className="text-2xl font-semibold text-[#102F45]">
                            {favourite.preferredName}
                          </h3>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#52677A]">
                            {rating ? (
                              <span className="inline-flex items-center gap-1 font-medium text-[#0F9F8F]">
                                <Star
                                  className="h-4 w-4 fill-[#0F9F8F] text-[#0F9F8F]"
                                  aria-hidden="true"
                                />
                                {rating}
                                {favourite.reviewCount ? (
                                  <span className="font-normal text-[#52677A]">
                                    ({favourite.reviewCount} reviews)
                                  </span>
                                ) : null}
                              </span>
                            ) : null}
                            {favourite.subjectSummary ? <span>{favourite.subjectSummary}</span> : null}
                            {favourite.levelSummary ? <span>{favourite.levelSummary}</span> : null}
                          </div>
                          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#31536A]">
                            {favourite.profileTitle ?? "View this tutor's profile to learn more about their teaching style, subjects and availability."}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {favourite.dbsChecked ? (
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E6F4F1] px-3 py-1.5 text-xs font-semibold text-[#102F45]">
                                <ShieldCheck className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
                                DBS Checked
                              </span>
                            ) : null}
                            {[
                              { label: "In person", value: favourite.offersInPerson },
                              { label: "Online", value: favourite.offersOnline },
                              { label: "Teacher", value: favourite.isTeacher },
                              { label: "Will travel", value: favourite.willTravel }
                            ].map((item) =>
                              item.value ? (
                                <span
                                  key={item.label}
                                  className="inline-flex items-center gap-1.5 rounded-md bg-[#E6F4F1] px-3 py-1.5 text-xs font-semibold text-[#0F9F8F]"
                                >
                                  <MapPin className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
                                  {item.label}
                                </span>
                              ) : null
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 lg:items-end">
                        <div className="text-left lg:text-right">
                          {hourlyRate ? (
                            <p className="text-2xl font-semibold text-[#102F45]">
                              {hourlyRate}
                              <span className="text-sm font-normal text-[#52677A]"> /hr</span>
                            </p>
                          ) : null}
                          {favourite.locationLabel ? (
                            <p className="mt-2 flex items-start gap-1.5 text-sm text-[#52677A] lg:justify-end">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{favourite.locationLabel}</span>
                            </p>
                          ) : null}
                        </div>

                        <div className="flex w-full flex-col gap-3 sm:w-auto">
                          <Button asChild className="w-full sm:min-w-40">
                            <Link href={`${favourite.profileHref}?returnTo=${encodeURIComponent(returnToHref)}`}>
                              View profile
                            </Link>
                          </Button>
                          <form
                            action={async () => {
                              "use server";
                              await toggleTutorFavouriteForSession(favourite.userId);
                            }}
                          >
                            <button
                              type="submit"
                              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#C8D6E2] bg-white px-4 text-sm font-semibold text-[#1c4966] shadow-sm transition hover:border-[#0F9F8F] hover:text-[#0F9F8F]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              Remove
                            </button>
                          </form>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-col gap-4 rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0F9F8F] shadow-sm">
                    <Heart className="h-6 w-6 fill-[#0F9F8F]" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-[#102F45]">
                      Tip: Shortlist your favourites
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-[#31536A]">
                      Save tutors you like to compare them easily and find the best match for your learning goals.
                    </p>
                  </div>
                </div>

                <Button asChild variant="outline" className="border-[#0F9F8F] bg-white text-[#0F9F8F] hover:bg-white">
                  <Link href="/tutor-search">
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Find more tutors
                  </Link>
                </Button>
              </div>
            </div>

          </div>
        )}

        {renderPagination(pageData.currentPage, pageData.totalPages)}
      </section>
    </main>
  );
}

export default async function MemberFavouritesPage({
  searchParams
}: MemberFavouritesPageProps) {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const requestedPage = readPageSearchParam((await searchParams).page);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  const pageData = await getMemberFavouritesPageData(sessionMember.userId, requestedPage, {
    isTutorView: roleFlags.isTutor
  });
  const returnToHref = buildMemberFavouritesPageHref(pageData.currentPage);

  if (pageData.mode === "favouritedByMembers") {
    return (
      <TutorFavouritesPage
        userId={sessionMember.userId}
        pageData={pageData}
        returnToHref={returnToHref}
      />
    );
  }

  return (
    <SavedTutorsPage
      userId={sessionMember.userId}
      pageData={pageData}
      returnToHref={returnToHref}
    />
  );
}
