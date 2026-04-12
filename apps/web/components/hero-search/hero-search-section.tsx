import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { homeHeroCopy } from "@/lib/marketing/landing-copy";

import { HeroSearchForm } from "./hero-search-form";

export function HeroSearchSection() {
  return (
    <section className="relative isolate overflow-hidden bg-background">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="max-w-none">
          <div className="inline-flex items-center rounded-full border border-primary/10 bg-white/85 px-4 py-2 text-sm font-medium text-primary shadow-sm">
            {homeHeroCopy.eyebrow}
          </div>

          <h1 className="mt-6 max-w-none text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[4.35rem] lg:leading-[1.02]">
            {homeHeroCopy.title}
          </h1>
        </div>

        <Card className="mt-8 w-full rounded-[32px] border-primary/10 bg-white/94 shadow-[0_28px_80px_-34px_rgba(22,56,76,0.28)] backdrop-blur-sm">
          <CardContent className="p-6 sm:p-7 lg:p-8">
            <div className="max-w-2xl">
              <h2 className="text-xl font-semibold text-foreground sm:text-2xl">Start your tutor search</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
                Search by subject, level and location / online.
              </p>
            </div>

            <div id="hero-search" className="mt-6">
              <HeroSearchForm />
            </div>
          </CardContent>
        </Card>

        <div className="mt-8 max-w-6xl">
          <p className="text-lg leading-8 text-muted-foreground">{homeHeroCopy.description}</p>
          <p className="mt-4 max-w-4xl text-sm leading-6 text-muted-foreground">{homeHeroCopy.helper}</p>
        </div>
      </div>

    </section>
  );
}
