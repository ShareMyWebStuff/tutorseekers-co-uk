import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="flex-1 bg-background px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-center">
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
