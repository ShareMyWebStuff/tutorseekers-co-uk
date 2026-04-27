import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Clock3,
  CreditCard,
  MessageSquareMore,
  Video,
  type LucideIcon
} from "lucide-react";

import { MarketingCtaBand } from "@/components/landing/marketing-cta-band";
import { TutorAdminFeaturesSection } from "@/components/landing/tutor-admin-features";
import { TutorFaqSection } from "@/components/landing/tutor-faq";
import { TutorMonetisationSection } from "@/components/landing/tutor-monetisation";
import { TutorOnlineFeaturesSection } from "@/components/landing/tutor-online-features";
import { TutorValuePillarsSection } from "@/components/landing/tutor-value-pillars";
import { TutorWorkflowSection } from "@/components/landing/tutor-workflow";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  tutorCtaBands,
  tutorHeroCopy
} from "@/lib/marketing/landing-copy";
import { buildSignUpRoute } from "@/lib/auth-routes";

export const metadata: Metadata = {
  title: "Become a Tutor",
  description:
    "Grow your tutoring business and manage it in one place. Share real availability, manage lessons and homework, choose Stripe Connect or private payments, and grow income with courses, video and resources."
};

export default function BecomeATutorPage() {
  const tutorSignUpHref = buildSignUpRoute({ accountType: "T" });
  const tutorHeroFeatureIconMap: Record<
    (typeof tutorHeroCopy.heroFeatureRows)[number]["key"],
    LucideIcon
  > = {
    availability: Clock3,
    payments: CreditCard,
    workflow: MessageSquareMore,
    resources: BookOpenText,
    online: Video
  };

  return (
    <main className="flex-1 bg-background">
      <section className="overflow-hidden bg-primary">
        <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-10 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pb-20 lg:pt-14">
          <div>
            <div className="inline-flex items-center rounded-full border border-[#1FA7A0] bg-[#0B2A3A] px-4 py-2 text-sm font-medium text-[#1FA7A0]">
              {tutorHeroCopy.eyebrow}
            </div>

            <h1 className="mt-6 max-w-none text-4xl font-semibold tracking-tight text-primary-foreground sm:text-5xl lg:text-[4.35rem] lg:leading-[1.02]">
              {tutorHeroCopy.title}
            </h1>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
            <div className="max-w-3xl">
              <p className="text-lg leading-8 text-primary-foreground/85">{tutorHeroCopy.description}</p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild variant="highlight" size="lg" className="min-w-44">
                  <Link href={tutorSignUpHref}>
                    {tutorHeroCopy.primaryCta.label}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="min-w-44 border-white/20 bg-transparent text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                >
                  <Link href={tutorHeroCopy.secondaryCta.href}>{tutorHeroCopy.secondaryCta.label}</Link>
                </Button>
              </div>
            </div>

            <Card className="h-full border-white/15 bg-white/95 shadow-[0_24px_60px_-30px_rgba(8,24,35,0.55)]">
              <CardHeader className="space-y-3 pb-4">
                <CardTitle className="text-2xl leading-8 text-foreground">
                  What tutors can manage inside TutorSeekers
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-3">
                  {tutorHeroCopy.heroFeatureRows.map((item) => {
                    const Icon = tutorHeroFeatureIconMap[item.key];

                    return (
                      <li key={item.key} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="pt-1 text-sm leading-6 text-muted-foreground">
                          {item.text}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <TutorValuePillarsSection />

      <section className="bg-background pb-16">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <MarketingCtaBand
            title={tutorCtaBands.mid.title}
            description={tutorCtaBands.mid.description}
            primaryCta={{ ...tutorCtaBands.mid.primaryCta, href: tutorSignUpHref }}
            secondaryCta={tutorCtaBands.mid.secondaryCta}
          />
        </div>
      </section>

      <TutorWorkflowSection />
      <TutorMonetisationSection />
      <TutorAdminFeaturesSection />
      <TutorOnlineFeaturesSection />
      <TutorFaqSection />

      <section className="pb-16 sm:pb-20">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <MarketingCtaBand
            title={tutorCtaBands.final.title}
            description={tutorCtaBands.final.description}
            primaryCta={{ ...tutorCtaBands.final.primaryCta, href: tutorSignUpHref }}
            secondaryCta={tutorCtaBands.final.secondaryCta}
            tone="dark"
          />
        </div>
      </section>
    </main>
  );
}
