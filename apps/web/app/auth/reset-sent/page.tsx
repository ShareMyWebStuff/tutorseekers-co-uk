import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ResetSentPage() {
  return (
    <main className="mx-auto w-full max-w-[1280px] p-6 sm:p-8">
      <section className="mx-auto w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-semibold">Check your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          If an account exists, we sent a password reset email.
        </p>
        <Button asChild className="mt-6 w-full">
          <Link href="/auth/sign-in">Back to sign in</Link>
        </Button>
      </section>
    </main>
  );
}