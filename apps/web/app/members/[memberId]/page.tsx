export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { AboutSectionCard } from "@/components/member/profile/about-section-card";
import { EmptyState } from "@/components/member/profile/empty-state";
import { LanguagesSectionCard } from "@/components/member/profile/languages-section-card";
import { ProfileHeaderCard } from "@/components/member/profile/profile-header-card";
import { SectionCard } from "@/components/member/profile/section-card";
import { StarRating } from "@/components/member/profile/star-rating";
import { PublicTutorAvailabilityCard } from "@/components/member/public-profile/public-tutor-availability-card";
import { PublicTutorHeader } from "@/components/member/public-profile/public-tutor-header";
import { Badge } from "@/components/ui/badge";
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
import { formatPoundRate, type UserSubject } from "@/lib/member/subject-shared";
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

function groupSubjects(subjects: UserSubject[]): Array<{ subject: string; rows: UserSubject[] }> {
  const grouped = new Map<string, UserSubject[]>();

  for (const subject of subjects) {
    const existing = grouped.get(subject.subject) ?? [];
    existing.push(subject);
    grouped.set(subject.subject, existing);
  }

  return Array.from(grouped.entries()).map(([subject, rows]) => ({ subject, rows }));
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
    const groupedSubjects = groupSubjects(tutorProfileData.subjects);
    const showActionCard = sessionMember !== null && sessionMember.userId !== tutorProfileData.tutorUserId;
    const currentAvailabilityWeekStartDate = getWeekStartDate(
      getCurrentDateInTimeZone(tutorProfileData.availability.timeZone)
    );
    let initialIsFavourite = false;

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
              showActionCard
                ? {
                    tutorUserId: tutorProfileData.tutorUserId,
                    preferredName: tutorProfileData.header.preferredName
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
            <SectionCard title="About You">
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
            />

            {tutorProfileData.qualifications.length > 0 ? (
              <SectionCard title="Qualifications">
                <div className="space-y-3">
                  {tutorProfileData.qualifications.map((qualification) => (
                    <div
                      key={`${qualification.certificateId ?? "qualification"}-${qualification.institute}-${qualification.certificateYear}`}
                      className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base font-semibold text-[#1c4966]">
                              {qualification.institute}
                            </p>
                            <Badge variant="success">Verified</Badge>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {qualification.level} - {qualification.certificateYear}
                          </p>
                        </div>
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

            <SectionCard title="Subjects taught">
              {groupedSubjects.length === 0 ? (
                <EmptyState message="This tutor has not published any subjects yet." />
              ) : (
                <div className="space-y-3">
                  {groupedSubjects.map((subjectGroup) => (
                    <div
                      key={subjectGroup.subject}
                      className="overflow-hidden rounded-2xl border border-[#d4dce4] bg-[#f8fafc]"
                    >
                      <div className="border-b border-[#d4dce4] px-4 py-3">
                        <h3 className="text-base font-semibold text-[#1c4966]">{subjectGroup.subject}</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[520px] border-collapse text-sm">
                          <thead className="bg-white text-left text-[#1c4966]">
                            <tr>
                              <th className="px-4 py-3 font-semibold">Level</th>
                              <th className="px-4 py-3 font-semibold">In person</th>
                              <th className="px-4 py-3 font-semibold">Online</th>
                            </tr>
                          </thead>
                          <tbody className="bg-[#f8fafc]">
                            {subjectGroup.rows.map((row) => (
                              <tr
                                key={`${row.subjectId}-${row.subLevelId}`}
                                className="border-t border-[#e5edf5]"
                              >
                                <td className="px-4 py-3 text-[#1c4966]">{row.levelItem}</td>
                                <td className="px-4 py-3 text-[#1c4966]">{formatPoundRate(row.inPerson)}</td>
                                <td className="px-4 py-3 text-[#1c4966]">{formatPoundRate(row.online)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Languages">
              {tutorProfileData.languages.length === 0 ? (
                <EmptyState message="No languages are currently published for this tutor." />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {tutorProfileData.languages.map((language) => (
                    <div
                      key={`${language.languageId}-${language.spokenProficiencyId}-${language.writtenProficiencyId}`}
                      className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-semibold text-[#1c4966]">{language.language}</p>
                        {language.native ? <Badge variant="secondary">Native</Badge> : null}
                      </div>
                      <dl className="mt-3 grid gap-2 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-muted-foreground">Spoken</dt>
                          <dd className="font-medium text-[#1c4966]">{language.spokenProficiency}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-muted-foreground">Written</dt>
                          <dd className="font-medium text-[#1c4966]">{language.writtenProficiency}</dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard title="Reviews">
              {tutorProfileData.reviews.length === 0 ? (
                <EmptyState message="This tutor does not have any reviews yet." />
              ) : (
                <div className="space-y-4">
                  {tutorProfileData.reviews.map((review) => (
                    <div
                      key={`${review.reviewerId}-${review.reviewDate}`}
                      className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#1c4966]">{review.reviewer}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatReviewDate(review.reviewDate)}
                          </p>
                        </div>
                        <StarRating rating={review.rating} reviewCount={1} />
                      </div>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
                        {review.review}
                      </p>
                    </div>
                  ))}
                </div>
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

        <ProfileHeaderCard
          userId={memberProfileData.memberUserId}
          preferredName={memberProfileData.preferredName}
          profileTitle={memberProfileData.profileTitle}
          statusText={memberProfileData.statusText}
          rating={0}
          reviewCount={0}
          showReviewSummary={false}
          showTutorSummary={false}
          showVideoButton={false}
          showEditButton={false}
          showPhotoManagementButton={false}
          headerStats={memberProfileData.headerStats}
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
