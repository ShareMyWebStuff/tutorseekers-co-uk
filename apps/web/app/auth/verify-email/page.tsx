import { VerifyEmailClient } from "@/components/auth/verify-email-client";

type VerifyEmailPageProps = {
  searchParams: Promise<{
    error?: string;
    email?: string;
    source?: "signup" | "signin";
    sent?: string;
  }>;
};

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const params = await searchParams;

  return (
    <main className="flex-1 bg-background px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-center">
        <VerifyEmailClient
          initialError={params.error ?? null}
          initialEmail={params.email ?? null}
          initialSource={params.source === "signup" || params.source === "signin" ? params.source : null}
          initialSent={params.sent === "1"}
        />
      </div>
    </main>
  );
}
