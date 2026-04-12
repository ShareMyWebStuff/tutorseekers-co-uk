import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ResetSentPage() {
  return (
    <main className="flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto w-full max-w-[1280px]">
        <section className="mx-auto w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-semibold">Check your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            If an account exists, we sent a password reset email.
          </p>
          <Button asChild className="mt-6 w-full">
            <Link href="/auth/sign-in">Back to sign in</Link>
          </Button>
        </section>
      </div>
    </main>
  );
}
