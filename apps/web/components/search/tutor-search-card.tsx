import Link from "next/link";
import { BadgeCheck, GraduationCap, MapPin, Monitor } from "lucide-react";
import { FaUserCircle } from "react-icons/fa";

import { StarRating } from "@/components/member/profile/star-rating";
import { Badge } from "@/components/ui/badge";
import type { TutorSearchCardData } from "@/lib/search/tutor-search-service";
import { cn } from "@/lib/utils";

type TutorSearchCardProps = {
  tutor: TutorSearchCardData;
  selectedSubjectLabel: string | null;
  returnHref: string;
};

function getInitials(name: string): string {
  const initials = name
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return initials.length > 0 ? initials : "TS";
}

function formatRateRange(minRate: number | null, maxRate: number | null): string | null {
  if (minRate === null && maxRate === null) {
    return null;
  }

  if (minRate !== null && maxRate !== null) {
    if (minRate === maxRate) {
      return `\u00A3${minRate.toFixed(0)}/hr`;
    }

    return `\u00A3${minRate.toFixed(0)} - \u00A3${maxRate.toFixed(0)}/hr`;
  }

  const rate = minRate ?? maxRate;
  return rate === null ? null : `\u00A3${rate.toFixed(0)}/hr`;
}

function getAvailabilityClasses(status: TutorSearchCardData["availability"]["status"]) {
  if (status === "green") {
    return {
      bar: "bg-success",
      dot: "bg-success",
      text: "text-success"
    };
  }

  if (status === "yellow") {
    return {
      bar: "bg-[#e6b25c]",
      dot: "bg-[#e6b25c]",
      text: "text-[#ad6704]"
    };
  }

  return {
    bar: "bg-error",
    dot: "bg-error",
    text: "text-error"
  };
}

export function TutorSearchCard({
  tutor,
  selectedSubjectLabel,
  returnHref
}: TutorSearchCardProps) {
  const availabilityClasses = getAvailabilityClasses(tutor.availability.status);
  const onlineRateLabel = formatRateRange(tutor.minOnlineRate, tutor.maxOnlineRate);
  const inPersonRateLabel = formatRateRange(tutor.minInPersonRate, tutor.maxInPersonRate);
  const subjectHeading = selectedSubjectLabel ? `${selectedSubjectLabel} levels` : "Subjects";
  const profileHref =
    returnHref.length > 0
      ? `${tutor.profileHref}?returnTo=${encodeURIComponent(returnHref)}`
      : tutor.profileHref;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#d4dce4] bg-white shadow-sm">
      <div className={cn("h-1.5 w-full", availabilityClasses.bar)} />

      <div className="space-y-5 p-5">
        <div className="flex gap-4">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#d4dce4] bg-[#eef4fa]">
            {tutor.profilePhotoUrl ? (
              <img
                src={tutor.profilePhotoUrl}
                alt={`${tutor.preferredName} profile`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef4fa] to-[#dde9f4]">
                <FaUserCircle className="h-12 w-12 text-[#86a4bd]" aria-hidden="true" />
                <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#1c4966]">
                  {getInitials(tutor.preferredName)}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <h2 className="text-xl font-semibold text-[#1c4966]">{tutor.preferredName}</h2>
              {tutor.profileTitle ? (
                <p className="mt-1 text-sm text-foreground">{tutor.profileTitle}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {tutor.locationLabel}
              </span>
              <span>{tutor.lastOnlineLabel}</span>
            </div>

            {tutor.reviewCount > 0 ? (
              <StarRating rating={tutor.rating} reviewCount={tutor.reviewCount} />
            ) : (
              <p className="text-sm text-muted-foreground">No reviews yet</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {tutor.offersOnline ? <Badge variant="secondary">Online</Badge> : null}
          {tutor.offersInPerson ? <Badge variant="secondary">In person</Badge> : null}
          {tutor.teacher ? <Badge variant="secondary">Teacher</Badge> : null}
          {tutor.degree ? <Badge variant="secondary">Degree</Badge> : null}
          {tutor.dbsVerified ? <Badge variant="success">DBS verified</Badge> : null}
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <div className="flex items-center gap-2">
              <span className={cn("h-2.5 w-2.5 rounded-full", availabilityClasses.dot)} />
              <p className={cn("text-sm font-semibold", availabilityClasses.text)}>
                {tutor.availability.label}
              </p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{tutor.availability.detail}</p>
          </div>

          <div className="rounded-xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <p className="text-sm font-semibold text-[#1c4966]">Lesson rates</p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Monitor className="h-4 w-4" />
                  Online
                </span>
                <span className="font-medium text-foreground">{onlineRateLabel ?? "Not offered"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  In person
                </span>
                <span className="font-medium text-foreground">{inPersonRateLabel ?? "Not offered"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#1c4966]">{subjectHeading}</p>
          {tutor.subjects.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {tutor.subjects.map((subject) => (
                <span
                  key={`${subject.subjectId}-${subject.subLevelId}`}
                  className="rounded-full border border-[#d4dce4] bg-white px-3 py-1 text-sm text-[#1c4966]"
                >
                  {selectedSubjectLabel ? subject.levelItem : `${subject.subject}: ${subject.levelItem}`}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Subject details will appear here once added.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <BadgeCheck className="h-4 w-4" />
            <span>Bookable availability is live</span>
          </div>

          <div className="flex items-center gap-3">
            {tutor.degree ? (
              <div className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                <GraduationCap className="h-4 w-4" />
                Qualified tutor
              </div>
            ) : null}

            <div className="flex items-center gap-3">
              <Link
                href={profileHref}
                className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                View Profile
              </Link>
              <Link
                href={tutor.bookHref}
                className="inline-flex items-center justify-center rounded-md border border-[#c8d6e2] bg-white px-4 py-2 text-sm font-medium text-[#1c4966] transition-colors hover:bg-[#eef4fa]"
              >
                Book lesson
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
