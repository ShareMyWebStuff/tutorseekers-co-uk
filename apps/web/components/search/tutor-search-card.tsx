import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  GraduationCap,
  MapPin,
  MessageSquareText,
  Monitor,
  Route
} from "lucide-react";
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
      return `£${minRate.toFixed(0)}/hr`;
    }

    return `£${minRate.toFixed(0)} - £${maxRate.toFixed(0)}/hr`;
  }

  const rate = minRate ?? maxRate;
  return rate === null ? null : `£${rate.toFixed(0)}/hr`;
}

function getAvailabilityAccent(bookingState: TutorSearchCardData["weeklyAvailability"]["bookingState"]) {
  if (bookingState === "direct") {
    return {
      bar: "bg-success",
      border: "border-success/25",
      badge: <Badge variant="success">Direct requests</Badge>
    };
  }

  if (bookingState === "message-only") {
    return {
      bar: "bg-[#e6b25c]",
      border: "border-[#e6b25c]/35",
      badge: <Badge variant="warning">Message first</Badge>
    };
  }

  if (bookingState === "mixed") {
    return {
      bar: "bg-[#1c4966]",
      border: "border-[#1c4966]/20",
      badge: (
        <div className="flex flex-wrap gap-2">
          <Badge variant="success">Direct requests</Badge>
          <Badge variant="warning">Message first</Badge>
        </div>
      )
    };
  }

  return {
    bar: "bg-[#cfd9e3]",
    border: "border-[#d4dce4]",
    badge: <Badge variant="secondary">No open times this week</Badge>
  };
}

function getAvailabilitySummary(tutor: TutorSearchCardData): string {
  const availability = tutor.weeklyAvailability;

  if (availability.bookingState === "direct") {
    return `${availability.directWindowCount} direct-book window${availability.directWindowCount === 1 ? "" : "s"} shown for the selected week.`;
  }

  if (availability.bookingState === "message-only") {
    return `${availability.messageWindowCount} message-only window${availability.messageWindowCount === 1 ? "" : "s"} shown for the selected week.`;
  }

  if (availability.bookingState === "mixed") {
    return `${availability.directWindowCount} direct-book and ${availability.messageWindowCount} message-first window${availability.totalWindowCount === 1 ? "" : "s"} shown for the selected week.`;
  }

  if (tutor.availabilityModeSummary.hasMessageAvailability) {
    return "No published windows fall in the selected week, but this tutor accepts messages for availability.";
  }

  if (tutor.availabilityModeSummary.hasDirectAvailability) {
    return "No open windows fall in the selected week, although this tutor does allow direct lesson requests.";
  }

  return "No availability has been published for the selected week.";
}

export function TutorSearchCard({
  tutor,
  selectedSubjectLabel,
  returnHref
}: TutorSearchCardProps) {
  const onlineRateLabel = formatRateRange(tutor.minOnlineRate, tutor.maxOnlineRate);
  const inPersonRateLabel = formatRateRange(tutor.minInPersonRate, tutor.maxInPersonRate);
  const subjectHeading = selectedSubjectLabel ? `${selectedSubjectLabel} levels` : "Subjects";
  const profileHref =
    returnHref.length > 0
      ? `${tutor.profileHref}?returnTo=${encodeURIComponent(returnHref)}`
      : tutor.profileHref;
  const availabilityAccent = getAvailabilityAccent(tutor.weeklyAvailability.bookingState);
  const visibleDays = tutor.weeklyAvailability.days;

  return (
    <article
      className={cn(
        "overflow-hidden rounded-[28px] border bg-white shadow-sm",
        availabilityAccent.border
      )}
    >
      <div className={cn("h-1.5 w-full", availabilityAccent.bar)} />

      <div className="space-y-5 p-5 md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-3xl border border-[#d4dce4] bg-[#eef4fa]">
            {tutor.profilePhotoUrl ? (
              <Image
                src={tutor.profilePhotoUrl}
                alt={`${tutor.preferredName} profile`}
                fill
                sizes="96px"
                className="object-cover"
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

          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold text-[#1c4966]">{tutor.preferredName}</h2>
                {tutor.profileTitle ? (
                  <p className="text-sm text-foreground">{tutor.profileTitle}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {availabilityAccent.badge}
                {tutor.dbsVerified ? <Badge variant="success">DBS verified</Badge> : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {tutor.locationLabel}
              </span>
              {tutor.distanceMiles !== null ? (
                <span className="inline-flex items-center gap-1">
                  <Route className="h-4 w-4" />
                  {tutor.distanceMiles.toFixed(1)} miles
                </span>
              ) : null}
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
          {tutor.student ? <Badge variant="secondary">Student</Badge> : null}
          {tutor.degree ? <Badge variant="secondary">Degree</Badge> : null}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div className="rounded-3xl border border-[#dfe7ef] bg-[linear-gradient(180deg,#f9fbfd_0%,#ffffff_100%)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#1c4966]">
                  Availability for {tutor.weeklyAvailability.weekStartDate} to {tutor.weeklyAvailability.weekEndDate}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {getAvailabilitySummary(tutor)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-7">
              {visibleDays.map((day) => (
                <div
                  key={day.localDate}
                  className={cn(
                    "rounded-2xl border border-[#dfe7ef] bg-white p-3",
                    day.isSelectedDate ? "ring-1 ring-[#1c4966]/20" : undefined
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1c4966]">{day.weekdayLabel}</p>
                      {day.isSelectedDate ? (
                        <span className="rounded-full bg-[#eef4fa] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1c4966]">
                          Start
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">{day.dateLabel}</p>
                  </div>

                  {day.windows.length > 0 ? (
                    <div className="mt-3 space-y-1.5">
                      {day.windows.slice(0, 2).map((window) => (
                        <div
                          key={`${day.localDate}-${window.startTimeLocal}-${window.endTimeLocal}-${window.bookingMode}`}
                          className="rounded-xl bg-[#f8fafc] px-2.5 py-2"
                        >
                          <p className="text-xs font-medium text-[#1c4966]">
                            {window.startTimeLocal} - {window.endTimeLocal}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {window.bookingMode === "direct"
                              ? "Direct request"
                              : "Message first"}
                          </p>
                        </div>
                      ))}
                      {day.windows.length > 2 ? (
                        <p className="text-[11px] text-muted-foreground">
                          +{day.windows.length - 2} more
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">No open times.</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-3xl border border-[#dfe7ef] bg-[#f8fafc] p-4">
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

            <div className="rounded-3xl border border-[#dfe7ef] bg-[#f8fafc] p-4">
              <p className="text-sm font-semibold text-[#1c4966]">{subjectHeading}</p>
              {tutor.subjects.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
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
                <p className="mt-2 text-sm text-muted-foreground">
                  Subject details will appear here once added.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#edf2f7] pt-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <BadgeCheck className="h-4 w-4" />
              {tutor.primaryCtaLabel === "Message tutor"
                ? "This tutor is currently message-first."
                : "Direct lesson requests are available."}
            </span>
            {tutor.degree ? (
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="h-4 w-4" />
                Qualified tutor
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={profileHref}
              className="inline-flex items-center justify-center rounded-md border border-[#c8d6e2] bg-white px-4 py-2 text-sm font-medium text-[#1c4966] transition-colors hover:bg-[#eef4fa]"
            >
              View Profile
            </Link>
            <Link
              href={tutor.primaryCtaHref}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              {tutor.primaryCtaLabel === "Message tutor" ? (
                <MessageSquareText className="h-4 w-4" />
              ) : (
                <CalendarDays className="h-4 w-4" />
              )}
              {tutor.primaryCtaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
