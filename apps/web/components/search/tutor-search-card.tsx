import Image from "next/image";
import Link from "next/link";
import { Check, MapPin, X } from "lucide-react";
import { FaUserCircle } from "react-icons/fa";

import { PublicTutorFavouriteButton } from "@/components/member/public-profile/public-tutor-favourite-button";
import type {
  TutorSearchCardData,
  TutorSearchCardSubject
} from "@/lib/search/tutor-search-service";
import { cn } from "@/lib/utils";

type TutorSearchCardProps = {
  tutor: TutorSearchCardData;
  returnHref: string;
};

type AvailabilitySegmentState = "none" | "message" | "direct";

const DAY_DISPLAY_ORDER = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" }
] as const;

const TIME_SEGMENTS = [
  { key: "before-12", startMinutes: 0, endMinutes: 12 * 60 },
  { key: "12-4", startMinutes: 12 * 60, endMinutes: 16 * 60 },
  { key: "after-4", startMinutes: 16 * 60, endMinutes: 24 * 60 }
] as const;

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

function formatMoney(value: number): string {
  if (Number.isInteger(value)) {
    return value.toFixed(0);
  }

  return value.toFixed(2);
}

function getLessonRateLabel(tutor: TutorSearchCardData): string {
  const minCandidates = [tutor.minOnlineRate, tutor.minInPersonRate].filter(
    (value): value is number => value !== null
  );
  const maxCandidates = [tutor.maxOnlineRate, tutor.maxInPersonRate].filter(
    (value): value is number => value !== null
  );

  if (minCandidates.length === 0 || maxCandidates.length === 0) {
    return "Contact";
  }

  const minRate = Math.min(...minCandidates);
  const maxRate = Math.max(...maxCandidates);

  if (minRate === maxRate) {
    return `£${formatMoney(minRate)}`;
  }

  return `£${formatMoney(minRate)} - £${formatMoney(maxRate)}`;
}

function toMinutes(time: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!match) {
    return null;
  }

  const hours = Number.parseInt(match[1] ?? "", 10);
  const minutes = Number.parseInt(match[2] ?? "", 10);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) {
    return null;
  }

  return hours * 60 + minutes;
}

