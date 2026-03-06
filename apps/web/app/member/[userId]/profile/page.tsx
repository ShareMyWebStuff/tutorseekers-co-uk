export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { AboutSectionCard } from "@/components/member/profile/about-section-card";
import { EmptyState } from "@/components/member/profile/empty-state";
import { LanguagesSectionCard } from "@/components/member/profile/languages-section-card";
import { ProfileHeaderCard } from "@/components/member/profile/profile-header-card";
import { QualificationsSectionCard } from "@/components/member/profile/qualifications-section-card";
import { SectionCard } from "@/components/member/profile/section-card";
import { StarRating } from "@/components/member/profile/star-rating";
import { SubjectsSectionCard } from "@/components/member/profile/subjects-section-card";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/auth";
import {
  getAboutFromProcedureResult,
  getProfileProcedureResult
} from "@/lib/member/about-data";
import { getLanguagesFromProcedureResult } from "@/lib/member/language-data";
import { getQualificationsFromProcedureResult } from "@/lib/member/qualification-data";
import {
  getMockMemberProfileData,
  getProfileSectionVisibility,
  parseAccountType
} from "@/lib/member/profile-ui";
import {
  getProfileHeaderData,
  getVerifiedActiveProfilePhotoUrl
} from "@/lib/member/profile-data";
import { getSubjectsFromProcedureResult } from "@/lib/member/subject-data";
import {
  memberActivityCenterRoute,
  memberProfileRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberProfileHubPageProps = {
  params: Promise<{ userId: string }>;
};

type SessionUserShape = {
  name?: string | null;
};

const DEFAULT_PROFILE_HEADER_STATS = [{ label: "Joined", value: "-" }];

export default async function MemberProfileHubPage({ params }: MemberProfileHubPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileRoute(sessionMember.userId));
  }

  const [profileProcedureResult, session] = await Promise.all([
    getProfileProcedureResult(sessionMember.userId),
    auth.api.getSession({ headers: await headers() })
  ]);

  const aboutData = getAboutFromProcedureResult(profileProcedureResult);
  const qualifications = getQualificationsFromProcedureResult(profileProcedureResult);
  const profileLanguages = getLanguagesFromProcedureResult(profileProcedureResult);
  const profileSubjects = getSubjectsFromProcedureResult(profileProcedureResult);
  const profileHeader = getProfileHeaderData(profileProcedureResult);
  const profilePhotoUrl = await getVerifiedActiveProfilePhotoUrl(
    profileProcedureResult,
    sessionMember.userId
  );

  const accountType = parseAccountType(sessionMember.accountType ?? undefined);
  const visibility = getProfileSectionVisibility(accountType);
  const profile = getMockMemberProfileData(sessionMember.userId, accountType);

  const sessionUser = (session?.user ?? null) as SessionUserShape | null;
  const displayName =
    typeof sessionUser?.name === "string" && sessionUser.name.trim().length > 0
      ? sessionUser.name.trim()
      : `Member ${sessionMember.userId}`;

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(sessionMember.userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Center
          </Link>
        </Button>

        <ProfileHeaderCard
          userId={sessionMember.userId}
          name={displayName}
          statusText={profileHeader.statusText}
          rating={profileHeader.rating}
          reviewCount={profileHeader.reviewCount}
          headerStats={
            profileHeader.headerStats.length > 0
              ? profileHeader.headerStats
              : DEFAULT_PROFILE_HEADER_STATS
          }
          profilePhotoUrl={profilePhotoUrl}
        />

        <AboutSectionCard userId={sessionMember.userId} aboutData={aboutData} />

        <div className="space-y-5">
          {visibility.showQualifications ? (
            <QualificationsSectionCard
              userId={sessionMember.userId}
              qualifications={qualifications}
            />
          ) : null}

          {visibility.showSubjects ? (
            <SubjectsSectionCard userId={sessionMember.userId} subjects={profileSubjects} />
          ) : null}

          {visibility.showLanguages ? (
            <LanguagesSectionCard
              userId={sessionMember.userId}
              languages={profileLanguages}
            />
          ) : null}

          {visibility.showReviews ? (
            <SectionCard title="Reviews">
              {profile.reviews.length === 0 ? (
                <EmptyState message="Tutor currently has no reviews." />
              ) : (
                <div className="space-y-4">
                  {profile.reviews.map((review) => (
                    <div
                      key={`${review.reviewer}-${review.date}`}
                      className="rounded-lg border border-[#d4dce4] bg-[#f8fafc] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-[#1c4966]">{review.reviewer}</p>
                        <p className="text-xs text-muted-foreground">{review.date}</p>
                      </div>
                      <div className="mt-2">
                        <StarRating rating={review.rating} reviewCount={1} />
                      </div>
                      <p className="mt-3 text-sm text-[#1c4966]">{review.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          ) : null}
        </div>
      </section>
    </main>
  );
}
