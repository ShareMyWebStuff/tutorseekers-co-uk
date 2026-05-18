import Link from "next/link";
import { FaCamera, FaUserCircle } from "react-icons/fa";
import {
  BadgeCheck,
  Car,
  GraduationCap,
  Home,
  Monitor,
  Video
} from "lucide-react";

import { StarRating } from "@/components/member/profile/star-rating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { ProfileHeaderStat } from "@/lib/member/profile-ui";
import {
  membersProfileMediaProfileViewRoute,
  memberProfileSectionRoute
} from "@/lib/member/profile-routes";

type ProfileHeaderCardProps = {
  userId: number;
  preferredName: string;
  profileTitle?: string | null;
  statusText: string;
  rating: number;
  reviewCount: number;
  showReviewSummary?: boolean;
  showTutorSummary?: boolean;
  showVideoButton?: boolean;
  headerStats: ProfileHeaderStat[];
  profilePhotoUrl?: string | null;
  showEditButton?: boolean;
  showPhotoManagementButton?: boolean;
  mediaReviewNotes?: Array<{
    label: string;
    comment: string;
    href: string;
  }>;
};

function getInitials(name: string): string {
  const initials = name
    .split(" ")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((value) => value[0]?.toUpperCase() ?? "")
    .join("");

  return initials.length > 0 ? initials : "MP";
}

function normalizeStatLabel(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function getStatValue(headerStats: ProfileHeaderStat[], label: string): string {
  const normalizedTarget = normalizeStatLabel(label);
  const found = headerStats.find(
    (stat) => normalizeStatLabel(stat.label) === normalizedTarget
  );

  return found?.value?.trim() || "-";
}

type PlainStatRowProps = {
  label: string;
  value: string;
};

function PlainStatRow({ label, value }: PlainStatRowProps) {
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)_96px] items-center gap-3 py-1.5">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="justify-self-end text-right text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

type IconStatRowProps = {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
};

