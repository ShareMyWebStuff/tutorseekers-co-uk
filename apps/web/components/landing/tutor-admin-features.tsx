import { FileSpreadsheet, FolderKanban, ReceiptPoundSterling, WalletCards } from "lucide-react";

import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import { tutorAdminFeaturesCopy } from "@/lib/marketing/landing-copy";

const adminIcons = [WalletCards, ReceiptPoundSterling, FileSpreadsheet, FolderKanban] as const;

export function TutorAdminFeaturesSection() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={tutorAdminFeaturesCopy.eyebrow}
          title={tutorAdminFeaturesCopy.title}
          description={tutorAdminFeaturesCopy.description}
          items={tutorAdminFeaturesCopy.items.map((item, index) => ({
            ...item,
            icon: adminIcons[index]
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
