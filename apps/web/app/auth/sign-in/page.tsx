import { SignInForm } from "@/components/auth/sign-in-form";
import { BarChart3, CalendarCheck, MessageCircle, ShieldCheck } from "lucide-react";

type SignInPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(
  value: string | string[] | undefined
): string | null {
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "string" && item.trim().length > 0);
    return first?.trim() ?? null;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const redirectTo = readSearchParam(params.redirectTo);
  const googleError = readSearchParam(params.googleError);
  const resetState = readSearchParam(params.reset) === "success" ? "success" : null;
  const verificationState =
    readSearchParam(params.alreadyVerified) === "1"
      ? "already-verified"
      : readSearchParam(params.verified) === "1"
        ? "verified"
        : null;

  return (
    <main className="flex-1 bg-background">
      <div>
        <div className="mx-auto grid w-full max-w-[1280px] gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.72fr)] lg:items-center lg:px-8">
          <section className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#1FA7A0]">
              Welcome back
            </p>
            <h1 className="mt-4 max-w-2xl text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.8rem] lg:leading-[1.04]">
              Welcome back - pick up where <span className="text-[#1FA7A0]">you left off.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Manage your lessons, track your progress and keep everything organised in one place.
            </p>

            <div className="mt-7 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: CalendarCheck,
                  title: "Upcoming lessons at a glance",
                  description: "See your schedule and never miss a lesson."
                },
                {
                  icon: MessageCircle,
                  title: "Messages and student updates",
                  description: "All your conversations in one place."
                },
                {
                  icon: BarChart3,
                  title: "Track your progress and performance",
                  description: "See how you're growing and where to focus."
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
              <span>Everything you need - without the back and forth.</span>
            </div>
          </section>

          <SignInForm
            redirectTo={redirectTo}
            verificationState={verificationState}
            googleError={googleError === "linking" || googleError === "failed" ? googleError : null}
            resetState={resetState}
          />
        </div>
      </div>
    </main>
  );
}
