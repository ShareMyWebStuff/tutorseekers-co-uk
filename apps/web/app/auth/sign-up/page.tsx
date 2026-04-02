import { SignUpWizard } from "@/components/auth/sign-up-wizard";

export default function SignUpPage() {
  return (
    <main className="flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto w-full max-w-[1280px]">
        <SignUpWizard />
      </div>
    </main>
  );
}
