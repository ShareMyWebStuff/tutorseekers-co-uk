import { BadgeCheck, CalendarClock, ListChecks, ShieldCheck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { homeHeroCopy } from "@/lib/marketing/landing-copy";

import { HeroSearchForm } from "./hero-search-form";

const heroTrustIcons = [BadgeCheck, CalendarClock, ShieldCheck, ListChecks] as const;

export function HeroSearchSection() {
  const highlightedTitle = homeHeroCopy.title.split("real availability");

  return (
    <section className="relative isolate overflow-hidden bg-[#0B2A3A]">
      <div className="mx-auto w-full max-w-[1280px] px-4 pb-14 pt-10 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pb-20 lg:pt-14">
        <div className="relative z-10 max-w-none">
          {/* <div className="inline-flex items-center rounded-full border border-[#1FA7A0] bg-[#0B2A3A] px-4 py-2 text-sm font-medium text-[#1FA7A0] shadow-sm">
            {homeHeroCopy.eyebrow}
          </div> */}

          <h1 className="mt-6 max-w-none text-balance text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-[4.35rem] lg:leading-[1.02]">
            {highlightedTitle[0]}
            <span className="text-[#1FA7A0]">real availability</span>
            {highlightedTitle[1]}
          </h1>
        </div>

        <Card className="relative z-10 mt-8 w-full rounded-[32px] border-white/10 bg-white shadow-[0_28px_80px_-34px_rgba(11,42,58,0.45)]">
          <CardContent className="p-6 sm:p-7 lg:p-8">
            <div className="max-w-2xl">
              <h2 className="text-xl font-semibold text-foreground sm:text-2xl">Start your tutor search</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                Search by subject, level and location to compare tutors more clearly.
              </p>
            </div>

            <div id="hero-search" className="mt-6">
              <HeroSearchForm helperText={homeHeroCopy.ctaNote} />
            </div>
          </CardContent>
        </Card>

        <div className="relative z-10 mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {homeHeroCopy.trustPoints.map((point, index) => {
            const Icon = heroTrustIcons[index];

            return (
              <div
                key={point}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#10394A]/85 px-4 py-3"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/6 text-[#1FA7A0]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-medium leading-6 text-[#F7F4EF]">{point}</p>
              </div>
            );
          })}
        </div>

        <div className="relative z-10 mt-8 max-w-5xl">
          <p className="text-lg leading-8 text-white/92 sm:text-xl">{homeHeroCopy.description}</p>
          <p className="mt-3 max-w-4xl text-sm leading-6 text-[#F7F4EF]/78 sm:text-base">{homeHeroCopy.helper}</p>
        </div>
      </div>
    </section>
  );
}
