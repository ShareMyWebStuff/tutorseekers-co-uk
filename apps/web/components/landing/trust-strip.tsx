import Link from "next/link";
import { MessageSquareText, SearchCheck, Star } from "lucide-react";

import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { marketingPrimaryCtaClass } from "@/lib/marketing/cta-styles";
import { homeConfidenceSectionCopy } from "@/lib/marketing/landing-copy";

const confidenceIcons = [SearchCheck, Star, MessageSquareText] as const;
const confidenceAccentClasses = [
  "bg-[#1FA7A0]/10 text-[#1FA7A0]",
  "bg-[#F2C94C]/18 text-[#A97A00]",
  "bg-[#0B2A3A]/8 text-[#0B2A3A]"
] as const;

export function TrustStripSection() {
  return (
    <section className="border-y border-[#D9E2EC] bg-[#F5F7FA] py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow={homeConfidenceSectionCopy.eyebrow}
          title={
            <>
              <span className="text-[#1FA7A0]">Shortlist tutors</span> in minutes
            </>
          }
          description={homeConfidenceSectionCopy.description}
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {homeConfidenceSectionCopy.items.map((item, index) => {
            const Icon = confidenceIcons[index];

            return (
              <Card key={item.title} className="h-full border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
                <CardHeader className="space-y-4">
                  <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${confidenceAccentClasses[index]}`}>
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-2xl leading-8 text-foreground">{item.title}</CardTitle>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-sm leading-7 text-muted-foreground">{item.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center">
          <Button
            asChild
            size="lg"
            className={`min-w-[15rem] ${marketingPrimaryCtaClass}`}
          >
            <Link
              href={homeConfidenceSectionCopy.primaryCta.href}
              title={homeConfidenceSectionCopy.primaryCta.title}
              aria-label={homeConfidenceSectionCopy.primaryCta.ariaLabel}
            >
              {homeConfidenceSectionCopy.primaryCta.label}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