function IconStatRow({ label, value, icon: Icon }: IconStatRowProps) {
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)_96px] items-center gap-3 py-1.5">
      <div className="flex min-w-0 items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      </div>
      <span className="justify-self-end text-right text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export function ProfileHeaderCard({
  userId,
  preferredName,
  profileTitle,
  statusText,
  rating,
  reviewCount,
  showReviewSummary = true,
  showTutorSummary = true,
  showVideoButton = true,
  headerStats,
  profilePhotoUrl,
  showEditButton = true,
  showPhotoManagementButton = true,
  mediaReviewNotes = []
}: ProfileHeaderCardProps) {
  const joined = getStatValue(headerStats, "Joined");
  const lastOnline = getStatValue(headerStats, "Last Online");
  const home = getStatValue(headerStats, "Home");
  const travel = getStatValue(headerStats, "Travel");
  const online = getStatValue(headerStats, "Online");
  const teacher = getStatValue(headerStats, "Teacher");
  const inEducation = getStatValue(headerStats, "In Education");
  const degree = getStatValue(headerStats, "Degree");
  const dbs = getStatValue(headerStats, "DBS");
  const dbsVerified = getStatValue(headerStats, "DBS Verified");
  const profileSummary = (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-[#1c4966]">Profile</h3>
      <div className="space-y-0">
        <PlainStatRow label="Joined" value={joined} />
        <Separator />
        <PlainStatRow label="Last Online" value={lastOnline} />
      </div>
    </div>
  );

  return (
    <Card className="min-w-0 overflow-hidden border-[#d4dce4] bg-card shadow-sm">
      <CardHeader className="px-6 pb-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {profileTitle ? (
            <div className="flex min-w-0 items-center gap-2">
              <BadgeCheck className="h-5 w-5 shrink-0 text-[#0F766E]" aria-hidden="true" />
              <div className="min-w-0 break-words text-base font-medium text-[#1c4966] md:text-lg">
                {profileTitle}
              </div>
            </div>
          ) : (
            <div />
          )}

          {showEditButton ? (
            <Button asChild size="sm">
              <Link href={memberProfileSectionRoute(userId, "overview")}>Edit</Link>
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <div
          className={
            showTutorSummary
              ? "grid grid-cols-1 gap-8 lg:grid-cols-[minmax(240px,0.9fr)_minmax(0,1.7fr)] lg:gap-12"
              : "grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-16"
          }
        >
          <section className="space-y-4">
            <div className="flex min-w-0 items-start gap-4">
              <div className="relative shrink-0">
                <div className="relative h-32 w-32 overflow-hidden rounded-2xl border-2 border-[#d4dce4] bg-[#eef4fa] shadow-sm md:h-40 md:w-40">
                  {profilePhotoUrl ? (
                    <img
                      src={profilePhotoUrl}
                      alt={`${preferredName} profile photo`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef4fa] to-[#dde9f4]">
                      <FaUserCircle className="h-16 w-16 text-[#86a4bd] md:h-20 md:w-20" aria-hidden="true" />
                      <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-2 py-1 text-xs font-semibold text-[#1c4966]">
                        {getInitials(preferredName)}
                      </span>
                    </div>
                  )}
                </div>

                {showPhotoManagementButton ? (
                  <Link
                    href={membersProfileMediaProfileViewRoute(userId, "photo")}
                    aria-label="Open profile photo management"
                    className="absolute -right-2 -top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c9d9e6] bg-white text-[#1c4966] shadow-sm transition-colors hover:bg-[#eef4fa]"
                  >
                    <FaCamera className="h-4 w-4" />
                  </Link>
                ) : null}

              </div>

              <div className="min-w-0 space-y-2">
                <h1 className="text-lg font-medium text-[#1c4966] md:text-xl">
                  {preferredName}
                </h1>
                <p className="break-words text-sm text-muted-foreground">{statusText}</p>
                {showVideoButton ? (
                  <Link
                    href={membersProfileMediaProfileViewRoute(userId, "video")}
                    aria-label="Open tutor introduction video"
                    className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9d9e6] bg-white text-[#1FA7A0] shadow-sm transition-colors hover:bg-[#eef4fa]"
                  >
                    <Video className="h-4 w-4" />
                  </Link>
                ) : null}
              </div>
            </div>

            {showReviewSummary ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  {showReviewSummary && reviewCount > 0 ? (
                    <StarRating rating={rating} reviewCount={reviewCount} />
                  ) : null}
                </div>

              </div>
            ) : null}

            {mediaReviewNotes.length > 0 ? (
              <div className="rounded-xl border border-[#e6b25c] bg-[#fff6e2] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="warning">Changes requested</Badge>
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#ad6704]">
                    Profile media review notes
                  </p>
                </div>

                <div className="mt-3 space-y-3">
                  {mediaReviewNotes.map((note) => (
                    <div key={note.label} className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#1c4966]">{note.label}</p>
                        <Link
                          href={note.href}
                          className="text-sm font-medium text-[#ad6704] underline underline-offset-2"
                        >
                          View
                        </Link>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{note.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

          </section>

          {showTutorSummary ? (
            <section className="grid w-full gap-8 lg:grid-cols-2 lg:gap-12">
              <div className="w-full space-y-2">
                <h3 className="text-sm font-semibold text-[#1c4966]">Tutoring</h3>
                <div className="space-y-0">
                  <IconStatRow label="Home" value={home} icon={Home} />
                  <Separator />
                  <IconStatRow label="Travel" value={travel} icon={Car} />
                  <Separator />
                  <IconStatRow label="Online" value={online} icon={Monitor} />
                </div>
              </div>

              <div className="w-full space-y-2">
                <h3 className="text-sm font-semibold text-[#1c4966]">Qualifications</h3>
                <div className="space-y-0">
                  <IconStatRow label="Teacher" value={teacher} icon={GraduationCap} />
                  <Separator />
                  <IconStatRow label="Student" value={inEducation} icon={GraduationCap} />
                  <Separator />
                  <IconStatRow label="Degree" value={degree} icon={GraduationCap} />
                  <Separator />
                  <IconStatRow label="DBS" value={dbs} icon={BadgeCheck} />
                  <Separator />
                  <IconStatRow label="DBS Verified" value={dbsVerified} icon={BadgeCheck} />
                </div>
              </div>
            </section>
          ) : (
            <section className="space-y-4">
              {profileSummary}
            </section>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
