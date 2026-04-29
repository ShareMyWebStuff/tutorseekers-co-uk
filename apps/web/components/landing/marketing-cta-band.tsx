import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  marketingPrimaryCtaClass,
  marketingSecondaryCtaClass,
  marketingSecondaryCtaOnDarkClass
} from "@/lib/marketing/cta-styles";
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
  supportingNote?: string;
  tone?: "light" | "dark";
  className?: string;
  ctaSize?: "default" | "lg";
  primaryCtaClassName?: string;
};

export function MarketingCtaBand({
  title,
  description,
  primaryCta,
  secondaryCta,
  supportingNote,
  tone = "light",
  className,
  ctaSize = "lg",
  primaryCtaClassName = marketingPrimaryCtaClass
}: MarketingCtaBandProps) {
  const isDark = tone === "dark";

  return (
    <Card
      className={cn(
        "border-[#D9E2EC] shadow-[0_10px_30px_rgba(0,0,0,0.05)]",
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

        <div className="flex flex-col gap-3 sm:items-end">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <Button
              asChild
              size={ctaSize}
              className={cn(ctaSize === "lg" ? "min-w-[13rem]" : "min-w-[10rem]", primaryCtaClassName)}
            >
              <Link href={primaryCta.href}>{primaryCta.label}</Link>
            </Button>

            {secondaryCta ? (
              <Button
                asChild
                variant="outline"
                size={ctaSize}
                className={cn(
                  "min-w-[10rem]",
                  isDark
                    ? marketingSecondaryCtaOnDarkClass
                    : marketingSecondaryCtaClass
                )}
              >
                <Link href={secondaryCta.href}>{secondaryCta.label}</Link>
              </Button>
            ) : null}
          </div>

          {supportingNote ? (
            <p
              className={cn(
                "text-sm leading-6",
                isDark ? "text-primary-foreground/78" : "text-muted-foreground"
              )}
            >
              {supportingNote}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
