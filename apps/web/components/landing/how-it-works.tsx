import { CalendarCheck2, MessageSquareMore, Search } from "lucide-react";

import { MarketingCtaBand } from "@/components/landing/marketing-cta-band";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { homeCtaBands, homeHowItWorksCopy } from "@/lib/marketing/landing-copy";

const stepIcons = [Search, MessageSquareMore, CalendarCheck2] as const;

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-primary py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow={homeHowItWorksCopy.eyebrow}
          title={homeHowItWorksCopy.title}
          description={homeHowItWorksCopy.description}
          tone="dark"
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {homeHowItWorksCopy.steps.map((step, index) => {
            const Icon = stepIcons[index];

            return (
              <Card
                key={step.title}
                className="h-full border-white/15 bg-white/95 text-foreground shadow-[0_24px_60px_-30px_rgba(8,24,35,0.55)]"
              >
                <CardHeader className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      {index + 1}
                    </span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>
                  <CardTitle className="text-xl leading-8 text-foreground">{step.title}</CardTitle>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-sm leading-7 text-muted-foreground">{step.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <MarketingCtaBand
          className="mt-10"
          title={homeCtaBands.mid.title}
          description={homeCtaBands.mid.description}
          primaryCta={homeCtaBands.mid.primaryCta}
        />
      </div>
    </section>
  );
}
