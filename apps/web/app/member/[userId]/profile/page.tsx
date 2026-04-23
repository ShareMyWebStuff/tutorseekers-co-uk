export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { AboutSectionCard } from "@/components/member/profile/about-section-card";
import { AvailabilitySectionCard } from "@/components/member/profile/availability-section-card";
import { EmptyState } from "@/components/member/profile/empty-state";
import { LanguagesSectionCard } from "@/components/member/profile/languages-section-card";
import { ProfileHeaderCard } from "@/components/member/profile/profile-header-card";
import { QualificationsSectionCard } from "@/components/member/profile/qualifications-section-card";
import { SectionCard } from "@/components/member/profile/section-card";
import { StarRating } from "@/components/member/profile/star-rating";
import { SubjectsSectionCard } from "@/components/member/profile/subjects-section-card";
import { Button } from "@/components/ui/button";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  getAboutFromProcedureResult,
  getProfileProcedureResult
} from "@/lib/member/about-data";
import { getTutorAvailabilitySummary, getTutorWeekAvailabilityView } from "@/lib/member/availability-service";
import { getWeekStartDate } from "@/lib/member/availability-rules";
import { compareDateOnly, getCurrentDateInTimeZone, parseDateOnly } from "@/lib/member/availability-time";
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
import { mediaCategory } from "@/lib/member/media-constants";
import { getRejectedProfileMediaSummaries } from "@/lib/member/media-service";
import { getSubjectsFromProcedureResult } from "@/lib/member/subject-data";
import {
  memberActivityCenterRoute,
  memberProfileRoute,
  membersProfileMediaProfileViewRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberProfileHubPageProps = {
  params: Promise<{ userId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const DEFAULT_PROFILE_HEADER_STATS = [{ label: "Joined", value: "-" }];

function readSearchParamValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value.find((item) => typeof item === "string" && item.trim().length > 0)?.trim();
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  return undefined;
}

export default async function MemberProfileHubPage({
  params,
  searchParams
}: MemberProfileHubPageProps) {
  const { userId: rawUserId } = await params;
  const resolvedSearchParams = await searchParams;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileRoute(sessionMember.userId));
  }

  const profileProcedureResult = await getProfileProcedureResult(sessionMember.userId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  const accountType = parseAccountType(sessionMember.accountType ?? undefined);

  const aboutData = getAboutFromProcedureResult(profileProcedureResult);
  const qualifications = getQualificationsFromProcedureResult(profileProcedureResult);
  const profileLanguages = getLanguagesFromProcedureResult(profileProcedureResult);
  const profileSubjects = getSubjectsFromProcedureResult(profileProcedureResult);
  const profileHeader = getProfileHeaderData(profileProcedureResult);
  const [profilePhotoUrl, rejectedProfileMedia, availabilitySummary] = await Promise.all([
    getVerifiedActiveProfilePhotoUrl(profileProcedureResult, sessionMember.userId),
    getRejectedProfileMediaSummaries(sessionMember.userId),
    roleFlags.isTutor ? getTutorAvailabilitySummary(sessionMember.userId) : Promise.resolve(null)
  ]);

  const requestedAvailabilityWeek = readSearchParamValue(resolvedSearchParams.availabilityWeek);
  const currentWeekStartDate = availabilitySummary
    ? getWeekStartDate(getCurrentDateInTimeZone(availabilitySummary.settings.timeZone))
    : null;
  const selectedAvailabilityWeek =
    availabilitySummary && requestedAvailabilityWeek && parseDateOnly(requestedAvailabilityWeek)
      ? (() => {
          const requestedWeekStartDate = getWeekStartDate(requestedAvailabilityWeek);
          return currentWeekStartDate &&
            compareDateOnly(requestedWeekStartDate, currentWeekStartDate) < 0
            ? currentWeekStartDate
            : requestedWeekStartDate;
        })()
      : currentWeekStartDate;
  const availabilityView =
    roleFlags.isTutor && selectedAvailabilityWeek
      ? await getTutorWeekAvailabilityView(sessionMember.userId, selectedAvailabilityWeek)
      : null;

  const visibility = getProfileSectionVisibility(accountType);
  const profile = getMockMemberProfileData(sessionMember.userId, accountType);

  const displayName =
    profileHeader.preferredName.length > 0
      ? profileHeader.preferredName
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
          preferredName={displayName}
          profileTitle={profileHeader.profileTitle}
          statusText={profileHeader.statusText}
          rating={profileHeader.rating}
          reviewCount={profileHeader.reviewCount}
          showReviewSummary={visibility.showReviews}
          showTutorSummary={roleFlags.isTutor}
          showVideoButton={roleFlags.isTutor}
          headerStats={
            profileHeader.headerStats.length > 0
              ? profileHeader.headerStats
              : DEFAULT_PROFILE_HEADER_STATS
          }
          profilePhotoUrl={profilePhotoUrl}
          mediaReviewNotes={rejectedProfileMedia.map((item) => ({
            label: item.mediaCatId === mediaCategory.PROFILE_PHOTO ? "Profile photo" : "Profile video",
            comment: item.comment,
            href: membersProfileMediaProfileViewRoute(
              sessionMember.userId,
              item.mediaCatId === mediaCategory.PROFILE_PHOTO ? "photo" : "video"
            )
          }))}
        />

        <AboutSectionCard
          userId={sessionMember.userId}
          aboutData={aboutData}
          showTeachingSections={roleFlags.isTutor}
          showStatusBadge={roleFlags.isTutor && aboutData.status !== "verified"}
        />

        <div className="space-y-5">
          {availabilityView && currentWeekStartDate ? (
            <AvailabilitySectionCard
              userId={sessionMember.userId}
              availability={availabilityView}
              currentWeekStartDate={currentWeekStartDate}
            />
          ) : null}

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
