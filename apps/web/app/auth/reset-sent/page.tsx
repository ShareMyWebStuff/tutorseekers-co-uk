import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ResetSentPage() {
  return (
    <main className="flex-1 bg-background px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-center">
        <section className="mx-auto w-full max-w-md rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.12)] sm:p-7">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">Password reset</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Check your email</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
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
