import { CalendarSync, MessageSquareMore, WalletCards } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { tutorValuePillarsCopy } from "@/lib/marketing/landing-copy";

const pillarIcons = [CalendarSync, MessageSquareMore, WalletCards] as const;

export function TutorValuePillarsSection() {
  return (
    <section id="tutor-features" className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={tutorValuePillarsCopy.eyebrow}
          title={
            <>
              The <span className="text-[#1FA7A0]">core platform benefits</span>, without the extra admin sprawl
            </>
          }
          description={tutorValuePillarsCopy.description}
          items={tutorValuePillarsCopy.items.map((item, index) => ({
            ...item,
            icon: pillarIcons[index]
          }))}
          columns={3}
        />
      </div>
    </section>
  );
}
