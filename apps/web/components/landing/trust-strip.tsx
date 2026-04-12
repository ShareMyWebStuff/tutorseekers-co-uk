import Link from "next/link";
import { MessageSquareText, SearchCheck, Star } from "lucide-react";

import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { homeConfidenceSectionCopy } from "@/lib/marketing/landing-copy";

const confidenceIcons = [SearchCheck, Star, MessageSquareText] as const;

export function TrustStripSection() {
  return (
    <section className="border-y border-primary/10 bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow={homeConfidenceSectionCopy.eyebrow}
          title={homeConfidenceSectionCopy.title}
          description={homeConfidenceSectionCopy.description}
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {homeConfidenceSectionCopy.items.map((item, index) => {
            const Icon = confidenceIcons[index];

            return (
              <Card key={item.title} className="h-full border-primary/10 bg-muted/40 shadow-sm">
                <CardHeader className="space-y-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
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
          <Button asChild size="lg" className="min-w-48">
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
