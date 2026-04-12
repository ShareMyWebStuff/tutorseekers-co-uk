import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type MarketingBandCta = {
  label: string;
  href: string;
};

type MarketingCtaBandProps = {
  title: string;
  description: string;
  primaryCta: MarketingBandCta;
  secondaryCta?: MarketingBandCta;
  tone?: "light" | "dark";
  className?: string;
};

export function MarketingCtaBand({
  title,
  description,
  primaryCta,
  secondaryCta,
  tone = "light",
  className
}: MarketingCtaBandProps) {
  const isDark = tone === "dark";

  return (
    <Card
      className={cn(
        "border-primary/10 shadow-sm",
        isDark ? "bg-primary text-primary-foreground" : "bg-white",
        className
      )}
    >
      <CardContent className="flex flex-col gap-6 p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <h3 className={cn("text-balance text-3xl font-semibold", isDark ? "text-primary-foreground" : "text-foreground")}>
            {title}
          </h3>
          <p className={cn("mt-3 text-base leading-7", isDark ? "text-primary-foreground/85" : "text-muted-foreground")}>
            {description}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild variant={isDark ? "highlight" : "default"} size="lg" className="min-w-44">
            <Link href={primaryCta.href}>{primaryCta.label}</Link>
          </Button>

          {secondaryCta ? (
            <Button
              asChild
              variant="outline"
              size="lg"
              className={cn(
                "min-w-44",
                isDark
                  ? "border-white/20 bg-transparent text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                  : "border-primary/15 bg-white text-primary hover:bg-muted"
              )}
            >
              <Link href={secondaryCta.href}>{secondaryCta.label}</Link>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