function getWeekdayFromDateOnly(localDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(localDate.trim());
  if (!match) {
    return null;
  }

  const year = Number.parseInt(match[1] ?? "", 10);
  const month = Number.parseInt(match[2] ?? "", 10);
  const day = Number.parseInt(match[3] ?? "", 10);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function getSegmentState(
  day: TutorSearchCardData["weeklyAvailability"]["days"][number] | undefined,
  segment: (typeof TIME_SEGMENTS)[number]
): AvailabilitySegmentState {
  if (!day) {
    return "none";
  }

  let hasDirect = false;
  let hasMessage = false;

  for (const window of day.windows) {
    const startMinutes = toMinutes(window.startTimeLocal);
    const endMinutes = toMinutes(window.endTimeLocal);

    if (startMinutes === null || endMinutes === null) {
      continue;
    }

    const overlaps = startMinutes < segment.endMinutes && endMinutes > segment.startMinutes;
    if (!overlaps) {
      continue;
    }

    if (window.bookingMode === "direct") {
      hasDirect = true;
    } else {
      hasMessage = true;
    }
  }

  if (hasDirect) {
    return "direct";
  }

  if (hasMessage) {
    return "message";
  }

  return "none";
}

function getSegmentClassName(state: AvailabilitySegmentState): string {
  if (state === "direct") {
    return "bg-[#1c4966]";
  }

  if (state === "message") {
    return "bg-[#8fa8bc]";
  }

  return "bg-[#dfe7ef]";
}

void getSegmentClassName;

function buildCompactAvailability(tutor: TutorSearchCardData) {
  const daysByWeekday = new Map<number, TutorSearchCardData["weeklyAvailability"]["days"][number]>();

  for (const day of tutor.weeklyAvailability.days) {
    const weekday = getWeekdayFromDateOnly(day.localDate);
    if (weekday !== null) {
      daysByWeekday.set(weekday, day);
    }
  }

  return DAY_DISPLAY_ORDER.map((dayOption) => ({
    label: dayOption.label,
    states: TIME_SEGMENTS.map((segment) =>
      getSegmentState(daysByWeekday.get(dayOption.value), segment)
    )
  }));
}

function getFeatureItems(tutor: TutorSearchCardData): Array<{ label: string; value: boolean }> {
  return [
    { label: "Home", value: tutor.offersHome },
    { label: "Online", value: tutor.offersOnline },
    { label: "Travel", value: tutor.offersTravel },
    { label: "Teacher", value: tutor.teacher },
    { label: "Student", value: tutor.student },
    { label: "Degree", value: tutor.degree },
    { label: "DBS", value: tutor.dbsVerified }
  ];
}

function getDescription(
  profileTitle: string | null,
  subjects: TutorSearchCardSubject[]
): string {
  if (profileTitle && profileTitle.trim().length > 0) {
    return profileTitle;
  }

  if (subjects.length > 0) {
    return `${subjects[0]?.subject ?? "Tutor"} tutor`;
  }

  return "Tutor profile";
}

export function TutorSearchCard({ tutor, returnHref }: TutorSearchCardProps) {
  const profileHref =
    returnHref.length > 0
      ? `${tutor.profileHref}?returnTo=${encodeURIComponent(returnHref)}`
      : tutor.profileHref;
  const compactAvailability = buildCompactAvailability(tutor);
  void compactAvailability;
  const featureItems = getFeatureItems(tutor);
  const description = getDescription(tutor.profileTitle, tutor.subjects);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(8,24,35,0.06)]">
      <div className="relative aspect-[5/4] w-full overflow-hidden bg-[#eef4fa]">
        {tutor.profilePhotoUrl ? (
          <Image
            src={tutor.profilePhotoUrl}
            alt={`${tutor.preferredName} profile`}
            fill
            sizes="(max-width: 767px) 100vw, (max-width: 1279px) 50vw, (max-width: 1535px) 25vw, 20vw"
            className="object-cover"
          />
        ) : (
          <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef4fa] to-[#dde9f4]">
            <FaUserCircle className="h-20 w-20 text-[#86a4bd]" aria-hidden="true" />
            <span className="absolute bottom-3 right-3 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#1c4966]">
              {getInitials(tutor.preferredName)}
            </span>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          {tutor.isNew ? (
            <span className="rounded-full bg-[#f6c763] px-2.5 py-1 text-[11px] font-semibold text-[#5e4400]">
              New
            </span>
          ) : (
            <span />
          )}

          {tutor.canFavourite ? (
            <PublicTutorFavouriteButton
              tutorUserId={tutor.userId}
              preferredName={tutor.preferredName}
              initialIsFavourite={tutor.isFavourite}
              mode="icon"
            />
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col space-y-4 p-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold text-[#0f2940]">
                {tutor.preferredName}
              </h2>
              <p className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                <span className="truncate">{tutor.locationLabel}</span>
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6d8798]">
                Lesson rate
              </p>
              <p className="mt-1 text-lg font-semibold text-[#0f2940]">
                {getLessonRateLabel(tutor)}
              </p>
            </div>
          </div>

          <p className="line-clamp-2 text-sm leading-5 text-muted-foreground">{description}</p>
        </div>

        {/* <div className="rounded-2xl bg-[#f8fafc] p-3">
          <div className="grid grid-cols-7 gap-1.5">
            {compactAvailability.map((day) => (
              <div key={day.label} className="space-y-1">
                <p className="text-center text-[11px] font-semibold text-[#1c4966]">
                  {day.label}
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {day.states.map((state, index) => (
                    <span
                      key={`${day.label}-${index}`}
                      className={cn("h-1.5 rounded-full", getSegmentClassName(state))}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div> */}

        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
          {featureItems.map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-2 text-[#1c4966]">
              <span>{item.label}</span>
              {item.value ? (
                <Check className="h-4 w-4 text-[#1c4966]" aria-hidden="true" />
              ) : (
                <X className="h-4 w-4 text-[#7a8a99]" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>

        <div className="mt-auto pt-1">
          <Link
            href={profileHref}
            className="inline-flex w-full items-center justify-center rounded-xl border border-[#1FA7A0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1FA7A0] transition-colors hover:bg-[#E6F6F5]"
          >
            View Profile
          </Link>
        </div>
      </div>
    </article>
  );
}
