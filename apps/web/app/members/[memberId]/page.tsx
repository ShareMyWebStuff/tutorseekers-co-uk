export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { EmptyState } from "@/components/member/profile/empty-state";
import { SectionCard } from "@/components/member/profile/section-card";
import { StarRating } from "@/components/member/profile/star-rating";
import { PublicTutorActionCard } from "@/components/member/public-profile/public-tutor-action-card";
import { PublicTutorAvailabilityCard } from "@/components/member/public-profile/public-tutor-availability-card";
import { PublicTutorHeader } from "@/components/member/public-profile/public-tutor-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getWeekStartDate } from "@/lib/member/availability-rules";
import { isTutorFavouritedByUser } from "@/lib/member/favourites-service";
import { recordProfileVisit } from "@/lib/member/profile-visits-service";
import { getPublicTutorProfileData } from "@/lib/member/public-tutor-profile-data";
import {
  getCurrentDateInTimeZone,
  parseDateOnly
} from "@/lib/member/availability-time";
import { parseMemberUserIdParam } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { formatPoundRate, type UserSubject } from "@/lib/member/subject-shared";
import { readTutorSearchParamValue } from "@/lib/search/tutor-search-shared";

type PublicTutorProfilePageProps = {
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

export default async function PublicTutorProfilePage({
  params,
  searchParams
}: PublicTutorProfilePageProps) {
  const [{ memberId: rawMemberId }, rawSearchParams] = await Promise.all([params, searchParams]);
  const tutorUserId = parseMemberUserIdParam(rawMemberId);
  if (!tutorUserId) {
    notFound();
  }
  const selectedAvailabilityDate = getAvailabilitySelectedDate(rawSearchParams);

  const [profileData, sessionMember] = await Promise.all([
    getPublicTutorProfileData(tutorUserId, selectedAvailabilityDate),
    getSessionMemberContext()
  ]);

  if (!profileData) {
    notFound();
  }

  const groupedSubjects = groupSubjects(profileData.subjects);
  const backNavigation = getBackNavigation(rawSearchParams);
  const showActionCard = sessionMember !== null && sessionMember.userId !== profileData.tutorUserId;
  const returnTo = readTutorSearchParamValue(rawSearchParams.returnTo);
  const currentAvailabilityWeekStartDate = getWeekStartDate(
    getCurrentDateInTimeZone(profileData.availability.timeZone)
  );
  let initialIsFavourite = false;

  if (showActionCard && sessionMember) {
    const [isFavourite] = await Promise.all([
      isTutorFavouritedByUser(sessionMember.userId, profileData.tutorUserId),
      recordProfileVisit(sessionMember.userId, profileData.tutorUserId).catch(() => undefined)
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
          header={profileData.header}
          contact={
            showActionCard
              ? {
                  tutorUserId: profileData.tutorUserId,
                  preferredName: profileData.header.preferredName
                }
              : null
          }
          favourite={
            showActionCard
              ? {
                  tutorUserId: profileData.tutorUserId,
                  preferredName: profileData.header.preferredName,
                  initialIsFavourite
                }
              : null
          }
        />

        <div
          className={
            showActionCard
              ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
              : "space-y-6"
          }
        >
          <div className="space-y-6">
            <SectionCard title="About You">
              {profileData.about.isEmpty ? (
                <EmptyState message="This tutor has not published an about section yet." />
              ) : (
                <div className="space-y-4 text-sm leading-7 text-[#1c4966]">
                  {profileData.about.aboutYou ? (
                    <p className="whitespace-pre-wrap">{profileData.about.aboutYou}</p>
                  ) : null}

                  {profileData.about.experience ? (
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#1c4966]">Teaching Experience</h3>
                      <p className="whitespace-pre-wrap">{profileData.about.experience}</p>
                    </div>
                  ) : null}

                  {profileData.about.methods ? (
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#1c4966]">Teaching Methods</h3>
                      <p className="whitespace-pre-wrap">{profileData.about.methods}</p>
                    </div>
                  ) : null}
                </div>
              )}
            </SectionCard>

            <PublicTutorAvailabilityCard
              tutorUserId={profileData.tutorUserId}
              preferredName={profileData.header.preferredName}
              initialAvailability={profileData.availability}
              minimumWeekStartDate={currentAvailabilityWeekStartDate}
              returnTo={typeof returnTo === "string" ? returnTo : null}
              showRequestBookingButton={showActionCard}
            />

            {profileData.qualifications.length > 0 ? (
              <SectionCard title="Qualifications">
                <div className="space-y-3">
                  {profileData.qualifications.map((qualification) => (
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
                            {qualification.level} · {qualification.certificateYear}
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
              {profileData.languages.length === 0 ? (
                <EmptyState message="No languages are currently published for this tutor." />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {profileData.languages.map((language) => (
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
              {profileData.reviews.length === 0 ? (
                <EmptyState message="This tutor does not have any reviews yet." />
              ) : (
                <div className="space-y-4">
                  {profileData.reviews.map((review) => (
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

          {showActionCard ? (
            <div className="space-y-6">
              <PublicTutorActionCard
                tutorUserId={profileData.tutorUserId}
                preferredName={profileData.header.preferredName}
              />
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
