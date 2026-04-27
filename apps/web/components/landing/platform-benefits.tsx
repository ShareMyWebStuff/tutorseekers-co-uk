import { BookOpenCheck, FolderKanban, MonitorPlay, Smartphone } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { homePlatformBenefitsCopy } from "@/lib/marketing/landing-copy";

const benefitIcons = [BookOpenCheck, FolderKanban, MonitorPlay, Smartphone] as const;

export function PlatformBenefitsSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={homePlatformBenefitsCopy.eyebrow}
          title={
            <>
              Keep the <span className="text-[#1FA7A0]">tutoring journey organised</span>
            </>
          }
          description={homePlatformBenefitsCopy.description}
          items={homePlatformBenefitsCopy.items.map((item, index) => ({
            ...item,
            icon: benefitIcons[index]
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
