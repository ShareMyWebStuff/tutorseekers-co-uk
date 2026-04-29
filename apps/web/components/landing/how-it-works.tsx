import { CalendarCheck2, MessageSquareMore, Search } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { homeHowItWorksCopy } from "@/lib/marketing/landing-copy";

const stepIcons = [Search, MessageSquareMore, CalendarCheck2] as const;
const stepPillClasses = ["bg-brand-accent text-[#0B2A3A]", "bg-[#1FA7A0] text-white", "bg-[#0B2A3A] text-white"] as const;
const stepIconClasses = ["bg-brand-accent/16 text-[#A97A00]", "bg-[#1FA7A0]/10 text-[#1FA7A0]", "bg-[#0B2A3A]/8 text-[#0B2A3A]"] as const;

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-[#D9E2EC] bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow={homeHowItWorksCopy.eyebrow}
          title={
            <>
              Three simple steps to <span className="text-[#1FA7A0]">get tutoring moving</span>
            </>
          }
          description={homeHowItWorksCopy.description}
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {homeHowItWorksCopy.steps.map((step, index) => {
            const Icon = stepIcons[index];

            return (
              <Card
                key={step.title}
                className="h-full border-[#D9E2EC] bg-white text-foreground shadow-[0_24px_60px_-30px_rgba(11,42,58,0.25)]"
              >
                <CardHeader className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${stepPillClasses[index]}`}>
                      {index + 1}
                    </span>
                    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stepIconClasses[index]}`}>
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

      </div>
    </section>
  );
}
