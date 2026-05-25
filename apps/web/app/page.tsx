export const runtime = "nodejs";

import type { Metadata } from "next";

import { HeroSearchSection } from "@/components/hero-search/hero-search-section";
import { FeaturedSearchesSection } from "@/components/landing/featured-searches";
import { HowItWorksSection } from "@/components/landing/how-it-works";
import { HomeSignedInRedirect } from "@/components/landing/home-signed-in-redirect";
import { MarketingCtaBand } from "@/components/landing/marketing-cta-band";
import { TutorVerificationSection } from "@/components/landing/tutor-verification";
import { TrustStripSection } from "@/components/landing/trust-strip";
import { WhyFamiliesChooseSection } from "@/components/landing/why-families-choose";
import { homeCtaBands } from "@/lib/marketing/landing-copy";
import { PlatformBenefitsSection } from "@/components/landing/platform-benefits";
import { SupportingServicesSection } from "@/components/landing/our-services";
import { LatestBlogsSection } from "@/components/landing/latest-blogs";

export const metadata: Metadata = {
  title: "Find tutors by real availability",
  description:
    "Find tutors who actually match your schedule. Search by subject, level, location and real availability, then message tutors, book lessons and keep homework, lesson summaries and tutor notes organised in one place."
};

export default function Page() {
  return (
    <main className="flex-1">
      <HomeSignedInRedirect />
      <HeroSearchSection />
      <TutorVerificationSection />
      <TrustStripSection />
      <WhyFamiliesChooseSection />
      <HowItWorksSection />
      <PlatformBenefitsSection />
      <SupportingServicesSection />
      <LatestBlogsSection />
      <FeaturedSearchesSection />
      <section className="bg-background pb-16 sm:pb-20">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <MarketingCtaBand
            title={homeCtaBands.final.title}
            description={homeCtaBands.final.description}
            primaryCta={homeCtaBands.final.primaryCta}
            supportingNote={homeCtaBands.final.supportingNote}
            tone="dark"
          />
        </div>
      </section>
    </main>
  );
}
