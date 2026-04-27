import Link from "next/link";
import { ArrowRight, BadgeCheck, GraduationCap, IdCard, ShieldCheck, UserCheck } from "lucide-react";

import { homeVerificationCopy } from "@/lib/marketing/landing-copy";

const verificationIcons = [IdCard, GraduationCap, ShieldCheck, UserCheck] as const;

export function TutorVerificationSection() {
  return (
    <section className="border-b border-[#D9E2EC] bg-white py-14 sm:py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#1FA7A0]">
            {homeVerificationCopy.eyebrow}
          </p>
          <h2 className="mt-3 text-balance text-3xl font-semibold text-foreground sm:text-4xl">
            Every tutor is <span className="text-[#1FA7A0]">carefully checked</span> before joining
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">
            {homeVerificationCopy.description}
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_1.35fr]">
          {homeVerificationCopy.steps.map((step, index) => {
            const Icon = verificationIcons[index];

            return (
              <div key={step.title} className="relative">
                <div className="h-full rounded-xl border border-[#D9E2EC] bg-white px-5 pb-6 pt-9 text-center shadow-[0_12px_30px_rgba(11,42,58,0.05)]">
                  <span className="absolute left-1/2 top-0 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#1FA7A0] text-sm font-semibold text-white shadow-sm">
                    {index + 1}
                  </span>
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1FA7A0]/10 text-[#1FA7A0]">
                    <Icon className="h-9 w-9" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{step.description}</p>
                </div>

                {index < homeVerificationCopy.steps.length - 1 ? (
                  <ArrowRight
                    className="absolute -right-5 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 text-[#9AAFC1] lg:block"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
            );
          })}

          <div className="rounded-xl border border-[#D9E2EC] bg-[#E6F6F5] p-6 shadow-[0_12px_30px_rgba(11,42,58,0.05)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1FA7A0] text-white">
              <BadgeCheck className="h-7 w-7" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-lg font-semibold text-foreground">{homeVerificationCopy.commitment.title}</h3>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {homeVerificationCopy.commitment.description}
            </p>
            <Link
              href={homeVerificationCopy.commitment.href}
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#1FA7A0] underline-offset-4 transition-colors hover:underline"
            >
              {homeVerificationCopy.commitment.cta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
