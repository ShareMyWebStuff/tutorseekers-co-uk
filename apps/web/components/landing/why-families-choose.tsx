import { ArrowRightCircle, CalendarClock, FileText, SlidersHorizontal } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { whyFamiliesChooseCopy } from "@/lib/marketing/landing-copy";

const whyFamiliesIcons = [FileText, CalendarClock, SlidersHorizontal, ArrowRightCircle] as const;

export function WhyFamiliesChooseSection() {
  return (
    <section className="bg-primary py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow="MAKE THE RIGHT CHOICE"
          title={
            <>
              Finding the <span className="text-[#1FA7A0]">right tutor</span> shouldn’t feel overwhelming
            </>
          }
          description="TutorSeekers is designed to make comparing tutors clearer, calmer, and easier to trust—so you can choose with confidence."
          tone="dark"
        />

        <div className="mt-10">
          <MarketingFeatureGridSection
            eyebrow={whyFamiliesChooseCopy.eyebrow}
            title={whyFamiliesChooseCopy.title}
            description={whyFamiliesChooseCopy.description}
            items={whyFamiliesChooseCopy.items.map((item, index) => ({
              ...item,
              icon: whyFamiliesIcons[index]
            }))}
            columns={4}
            gridClassName="gap-6"
            showHeading={false}
          />
        </div>
      </div>
    </section>
  );
}
