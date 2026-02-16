import { VerifyEmailClient } from "@/components/auth/verify-email-client";

type VerifyEmailPageProps = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  const params = await searchParams;

  return (
    <main className="mx-auto w-full max-w-[1280px] p-6 sm:p-8">
      <VerifyEmailClient token={params.token ?? null} initialError={params.error ?? null} />
    </main>
  );
}