import { HelloCard } from "@acme/ui";

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50 p-10 text-slate-900">
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight">npm + Turborepo + Next.js</h1>
        <p className="text-slate-600">App Router, TypeScript, ESLint, Tailwind CSS, and shared workspace packages.</p>
        <HelloCard />
      </section>
    </main>
  );
}