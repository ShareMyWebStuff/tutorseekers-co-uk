type SearchPageProps = {
  searchParams: Promise<{
    subjectId?: string;
    levelId?: string;
    mode?: string;
    postcode?: string;
  }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;

  return (
    <main className="flex-1">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-foreground">Search Results</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Placeholder results page. Wired query params are shown below.
          </p>

          <pre className="mt-5 overflow-x-auto rounded-md border bg-muted/20 p-4 text-xs">
            {JSON.stringify(params, null, 2)}
          </pre>
        </div>
      </section>
    </main>
  );
}

