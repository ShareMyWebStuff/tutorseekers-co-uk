export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";

import { buildTutorSearchHref, parseTutorSearchParams } from "@/lib/search/tutor-search-shared";
import { getTutorSearchSubjectBySlug } from "@/lib/search/tutor-search-service";

type SubjectTutorSearchPageProps = {
  params: Promise<{ subjectSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SubjectTutorSearchPage({
  params,
  searchParams
}: SubjectTutorSearchPageProps) {
  const { subjectSlug } = await params;
  const selectedSubject = await getTutorSearchSubjectBySlug(subjectSlug);

  if (!selectedSubject) {
    notFound();
  }

  const criteria = parseTutorSearchParams(await searchParams);

  redirect(
    buildTutorSearchHref({
      ...criteria,
      subjectSlug: selectedSubject.slug
    })
  );
}
