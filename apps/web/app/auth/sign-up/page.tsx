import { cookies } from "next/headers";

import { SignUpWizard } from "@/components/auth/sign-up-wizard";
import {
  GOOGLE_PENDING_SIGNUP_COOKIE,
  type PendingGoogleSignup,
  verifyPendingGoogleSignupToken
} from "@/lib/auth/google-auth-flow";

type SignUpPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "string" && item.trim().length > 0);
    return first?.trim() ?? null;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
}

function normalizeAccountType(value: string | null): "P" | "S" | "T" | undefined {
  if (value === "P" || value === "S" || value === "T") {
    return value;
  }

  return undefined;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const params = await searchParams;
  const accountType = normalizeAccountType(readSearchParam(params.accountType));
  const redirectTo = readSearchParam(params.redirectTo);
  const googleRegistrationRequired = readSearchParam(params.googleRegistration) === "1";
  const googleExpired = readSearchParam(params.googleExpired) === "1";
  const shouldResumeGoogleRegistration = googleRegistrationRequired || googleExpired;

  let pendingGoogleSignup: PendingGoogleSignup | null = null;

  if (shouldResumeGoogleRegistration) {
    try {
      const cookieStore = await cookies();
      const pendingToken = cookieStore.get(GOOGLE_PENDING_SIGNUP_COOKIE)?.value;
      if (pendingToken) {
        pendingGoogleSignup = await verifyPendingGoogleSignupToken(pendingToken);
      }
    } catch {
      pendingGoogleSignup = null;
    }
  }

  return (
    <main className="flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto w-full max-w-[1280px]">
        <SignUpWizard
          initialAccountType={accountType}
          redirectTo={redirectTo}
          pendingGoogleSignup={pendingGoogleSignup}
          googleRegistrationRequired={googleRegistrationRequired}
          googleExpired={googleExpired || (googleRegistrationRequired && !pendingGoogleSignup)}
        />
      </div>
    </main>
  );
}
