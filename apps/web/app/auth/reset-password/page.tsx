import { ResetPasswordForm } from "@/components/auth/reset-password-form";

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = params.token ?? null;

  return (
    <main className="mx-auto w-full max-w-[1280px] p-6 sm:p-8">
      <ResetPasswordForm token={token} />
    </main>
  );
}