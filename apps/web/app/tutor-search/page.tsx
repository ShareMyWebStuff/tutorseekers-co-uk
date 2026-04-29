export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { TutorSearchCard } from "@/components/search/tutor-search-card";
import { TutorSearchForm } from "@/components/search/tutor-search-form";
import { TutorSearchPagination } from "@/components/search/tutor-search-pagination";
import { buildTutorSearchHref } from "@/lib/search/tutor-search-shared";
import { getTutorSearchPageData } from "@/lib/search/tutor-search-service";

type TutorSearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TutorSearchPage({
  searchParams
}: TutorSearchPageProps) {
  const pageData = await getTutorSearchPageData(await searchParams);
  const returnHref = buildTutorSearchHref(pageData.criteria);
  const searchTitle = pageData.selectedSubject
    ? `${pageData.selectedSubject.subject}${pageData.selectedLevelLabel ? ` ${pageData.selectedLevelLabel}` : ""} Tutors`
    : pageData.selectedLevelLabel
      ? `${pageData.selectedLevelLabel} Tutors`
      : "Tutor Search";
  const searchDescription = pageData.selectedLevelLabel
    ? `Currently showing tutors for ${pageData.selectedLevelLabel}. Refine the results by subject, level, location, and weekly availability.`
    : "Search by subject, level, location, and lesson start date, then refine the results with filters and weekly availability.";

  return (
    <main className="flex-1 bg-background py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1680px] space-y-6 px-4 md:px-6">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">Tutor search</p>
          <h1 className="text-3xl font-semibold text-foreground">{searchTitle}</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {searchDescription}
          </p>
        </div>

        <TutorSearchForm
          variant="filters"
          initialCriteria={pageData.criteria}
          initialSubject={pageData.selectedSubject}
          initialLevels={pageData.levelOptions}
        />

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-[#1c4966]">
              {pageData.totalCount} tutor{pageData.totalCount === 1 ? "" : "s"} found
            </p>
            <p className="text-sm text-muted-foreground">
              Page {pageData.currentPage} of {pageData.totalPages}
            </p>
          </div>

          <TutorSearchPagination
            criteria={pageData.criteria}
            currentPage={pageData.currentPage}
            totalPages={pageData.totalPages}
          />
        </div>

        {pageData.results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d4dce4] bg-white p-8 text-center">
            <h2 className="text-xl font-semibold text-[#1c4966]">No tutors matched this search</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Try widening the subject level, removing the location filter, or broadening the price range.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pageData.results.map((tutor) => (
              <TutorSearchCard
                key={tutor.userId}
                tutor={tutor}
                returnHref={returnHref}
              />
            ))}
          </div>
        )}

        <TutorSearchPagination
          criteria={pageData.criteria}
          currentPage={pageData.currentPage}
          totalPages={pageData.totalPages}
        />
      </section>
    </main>
  );
}
