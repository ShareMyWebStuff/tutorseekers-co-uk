export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, GraduationCap, MapPin, ShieldCheck, Star, UserRound } from "lucide-react";
import { FaArrowLeft } from "react-icons/fa";

import { AboutSectionCard } from "@/components/member/profile/about-section-card";
import { EmptyState } from "@/components/member/profile/empty-state";
import { LanguagesSectionCard } from "@/components/member/profile/languages-section-card";
import { ProfileReviewsList } from "@/components/member/profile/profile-reviews-list";
import { SectionCard } from "@/components/member/profile/section-card";
import { SubjectsSectionCard } from "@/components/member/profile/subjects-section-card";
import { PublicTutorAvailabilityCard } from "@/components/member/public-profile/public-tutor-availability-card";
import { PublicTutorHeader } from "@/components/member/public-profile/public-tutor-header";
import { Button } from "@/components/ui/button";
import { getWeekStartDate } from "@/lib/member/availability-rules";
import {
  getCurrentDateInTimeZone,
  parseDateOnly
} from "@/lib/member/availability-time";
import { isTutorFavouritedByUser } from "@/lib/member/favourites-service";
import { getPublicMemberProfileData } from "@/lib/member/public-member-profile-data";
import { recordProfileVisit } from "@/lib/member/profile-visits-service";
import { getPublicTutorProfileData } from "@/lib/member/public-tutor-profile-data";
import {
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { AccountType, type ProfileHeaderStat } from "@/lib/member/profile-ui";
import { readTutorSearchParamValue } from "@/lib/search/tutor-search-shared";

type PublicProfilePageProps = {
  params: Promise<{ memberId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function formatReviewDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  }).format(parsed);
}

function getHeaderStatValue(stats: ProfileHeaderStat[], label: string): string {
  const normalizedLabel = label.trim().toLowerCase();
  return stats.find((stat) => stat.label.trim().toLowerCase() === normalizedLabel)?.value ?? "-";
}

function getPublicMemberAccountTypeLabel(accountType: AccountType): string {
  if (accountType === AccountType.Guardian) {
    return "Parent";
  }

  if (accountType === AccountType.Student) {
    return "Student";
  }

  return "Member";
}

