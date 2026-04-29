import { cookies } from "next/headers";
import { CalendarCheck, Search, ShieldCheck, UserPlus } from "lucide-react";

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
    <main className="flex-1 bg-background">
      <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.72fr)] lg:items-center lg:px-8">
        <section className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#1FA7A0]">
            Create account
          </p>
          <h1 className="mt-4 max-w-2xl text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.8rem] lg:leading-[1.04]">
            Join TutorSeekers - start with <span className="text-[#1FA7A0]">confidence.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            Create your account, choose how you want to use TutorSeekers and keep your learning or
            tutoring organised from day one.
          </p>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: UserPlus,
                title: "Choose your account",
                description: "Set up as a parent, student or tutor in a few clear steps."
              },
              {
                icon: Search,
                title: "Get ready to connect",
                description: "Share the details that help TutorSeekers match the right people."
              },
              {
                icon: CalendarCheck,
                title: "Keep everything organised",
                description: "Manage lessons, messages and progress from one secure place."
              }
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="border-[#D9E2EC] md:border-r md:pr-5 md:last:border-r-0"
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#1FA7A0]/10 text-[#1FA7A0]">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="mt-4 text-base font-semibold leading-6 text-foreground">{item.title}</h2>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#E6F6F5] px-4 py-3 text-sm text-foreground">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#1FA7A0]" aria-hidden="true" />
            <span>Secure sign up - your details stay protected.</span>
          </div>
        </section>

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
