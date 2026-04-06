export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft, FaUserCircle } from "react-icons/fa";

import { EmptyState } from "@/components/member/profile/empty-state";
import { Button } from "@/components/ui/button";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getMemberFavouritesPageData } from "@/lib/member/favourites-service";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberFavouritesPageProps = {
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

function buildMemberFavouritesPageHref(page: number): string {
  return page <= 1 ? "/member/favourites" : `/member/favourites?page=${page}`;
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

function renderPagination(currentPage: number, totalPages: number, mode: "savedTutors" | "favouritedByMembers") {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPageList(currentPage, totalPages);
  const previousPage = currentPage > 1 ? currentPage - 1 : null;
  const nextPage = currentPage < totalPages ? currentPage + 1 : null;

  return (
    <nav
      aria-label={mode === "favouritedByMembers" ? "Members who favourited you pages" : "Favourite tutors pages"}
      className="flex flex-wrap items-center gap-2"
    >
      <Link
        href={previousPage ? buildMemberFavouritesPageHref(previousPage) : "#"}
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
            href={buildMemberFavouritesPageHref(page)}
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
        href={nextPage ? buildMemberFavouritesPageHref(nextPage) : "#"}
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

function getIntroCopy(mode: "savedTutors" | "favouritedByMembers"): string {
  return mode === "favouritedByMembers"
    ? "See which parents and students have favourited your tutor profile."
    : "Review the tutors you have saved, then jump back into their profiles when you are ready to message or book.";
}

function getCountCopy(mode: "savedTutors" | "favouritedByMembers", totalCount: number): string {
  if (mode === "favouritedByMembers") {
    return `${totalCount} member${totalCount === 1 ? "" : "s"} ${
      totalCount === 1 ? "has" : "have"
    } favourited your tutor profile`;
  }

  return `${totalCount} favourite tutor${totalCount === 1 ? "" : "s"}`;
}

function getEmptyMessage(mode: "savedTutors" | "favouritedByMembers"): string {
  return mode === "favouritedByMembers"
    ? "No parents or students have favourited your tutor profile yet."
    : "You have not favourited any tutors yet.";
}

function getFallbackProfileTitle(mode: "savedTutors" | "favouritedByMembers"): string {
  return mode === "favouritedByMembers" ? "Member profile" : "Tutor profile";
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
          <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Favourites</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {getIntroCopy(pageData.mode)}
          </p>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-[#1c4966]">
              {getCountCopy(pageData.mode, pageData.totalCount)}
            </p>
            <p className="text-sm text-muted-foreground">
              Page {pageData.currentPage} of {pageData.totalPages}
            </p>
          </div>

          {renderPagination(pageData.currentPage, pageData.totalPages, pageData.mode)}
        </div>

        {pageData.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d4dce4] bg-white p-8">
            <EmptyState message={getEmptyMessage(pageData.mode)} />
          </div>
        ) : (
          <div className="space-y-4">
            {pageData.items.map((favourite) => (
              <article
                key={favourite.userId}
                className="flex flex-col gap-4 rounded-2xl border border-[#d4dce4] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#d4dce4] bg-[#eef4fa]">
                    {favourite.profilePhotoUrl ? (
                      <Image
                        src={favourite.profilePhotoUrl}
                        alt={`${favourite.preferredName} profile`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef4fa] to-[#dde9f4]">
                        <FaUserCircle className="h-10 w-10 text-[#86a4bd]" aria-hidden="true" />
                        <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#1c4966]">
                          {getInitials(favourite.preferredName)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-[#1c4966]">
                      {favourite.preferredName}
                    </h2>
                    {pageData.mode === "favouritedByMembers" && favourite.accountTypeLabel ? (
                      <p className="mt-1 text-sm font-medium text-[#1c4966]">
                        {favourite.accountTypeLabel}
                      </p>
                    ) : null}
                    <p className="mt-1 text-sm text-muted-foreground">
                      {favourite.profileTitle ?? getFallbackProfileTitle(pageData.mode)}
                    </p>
                  </div>
                </div>

                <Button asChild className="sm:shrink-0">
                  <Link href={`${favourite.profileHref}?returnTo=${encodeURIComponent(returnToHref)}`}>
                    View profile
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        )}

        {renderPagination(pageData.currentPage, pageData.totalPages, pageData.mode)}
      </section>
    </main>
  );
}