function PublicParentStudentHeader({
  preferredName,
  accountType,
  location,
  description,
  joined,
  lastOnline,
  profilePhotoUrl
}: {
  preferredName: string;
  accountType: AccountType;
  location: string;
  description: string;
  joined: string;
  lastOnline: string;
  profilePhotoUrl: string | null;
}) {
  return (
    <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)_minmax(260px,420px)] lg:items-start">
        <div className="relative h-52 w-52 overflow-hidden rounded-xl bg-[#EEF4FA]">
          {profilePhotoUrl ? (
            <img
              src={profilePhotoUrl}
              alt={`${preferredName} profile photo`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EEF4FA] to-[#DDE9F4]">
              <UserRound className="h-28 w-28 text-[#86A4BD]" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold text-[#102F45]">{preferredName}</h1>
              <span className="rounded-full bg-[#DFF7EF] px-3 py-1 text-sm font-semibold text-[#0F9F8F]">
                {getPublicMemberAccountTypeLabel(accountType)}
              </span>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[#31536A]">
              <MapPin className="h-4 w-4 text-[#1C4966]" aria-hidden="true" />
              {location}
            </p>
          </div>

          <p className="max-w-xl text-base leading-7 text-[#1C4966]">{description}</p>
        </div>

        <div className="border-[#D9E2EC] pt-2 lg:border-l lg:pl-10">
          <h2 className="text-lg font-semibold text-[#102F45]">Profile details</h2>
          <dl className="mt-8 space-y-7">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
              <dt className="flex items-center gap-3 text-sm font-semibold text-[#1C4966]">
                <CalendarDays className="h-5 w-5 text-[#31536A]" aria-hidden="true" />
                Joined
              </dt>
              <dd className="text-sm font-semibold text-[#102F45]">{joined}</dd>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
              <dt className="flex items-center gap-3 text-sm font-semibold text-[#1C4966]">
                <Clock className="h-5 w-5 text-[#31536A]" aria-hidden="true" />
                Last online
              </dt>
              <dd className="text-sm font-semibold text-[#102F45]">{lastOnline}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

function getBackNavigation(searchParams: Record<string, string | string[] | undefined>): {
  href: string;
  label: string;
} {
  const returnTo = readTutorSearchParamValue(searchParams.returnTo);

  if (typeof returnTo === "string") {
    if (returnTo.startsWith("/member/profile-visits")) {
      return {
        href: returnTo,
        label: "Back to Profile Visits"
      };
    }

    if (returnTo.startsWith("/member/favourites")) {
      return {
        href: returnTo,
        label: "Back to Favourites"
      };
    }

    if (/^\/member\/\d+\/profile(?:\/[a-z-]+)?(?:\?.*)?$/.test(returnTo)) {
      return {
        href: returnTo,
        label: "Back to My Profile"
      };
    }

    if (returnTo.startsWith("/tutor-search")) {
      return {
        href: returnTo,
        label: "Back to Search"
      };
    }
  }

  return {
    href: "/tutor-search",
    label: "Back to Search"
  };
}

function getAvailabilitySelectedDate(
  searchParams: Record<string, string | string[] | undefined>
): string {
  const directValue = readTutorSearchParamValue(searchParams.availabilityWeek);
  if (directValue && parseDateOnly(directValue)) {
    return directValue;
  }

  const returnTo = readTutorSearchParamValue(searchParams.returnTo);
  if (typeof returnTo === "string" && returnTo.startsWith("/tutor-search")) {
    const queryStringIndex = returnTo.indexOf("?");
    if (queryStringIndex >= 0) {
      const nestedSearchParams = new URLSearchParams(returnTo.slice(queryStringIndex + 1));
      const lessonStarting = readTutorSearchParamValue(nestedSearchParams.getAll("lessonStarting"));
      if (lessonStarting && parseDateOnly(lessonStarting)) {
        return lessonStarting;
      }
    }
  }

  return new Date().toISOString().slice(0, 10);
}

export default async function PublicProfilePage({
  params,
  searchParams
}: PublicProfilePageProps) {
  const [{ memberId: rawMemberId }, rawSearchParams] = await Promise.all([params, searchParams]);
  const memberUserId = parseMemberUserIdParam(rawMemberId);
  if (!memberUserId) {
    notFound();
  }

  const selectedAvailabilityDate = getAvailabilitySelectedDate(rawSearchParams);
  const backNavigation = getBackNavigation(rawSearchParams);
  const returnTo = readTutorSearchParamValue(rawSearchParams.returnTo);
  const sessionMember = await getSessionMemberContext();

  const tutorProfileData = await getPublicTutorProfileData(memberUserId, selectedAvailabilityDate);
  if (tutorProfileData) {
    const showActionCard = sessionMember !== null && sessionMember.userId !== tutorProfileData.tutorUserId;
    const showDisabledContactCard =
      sessionMember?.userId === tutorProfileData.tutorUserId &&
      typeof returnTo === "string" &&
      /^\/member\/\d+\/profile(?:\/[a-z-]+)?(?:\?.*)?$/.test(returnTo);
    const currentAvailabilityWeekStartDate = getWeekStartDate(
      getCurrentDateInTimeZone(tutorProfileData.availability.timeZone)
    );
    let initialIsFavourite = false;
    const publicReviews = tutorProfileData.reviews.map((review) => ({
      reviewer: review.reviewer,
      date: formatReviewDate(review.reviewDate),
      rating: review.rating,
      comment: review.review
    }));
    const hasPublicQualifications = tutorProfileData.qualifications.length > 0;
    const hasPublicLanguages = tutorProfileData.languages.length > 0;

    if (showActionCard && sessionMember) {
      const [isFavourite] = await Promise.all([
        isTutorFavouritedByUser(sessionMember.userId, tutorProfileData.tutorUserId),
        recordProfileVisit(sessionMember.userId, tutorProfileData.tutorUserId).catch(() => undefined)
      ]);
      initialIsFavourite = isFavourite;
    }

    return (
      <main className="flex-1 py-8 md:py-10">
        <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
          <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
            <Link href={backNavigation.href}>
              <FaArrowLeft className="h-4 w-4" />
              {backNavigation.label}
            </Link>
          </Button>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Tutor profile
            </p>
            <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">
              Public tutor profile
            </h1>
            <p className="max-w-3xl text-sm text-muted-foreground">
              Browse the tutor&apos;s profile, review public qualifications and languages, and explore availability before getting in touch.
            </p>
          </div>

          <PublicTutorHeader
            header={tutorProfileData.header}
            contact={
              showActionCard || showDisabledContactCard
                ? {
                    tutorUserId: tutorProfileData.tutorUserId,
                    preferredName: tutorProfileData.header.preferredName,
                    messageDisabled: showDisabledContactCard
                  }
                : null
            }
            favourite={
              showActionCard
                ? {
                    tutorUserId: tutorProfileData.tutorUserId,
                    preferredName: tutorProfileData.header.preferredName,
                    initialIsFavourite
                  }
                : null
            }
          />

          <div className="space-y-6">
            <SectionCard title="About You" titleIcon={UserRound}>
              {tutorProfileData.about.isEmpty ? (
                <EmptyState message="This tutor has not published an about section yet." />
              ) : (
                <div className="space-y-4 text-sm leading-7 text-[#1c4966]">
                  {tutorProfileData.about.aboutYou ? (
                    <p className="whitespace-pre-wrap">{tutorProfileData.about.aboutYou}</p>
                  ) : null}

                  {tutorProfileData.about.experience ? (
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#1c4966]">Teaching Experience</h3>
                      <p className="whitespace-pre-wrap">{tutorProfileData.about.experience}</p>
                    </div>
                  ) : null}

                  {tutorProfileData.about.methods ? (
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#1c4966]">Teaching Methods</h3>
                      <p className="whitespace-pre-wrap">{tutorProfileData.about.methods}</p>
                    </div>
                  ) : null}
                </div>
              )}
            </SectionCard>

            <PublicTutorAvailabilityCard
              tutorUserId={tutorProfileData.tutorUserId}
              preferredName={tutorProfileData.header.preferredName}
              initialAvailability={tutorProfileData.availability}
              minimumWeekStartDate={currentAvailabilityWeekStartDate}
              returnTo={typeof returnTo === "string" ? returnTo : null}
              showRequestBookingButton={showActionCard}
              subjects={tutorProfileData.subjects}
            />

            <SubjectsSectionCard
              userId={tutorProfileData.tutorUserId}
              subjects={tutorProfileData.subjects}
              showEditButton={false}
            />

            <div
              className={
                hasPublicQualifications && hasPublicLanguages
                  ? "grid items-stretch gap-6 lg:grid-cols-2"
                  : "space-y-6"
              }
            >
              {hasPublicQualifications ? (
                <SectionCard title="Qualifications" titleIcon={GraduationCap}>
                  <div className="space-y-3">
                    {tutorProfileData.qualifications.map((qualification) => (
                      <div
                        key={`${qualification.certificateId ?? "qualification"}-${qualification.institute}-${qualification.certificateYear}`}
                        className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-base font-semibold text-[#1c4966]">
                              {qualification.institute}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {qualification.level} - {qualification.certificateYear}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F766E] px-2.5 py-1 text-sm font-semibold text-white">
                            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                            Verified
                          </span>
                        </div>

                        {qualification.exams.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {qualification.exams.map((exam) => (
                              <span
                                key={`${qualification.certificateId ?? qualification.institute}-${exam.subject}-${exam.grade}`}
                                className="rounded-full border border-[#d4dce4] bg-white px-3 py-1 text-sm text-[#1c4966]"
                              >
                                {exam.subject}: {exam.grade}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </SectionCard>
              ) : null}

              {hasPublicLanguages ? (
                <LanguagesSectionCard
                  userId={tutorProfileData.tutorUserId}
                  languages={tutorProfileData.languages}
                  showEditButton={false}
                />
              ) : null}
            </div>

            <SectionCard title="Reviews" titleIcon={Star}>
              {tutorProfileData.reviews.length === 0 ? (
                <EmptyState message="This tutor does not have any reviews yet." />
              ) : (
                <ProfileReviewsList
                  userId={tutorProfileData.tutorUserId}
                  initialReviews={publicReviews.slice(0, 4)}
                  totalReviewCount={publicReviews.length}
                  allReviews={publicReviews}
                />
              )}
            </SectionCard>
          </div>
        </section>
      </main>
    );
  }

  const memberProfileData = await getPublicMemberProfileData(memberUserId);
  if (!memberProfileData) {
    notFound();
  }

  if (sessionMember && sessionMember.userId !== memberProfileData.memberUserId) {
    await recordProfileVisit(sessionMember.userId, memberProfileData.memberUserId).catch(() => undefined);
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={backNavigation.href}>
            <FaArrowLeft className="h-4 w-4" />
            {backNavigation.label}
          </Link>
        </Button>

        <PublicParentStudentHeader
          preferredName={memberProfileData.preferredName}
          accountType={memberProfileData.accountType}
          location={memberProfileData.statusText}
          description={
            memberProfileData.profileTitle ??
            (memberProfileData.aboutData.values.aboutYou.trim().length > 0
              ? memberProfileData.aboutData.values.aboutYou.trim()
              : "Tell tutors what support you are looking for.")
          }
          joined={getHeaderStatValue(memberProfileData.headerStats, "Joined")}
          lastOnline={getHeaderStatValue(memberProfileData.headerStats, "Last Online")}
          profilePhotoUrl={memberProfileData.profilePhotoUrl}
        />

        <AboutSectionCard
          userId={memberProfileData.memberUserId}
          aboutData={memberProfileData.aboutData}
          showTeachingSections={false}
          showStatusBadge={false}
          showEditButton={false}
        />

        <div className="space-y-5">
          {memberProfileData.visibility.showLanguages ? (
            <LanguagesSectionCard
              userId={memberProfileData.memberUserId}
              languages={memberProfileData.languages}
              showEditButton={false}
            />
          ) : null}
        </div>
      </section>
    </main>
  );
}
