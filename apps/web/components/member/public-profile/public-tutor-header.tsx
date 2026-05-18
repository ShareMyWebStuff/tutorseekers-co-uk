import type { ComponentType } from "react";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Car,
  GraduationCap,
  Home,
  MapPin,
  MessageSquareText,
  Monitor,
  Sparkles,
  Video
} from "lucide-react";
import { FaUserCircle } from "react-icons/fa";

import { StarRating } from "@/components/member/profile/star-rating";
import { PublicTutorFavouriteButton } from "@/components/member/public-profile/public-tutor-favourite-button";
import { TutorMessageForm } from "@/components/member/public-profile/tutor-message-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import type { PublicTutorHeaderStat, PublicTutorProfileHeader } from "@/lib/member/public-tutor-profile-data";

type PublicTutorHeaderProps = {
  header: PublicTutorProfileHeader;
  contact:
    | {
        tutorUserId: number;
        preferredName: string;
        messageDisabled?: boolean;
      }
    | null;
  favourite:
    | {
        tutorUserId: number;
        preferredName: string;
        initialIsFavourite: boolean;
      }
    | null;
};

type PlainStatRowProps = {
  label: string;
  value: string;
};

type IconStatRowProps = {
  label: string;
  value: string;
  icon: ComponentType<{ className?: string }>;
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

function normalizeStatLabel(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function getStatValue(headerStats: PublicTutorHeaderStat[], label: string): string {
  const normalizedTarget = normalizeStatLabel(label);
  const found = headerStats.find(
    (stat) => normalizeStatLabel(stat.label) === normalizedTarget
  );

  return found?.value?.trim() || "-";
}

function getHomeValue(header: PublicTutorProfileHeader): string {
  return header.lessonModes.some((mode) => mode.toLowerCase().includes("tutor's home")) ? "Yes" : "No";
}

function getTravelValue(header: PublicTutorProfileHeader): string {
  return header.lessonModes.find((mode) => mode.toLowerCase().startsWith("travels")) ?? "No";
}

function getOnlineValue(header: PublicTutorProfileHeader): string {
  return header.lessonModes.some((mode) => mode.toLowerCase() === "online") ? "Yes" : "No";
}

function PlainStatRow({ label, value }: PlainStatRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-1.5">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

function IconStatRow({ label, value, icon: Icon }: IconStatRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-1.5">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      </div>
      <span className="text-right text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

export function PublicTutorHeader({ header, contact, favourite }: PublicTutorHeaderProps) {
  const joined = getStatValue(header.headerStats, "Joined");
  const lastOnline = getStatValue(header.headerStats, "Last online");
  const home = getHomeValue(header);
  const travel = getTravelValue(header);
  const online = getOnlineValue(header);

  return (
    <Card className="border-[#d4dce4] bg-white shadow-sm">
      <CardHeader className="space-y-3 px-6 pb-0">
        {header.profileTitle ? (
          <div className="text-base font-medium text-[#1c4966] md:text-lg">{header.profileTitle}</div>
        ) : null}
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-16">
          <section className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border-2 border-[#d4dce4] bg-[#eef4fa] shadow-sm md:h-40 md:w-40">
                {header.profilePhotoUrl ? (
                  <Image
                    src={header.profilePhotoUrl}
                    alt={`${header.preferredName} profile`}
                    fill
                    sizes="(max-width: 768px) 128px, 160px"
                    className="object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef4fa] to-[#dde9f4]">
                    <FaUserCircle className="h-16 w-16 text-[#86a4bd] md:h-20 md:w-20" aria-hidden="true" />
                    <span className="absolute bottom-2 right-2 rounded-md bg-white/90 px-2 py-1 text-xs font-semibold text-[#1c4966]">
                      {getInitials(header.preferredName)}
                    </span>
                  </div>
                )}

                {favourite ? (
                  <div className="absolute right-2 top-2">
                    <PublicTutorFavouriteButton
                      tutorUserId={favourite.tutorUserId}
                      preferredName={favourite.preferredName}
                      initialIsFavourite={favourite.initialIsFavourite}
                      mode="icon"
                    />
                  </div>
                ) : null}
              </div>

              <div className="min-w-0 space-y-2">
                <h1 className="text-lg font-medium text-[#1c4966] md:text-xl">{header.preferredName}</h1>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {header.locationLabel}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{header.subjectSummary}</p>
              </div>
            </div>

            <div className="space-y-2">
              {header.profileVideoUrl ? (
                <div className="flex justify-start">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button type="button" variant="outline" size="icon" className="shrink-0">
                        <Video className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
                      <DialogHeader>
                        <DialogTitle className="text-[#1c4966]">
                          {header.preferredName}&apos;s introduction video
                        </DialogTitle>
                      </DialogHeader>

                      <video
                        src={header.profileVideoUrl}
                        controls
                        playsInline
                        className="w-full rounded-xl bg-black"
                      />
                    </DialogContent>
                  </Dialog>
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-3">
                {header.reviewCount > 0 ? (
                  <StarRating rating={header.rating} reviewCount={header.reviewCount} />
                ) : (
                  <p className="text-sm text-muted-foreground">No reviews yet</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#1c4966]">Profile</h3>
              <div className="space-y-0">
                <PlainStatRow label="Joined" value={joined} />
                <Separator />
                <PlainStatRow label="Last Online" value={lastOnline} />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1c4966]">Tutoring</h3>
                <div className="space-y-0">
                  <IconStatRow label="Home" value={home} icon={Home} />
                  <Separator />
                  <IconStatRow label="Travel" value={travel} icon={Car} />
                  <Separator />
                  <IconStatRow label="Online" value={online} icon={Monitor} />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#1c4966]">Qualifications</h3>
                <div className="space-y-0">
                  <IconStatRow label="Teacher" value={header.teacher ? "Yes" : "No"} icon={GraduationCap} />
                  <Separator />
                  <IconStatRow label="Student" value={header.student ? "Yes" : "No"} icon={GraduationCap} />
                  <Separator />
                  <IconStatRow label="Degree" value={header.degree ? "Yes" : "No"} icon={GraduationCap} />
                  <Separator />
                  <IconStatRow
                    label="DBS Verified"
                    value={header.dbsVerified ? "Yes" : "No"}
                    icon={BadgeCheck}
                  />
                </div>
              </div>
            </div>

            {contact ? (
              <div className="rounded-3xl border border-[#d8c49a] bg-[linear-gradient(180deg,#fff8ec_0%,#ffffff_100%)] p-5 shadow-sm">
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ead8b6] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#9a6c16]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Contact
                </div>
                <div className="mt-4 space-y-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">
                      Reach out about subject fit, learning goals, lesson style, and availability before booking.
                    </p>
                  </div>

                  {contact.messageDisabled ? (
                    <Button className="w-full justify-between" disabled>
                      <span className="inline-flex items-center gap-2">
                        <MessageSquareText className="h-4 w-4" />
                        Message {contact.preferredName}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button className="w-full justify-between">
                          <span className="inline-flex items-center gap-2">
                            <MessageSquareText className="h-4 w-4" />
                            Message {contact.preferredName}
                          </span>
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl border-[#d4dce4] bg-white">
                        <DialogHeader>
                          <DialogTitle className="text-[#1c4966]">Message {contact.preferredName}</DialogTitle>
                          <DialogDescription>
                            Introduce the student, the subject and level, and what kind of help you want.
                          </DialogDescription>
                        </DialogHeader>
                        <TutorMessageForm
                          tutorUserId={contact.tutorUserId}
                          preferredName={contact.preferredName}
                          showIntroPanel={false}
                        />
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
