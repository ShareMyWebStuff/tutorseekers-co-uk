import { BookOpen, CircleHelp, GraduationCap, PlayCircle } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { supportingServicesCopy } from "@/lib/marketing/landing-copy";

const serviceIcons = [GraduationCap, BookOpen, PlayCircle, CircleHelp] as const;

export function SupportingServicesSection() {
  return (
    <section className="bg-primary py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={supportingServicesCopy.eyebrow}
          title={
            <>
              <span className="text-[#1FA7A0]">Extra support</span> when tutoring is not the whole answer
            </>
          }
          description={supportingServicesCopy.description}
          headingTone="dark"
          items={supportingServicesCopy.items.map((item, index) => ({
            ...item,
            icon: serviceIcons[index],
            ctaLabel: item.cta,
            ctaTone: "tertiary"
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
