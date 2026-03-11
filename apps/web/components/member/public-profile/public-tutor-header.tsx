import { BadgeCheck, GraduationCap, MapPin, Monitor, School } from "lucide-react";
import { FaUserCircle } from "react-icons/fa";

import { StarRating } from "@/components/member/profile/star-rating";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { PublicTutorProfileHeader } from "@/lib/member/public-tutor-profile-data";

type PublicTutorHeaderProps = {
  header: PublicTutorProfileHeader;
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

export function PublicTutorHeader({ header }: PublicTutorHeaderProps) {
  return (
    <Card className="overflow-hidden border-[#d4dce4] bg-white shadow-sm">
      <div className="h-1.5 w-full bg-primary" />
      <CardContent className="p-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
          <section className="space-y-5">
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border border-[#d4dce4] bg-[#eef4fa] shadow-sm md:h-36 md:w-36">
                {header.profilePhotoUrl ? (
                  <img
                    src={header.profilePhotoUrl}
                    alt={`${header.preferredName} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef4fa] to-[#dde9f4]">
                    <FaUserCircle className="h-14 w-14 text-[#86a4bd]" aria-hidden="true" />
                    <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#1c4966]">
                      {getInitials(header.preferredName)}
                    </span>
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-3">
                <div className="space-y-1">
                  <h1 className="text-3xl font-semibold text-[#1c4966]">{header.preferredName}</h1>
                  {header.profileTitle ? (
                    <p className="text-base text-foreground">{header.profileTitle}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {header.locationLabel}
                  </span>
                  <span>{header.subjectSummary}</span>
                </div>

                {header.reviewCount > 0 ? (
                  <StarRating rating={header.rating} reviewCount={header.reviewCount} />
                ) : (
                  <p className="text-sm text-muted-foreground">No reviews yet</p>
                )}
              </div>
            </div>

            {header.subjectHighlights.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {header.subjectHighlights.map((subject) => (
                  <span
                    key={subject}
                    className="rounded-full border border-[#d4dce4] bg-[#f8fafc] px-3 py-1 text-sm text-[#1c4966]"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {header.lessonModes.map((mode) => (
                <Badge key={mode} variant="secondary">
                  {mode}
                </Badge>
              ))}
              {header.teacher ? (
                <Badge variant="secondary">
                  <School className="mr-1 h-3.5 w-3.5" />
                  Teacher
                </Badge>
              ) : null}
              {header.degree ? (
                <Badge variant="secondary">
                  <GraduationCap className="mr-1 h-3.5 w-3.5" />
                  Degree
                </Badge>
              ) : null}
              {header.dbsVerified ? (
                <Badge variant="success">
                  <BadgeCheck className="mr-1 h-3.5 w-3.5" />
                  DBS verified
                </Badge>
              ) : null}
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Tutor summary
              </p>
              <p className="mt-2 text-sm text-[#1c4966]">
                Browse the tutor&apos;s public profile, check real availability, and message or book when you&apos;re ready.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {header.headerStats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-[#d4dce4] bg-white px-4 py-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-base font-semibold text-[#1c4966]">{stat.value}</p>
                </div>
              ))}

              <div className="rounded-xl border border-[#d4dce4] bg-white px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Lesson format
                </p>
                <div className="mt-2 space-y-1">
                  {header.lessonModes.length > 0 ? (
                    header.lessonModes.map((mode) => (
                      <p key={mode} className="inline-flex items-center gap-2 text-sm text-[#1c4966]">
                        <Monitor className="h-3.5 w-3.5 text-muted-foreground" />
                        {mode}
                      </p>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No lesson format published</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
