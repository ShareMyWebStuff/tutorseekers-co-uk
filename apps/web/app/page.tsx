export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { HeroSearchSection } from "@/components/hero-search/hero-search-section";
import { HowItWorksSection } from "@/components/landing/how-it-works";
import { LatestBlogsSection } from "@/components/landing/latest-blogs";
import { OurServicesSection } from "@/components/landing/our-services";
import { OurSubjectsSection } from "@/components/landing/our-subjects";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

export default async function Page() {
  const sessionMember = await getSessionMemberContext();
  if (sessionMember) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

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
