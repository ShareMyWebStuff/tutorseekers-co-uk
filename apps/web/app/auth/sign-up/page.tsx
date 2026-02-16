import { SignUpWizard } from "@/components/auth/sign-up-wizard";

export default function SignUpPage() {
  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <SignUpWizard />
    </main>
  );
}