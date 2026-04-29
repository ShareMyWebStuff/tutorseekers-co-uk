"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { marketingCompactPrimaryCtaClass } from "@/lib/marketing/cta-styles";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "");

    const redirectTo = `${window.location.origin}/auth/reset-password`;

    const { error: resetError } = await authClient.requestPasswordReset({
      email,
      redirectTo
    });

    if (resetError) {
      setError(resetError.message || "Unable to request password reset.");
      setIsLoading(false);
      return;
    }

    router.push("/auth/reset-sent");
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.12)] sm:p-7">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">Account help</p>
      <h1 className="mt-2 text-3xl font-semibold text-foreground">Forgot password</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        We will email a reset link if your account exists.
      </p>

      {error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form className="mt-6 space-y-3" onSubmit={onSubmit}>
        <Input name="email" type="email" placeholder="Email" required />
        <Button type="submit" className={`w-full ${marketingCompactPrimaryCtaClass}`} disabled={isLoading}>
          {isLoading ? "Sending..." : "Send reset link"}
        </Button>
      </form>
    </div>
  );
}
