import { CalendarClock, MessageSquareShare, NotebookPen, TabletSmartphone } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { whyFamiliesChooseCopy } from "@/lib/marketing/landing-copy";

const whyFamiliesIcons = [CalendarClock, MessageSquareShare, NotebookPen, TabletSmartphone] as const;

export function WhyFamiliesChooseSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={whyFamiliesChooseCopy.eyebrow}
          title={whyFamiliesChooseCopy.title}
          description={whyFamiliesChooseCopy.description}
          items={whyFamiliesChooseCopy.items.map((item, index) => ({
            ...item,
            icon: whyFamiliesIcons[index]
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
