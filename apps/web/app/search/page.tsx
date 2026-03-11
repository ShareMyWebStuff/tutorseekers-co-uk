export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { resolveLegacyTutorSearchHref } from "@/lib/search/tutor-search-service";

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  redirect(await resolveLegacyTutorSearchHref(await searchParams));
}
