import Link from "next/link";
import { headers } from "next/headers";

import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";

export default async function Page() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <main className="mx-auto w-full max-w-[1280px] p-6 sm:p-8">
      <section className="rounded-xl border bg-card p-6">
        <h1 className="text-2xl font-semibold">TutorSeekers</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          BetterAuth + Resend + React Email integration is configured.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/auth/sign-in">Sign In</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/auth/sign-up">Sign Up</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/database-deploy">DB Example</Link>
          </Button>
        </div>

        <pre className="mt-6 overflow-x-auto rounded-md border bg-muted/20 p-4 text-xs">
          {JSON.stringify(session, null, 2)}
        </pre>
      </section>
    </main>
  );
}