import { BookOpenText, CreditCard, GraduationCap, PlayCircle } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { tutorMonetisationCopy } from "@/lib/marketing/landing-copy";

const monetisationIcons = [CreditCard, CreditCard, GraduationCap, PlayCircle] as const;

export function TutorMonetisationSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={tutorMonetisationCopy.eyebrow}
          title={tutorMonetisationCopy.title}
          description={tutorMonetisationCopy.description}
          items={tutorMonetisationCopy.items.map((item, index) => ({
            ...item,
            icon: index === 3 ? BookOpenText : monetisationIcons[index]
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
