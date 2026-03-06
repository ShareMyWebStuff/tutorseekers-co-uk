export default function ProfileLanguagesLoading() {
  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <div className="mx-auto w-full max-w-[980px] rounded-xl border border-[#d4dce4] bg-card p-6 shadow-sm">
          <div className="mx-auto h-8 w-40 animate-pulse rounded bg-[#e8eef5]" />
          <div className="mt-6 h-4 w-full animate-pulse rounded bg-[#eef4fa]" />
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-10 animate-pulse rounded bg-[#eef4fa]" />
            <div className="h-10 animate-pulse rounded bg-[#eef4fa]" />
            <div className="h-10 animate-pulse rounded bg-[#eef4fa]" />
            <div className="h-10 animate-pulse rounded bg-[#eef4fa]" />
          </div>
          <div className="mt-8 h-48 animate-pulse rounded bg-[#eef4fa]" />
        </div>
      </section>
    </main>
  );
}
