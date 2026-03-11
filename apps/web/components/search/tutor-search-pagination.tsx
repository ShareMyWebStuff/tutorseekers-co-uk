import Link from "next/link";

import { buildTutorSearchHref, type TutorSearchCriteria } from "@/lib/search/tutor-search-shared";
import { cn } from "@/lib/utils";

type TutorSearchPaginationProps = {
  criteria: TutorSearchCriteria;
  currentPage: number;
  totalPages: number;
};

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

export function TutorSearchPagination({
  criteria,
  currentPage,
  totalPages
}: TutorSearchPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildPageList(currentPage, totalPages);
  const previousPage = currentPage > 1 ? currentPage - 1 : null;
  const nextPage = currentPage < totalPages ? currentPage + 1 : null;

  return (
    <nav aria-label="Tutor search pages" className="flex flex-wrap items-center gap-2">
      <Link
        href={previousPage ? buildTutorSearchHref({ ...criteria, page: previousPage }) : "#"}
        aria-disabled={!previousPage}
        className={cn(
          "inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium",
          previousPage
            ? "border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
            : "pointer-events-none border-[#e3e8ee] bg-[#f8fafc] text-muted-foreground"
        )}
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
            href={buildTutorSearchHref({ ...criteria, page })}
            aria-current={page === currentPage ? "page" : undefined}
            className={cn(
              "inline-flex h-10 min-w-10 items-center justify-center rounded-md border px-3 text-sm font-medium",
              page === currentPage
                ? "border-[#1c4966] bg-[#1c4966] text-white"
                : "border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
            )}
          >
            {page}
          </Link>
        )
      )}

      <Link
        href={nextPage ? buildTutorSearchHref({ ...criteria, page: nextPage }) : "#"}
        aria-disabled={!nextPage}
        className={cn(
          "inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium",
          nextPage
            ? "border-[#d4dce4] bg-white text-[#1c4966] hover:bg-[#f8fafc]"
            : "pointer-events-none border-[#e3e8ee] bg-[#f8fafc] text-muted-foreground"
        )}
      >
        Next
      </Link>
    </nav>
  );
}
