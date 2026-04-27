import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  marketingPrimaryCtaClass,
  marketingSecondaryCtaClass,
  marketingTertiaryLinkClass
} from "@/lib/marketing/cta-styles";
import { cn } from "@/lib/utils";

import { MarketingSectionHeading } from "./marketing-section-heading";

export type MarketingFeatureGridItem = {
  title: React.ReactNode;
  description: string;
  icon: LucideIcon;
  href?: string;
  ctaLabel?: string;
  ctaTone?: "primary" | "secondary" | "tertiary";
};

type MarketingFeatureGridSectionProps = {
  eyebrow: string;
  title: string;
  description: string;
  items: MarketingFeatureGridItem[];
  columns?: 3 | 4;
  gridClassName?: string;
  headingTone?: "light" | "dark";
  showHeading?: boolean;
};

const columnClasses: Record<NonNullable<MarketingFeatureGridSectionProps["columns"]>, string> = {
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4"
};

export function MarketingFeatureGridSection({
  eyebrow,
  title,
  description,
  items,
  columns = 4,
  gridClassName,
  headingTone = "light",
  showHeading = true
}: MarketingFeatureGridSectionProps) {
  return (
    <>
      {showHeading ? (
        <MarketingSectionHeading eyebrow={eyebrow} title={title} description={description} tone={headingTone} />
      ) : null}

      <div className={cn("mt-10 grid gap-5 md:grid-cols-2", columnClasses[columns], gridClassName)}>
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.title} className="h-full border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
              <CardHeader className="space-y-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1FA7A0]/10 text-[#1FA7A0]">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </span>
                <CardTitle className="text-2xl leading-8 text-foreground">{item.title}</CardTitle>
              </CardHeader>

              <CardContent className="flex h-full flex-col pt-0">
                <p className="text-sm leading-7 text-muted-foreground">{item.description}</p>

                {item.href && item.ctaLabel ? (
                  item.ctaTone === "primary" ? (
                    <Button asChild className={cn("mt-8 w-full", marketingPrimaryCtaClass)}>
                      <Link href={item.href}>{item.ctaLabel}</Link>
                    </Button>
                  ) : item.ctaTone === "secondary" ? (
                    <Button asChild variant="outline" className={cn("mt-8 w-full", marketingSecondaryCtaClass)}>
                      <Link href={item.href}>{item.ctaLabel}</Link>
                    </Button>
                  ) : (
                    <Link href={item.href} className={cn("mt-8 w-fit", marketingTertiaryLinkClass)}>
                      {item.ctaLabel}
                    </Link>
                  )
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
