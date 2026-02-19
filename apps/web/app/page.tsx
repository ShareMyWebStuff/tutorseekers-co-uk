import { HeroSearchSection } from "@/components/hero-search/hero-search-section";
import { HowItWorksSection } from "@/components/landing/how-it-works";
import { LatestBlogsSection } from "@/components/landing/latest-blogs";
import { OurServicesSection } from "@/components/landing/our-services";
import { OurSubjectsSection } from "@/components/landing/our-subjects";

export default function Page() {
  return (
    <main className="flex-1">
      <HeroSearchSection />
      <HowItWorksSection />
      <OurSubjectsSection />
      <OurServicesSection />
      <LatestBlogsSection />
    </main>
  );
}
