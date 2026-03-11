export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { resolveLegacyTutorSearchHref } from "@/lib/search/tutor-search-service";

type LegacyTutorSearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LegacyTutorSearchPage({
  searchParams
}: LegacyTutorSearchPageProps) {
  redirect(await resolveLegacyTutorSearchHref(await searchParams));
}
