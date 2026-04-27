import { Atom, BookOpenText, Calculator, FlaskConical, LaptopMinimal, Microscope } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { MarketingFeatureGridSection } from "@/components/landing/marketing-feature-grid-section";
import {
  marketingPrimaryCtaClass,
  marketingSecondaryPillClass
} from "@/lib/marketing/cta-styles";
import { featuredSearchesCopy } from "@/lib/marketing/landing-copy";
import { getAllSubjectLevelGroups } from "@/lib/db/subjects";
import { buildTutorSearchHref } from "@/lib/search/tutor-search-shared";
import { tutorSearchRoute } from "@/lib/service-routes";

const featuredSearchIcons = [
  Calculator,
  BookOpenText,
  Microscope,
  FlaskConical,
  Atom,
  LaptopMinimal
] as const;

function findLevelHref(levelMatchers: readonly string[], levelGroups: Awaited<ReturnType<typeof getAllSubjectLevelGroups>>) {
  const normalizedMatchers = levelMatchers.map((matcher) => matcher.trim().toLowerCase());

  for (const group of levelGroups) {
    for (const item of group.items) {
      if (normalizedMatchers.includes(item.levelItemTitle.trim().toLowerCase())) {
        return buildTutorSearchHref({ levelId: item.levelItemId, page: 1 });
      }
    }
  }

  return null;
}

export async function FeaturedSearchesSection() {
  const levelGroups = await getAllSubjectLevelGroups();

  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingFeatureGridSection
          eyebrow={featuredSearchesCopy.eyebrow}
          title={
            <>
              <span className="text-[#1FA7A0]">Start with a search</span> parents and students make every day
            </>
          }
          description={featuredSearchesCopy.description}
          items={featuredSearchesCopy.items.map((item, index) => ({
            ...item,
            icon: featuredSearchIcons[index],
            ctaLabel: "View tutors",
            ctaTone: "tertiary"
          }))}
          columns={3}
          gridClassName="gap-6"
        />

        <div className="mt-10 flex justify-center">
          <Button asChild size="lg" className={`min-w-[13.5rem] ${marketingPrimaryCtaClass}`}>
            <Link href={tutorSearchRoute}>Find tutors</Link>
          </Button>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {featuredSearchesCopy.quickLinks.map((link) => {
            const href =
              "href" in link
                ? link.href
                : findLevelHref(link.levelMatchers, levelGroups) ?? "/tutor-search";

            return (
              <Button
                key={link.label}
                asChild
                variant="secondary"
                className={marketingSecondaryPillClass}
              >
                <Link href={href}>{link.label}</Link>
              </Button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
