type MemberPlaceholderPageProps = {
  title: string;
};

export function MemberPlaceholderPage({ title }: MemberPlaceholderPageProps) {
  return (
    <main className="flex-1">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Placeholder page. Content for this member area will be added here.
          </p>
        </div>
      </section>
    </main>
  );
}
