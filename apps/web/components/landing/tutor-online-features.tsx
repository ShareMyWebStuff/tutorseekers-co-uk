import { MonitorSmartphone, PenTool, ShieldEllipsis, Video } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { tutorOnlineFeaturesCopy } from "@/lib/marketing/landing-copy";

const onlineIcons = [MonitorSmartphone, PenTool, ShieldEllipsis, Video] as const;

export function TutorOnlineFeaturesSection() {
  return (
    <section className="border-b border-[#D9E2EC] bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={tutorOnlineFeaturesCopy.eyebrow}
          title={tutorOnlineFeaturesCopy.title}
          description={tutorOnlineFeaturesCopy.description}
          items={tutorOnlineFeaturesCopy.items.map((item, index) => ({
            ...item,
            icon: onlineIcons[index]
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
