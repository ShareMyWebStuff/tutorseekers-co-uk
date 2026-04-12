import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { MarketingSectionHeading } from "./marketing-section-heading";

export type MarketingFeatureGridItem = {
  title: string;
  description: string;
  icon: LucideIcon;
  href?: string;
  ctaLabel?: string;
};

type MarketingFeatureGridSectionProps = {
  eyebrow: string;
  title: string;
  description: string;
  items: MarketingFeatureGridItem[];
  columns?: 3 | 4;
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
  columns = 4
}: MarketingFeatureGridSectionProps) {
  return (
    <>
      <MarketingSectionHeading eyebrow={eyebrow} title={title} description={description} />

      <div className={`mt-10 grid gap-5 md:grid-cols-2 ${columnClasses[columns]}`}>
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.title} className="h-full border-primary/10 bg-white shadow-sm">
              <CardHeader className="space-y-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </span>
                <CardTitle className="text-2xl leading-8 text-foreground">{item.title}</CardTitle>
              </CardHeader>

              <CardContent className="flex h-full flex-col pt-0">
                <p className="text-sm leading-7 text-muted-foreground">{item.description}</p>

                {item.href && item.ctaLabel ? (
                  <Button
                    asChild
                    variant="outline"
                    className="mt-6 w-full border-primary/15 bg-white text-primary hover:bg-muted"
                  >
                    <Link href={item.href}>{item.ctaLabel}</Link>
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
