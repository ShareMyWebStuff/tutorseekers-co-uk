export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Languages,
  Lightbulb,
  MapPin,
  MinusCircle,
  PencilLine,
  Rocket,
  UserRound,
  Video,
  type LucideIcon
} from "lucide-react";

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
import { getMemberAccountTypeLabel, getMemberRoleFlags } from "@/lib/member/account-type";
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
  memberProfileAvailabilityRoute,
  memberProfileExamsRoute,
  memberProfileRoute,
  memberProfileSectionRoute,
  membersProfileMediaProfileViewRoute,
  membersTutorProfileRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import {
  getTutorProfileTipsData,
  type TutorProfileChecklistItem,
  type TutorProfileChecklistKey
} from "@/lib/member/profile-tips-service";

type MemberProfileHubPageProps = {
  params: Promise<{ userId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const DEFAULT_PROFILE_HEADER_STATS = [{ label: "Joined", value: "-" }];
const PROFILE_TIPS_RETURN_TO = "/member/profile-visits/profile-tips";
const PROFILE_VISITS_RETURN_TO = "/member/profile-visits";
const FAVOURITES_RETURN_TO = "/member/favourites";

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

function getChecklistItem(
  checklist: TutorProfileChecklistItem[],
  key: TutorProfileChecklistKey
): TutorProfileChecklistItem | undefined {
  return checklist.find((item) => item.key === key);
}

function getHeaderStatValue(stats: Array<{ label: string; value: string }>, label: string): string {
  const normalizedLabel = label.trim().toLowerCase();
  return stats.find((stat) => stat.label.trim().toLowerCase() === normalizedLabel)?.value ?? "-";
}

function getProfileAboutText(aboutData: ReturnType<typeof getAboutFromProcedureResult>): string {
  return aboutData.values.aboutYou.trim();
}

function ParentStudentHeaderCard({
  userId,
  displayName,
  accountTypeLabel,
  location,
  description,
  joined,
  lastOnline,
  profilePhotoUrl
}: {
  userId: number;
  displayName: string;
  accountTypeLabel: string;
  location: string;
  description: string;
  joined: string;
  lastOnline: string;
  profilePhotoUrl: string | null;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)_minmax(260px,420px)] lg:items-start">
        <div className="relative h-52 w-52">
          <div className="h-full w-full overflow-hidden rounded-xl bg-[#EEF4FA]">
            {profilePhotoUrl ? (
              <img
                src={profilePhotoUrl}
                alt={`${displayName} profile photo`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EEF4FA] to-[#DDE9F4]">
                <UserRound className="h-28 w-28 text-[#86A4BD]" aria-hidden="true" />
              </div>
            )}
          </div>
          <Link
            href={`${membersProfileMediaProfileViewRoute(userId, "photo")}?returnTo=${encodeURIComponent(
              memberProfileRoute(userId)
            )}`}
            aria-label="Manage profile photo"
            className="absolute -right-2 -top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c9d9e6] bg-white text-[#1c4966] shadow-sm transition-colors hover:bg-[#eef4fa]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl font-semibold text-[#102F45]">{displayName}</h2>
              <span className="rounded-full bg-[#DFF7EF] px-3 py-1 text-sm font-semibold text-[#0F9F8F]">
                {accountTypeLabel}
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
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-lg font-semibold text-[#102F45]">Profile details</h3>
            <Button asChild>
              <Link href={memberProfileSectionRoute(userId, "overview")}>Edit profile</Link>
            </Button>
          </div>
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

function ParentStudentAboutCard({
  userId,
  aboutText
}: {
  userId: number;
  aboutText: string;
}) {
  const displayText = aboutText.length > 0 ? aboutText : "Tell tutors a little more about what you are looking for.";

  return (
    <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
            <UserRound className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-[#102F45]">About You</h2>
            <p className="mt-1 text-sm text-[#31536A]">
              Tell tutors a little more about what you are looking for.
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href={memberProfileSectionRoute(userId, "about")}>Edit</Link>
        </Button>
      </div>

      <div className="mt-6 rounded-lg border border-dashed border-[#C8D6E2] bg-[#FBFDFF] p-5">
        <p className="whitespace-pre-wrap text-base leading-7 text-[#1C4966]">{displayText}</p>
      </div>
    </div>
  );
}

function ParentStudentVisibilityCard({ previewHref }: { previewHref: string }) {
  return (
    <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
            <Eye className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-[#102F45]">What tutors can see</h2>
            <p className="mt-1 text-sm text-[#31536A]">This is how your profile appears to tutors.</p>
          </div>
        </div>
        <Button asChild variant="outline" className="border-[#C8D6E2] bg-white text-[#0F766E]">
          <Link href={previewHref}>
            <Eye className="h-4 w-4" aria-hidden="true" />
            Preview profile
          </Link>
        </Button>
      </div>
    </div>
  );
}

function ParentStudentGuidanceCard({ guidanceHref }: { guidanceHref: string }) {
  const tips = [
    {
      icon: PencilLine,
      title: "Be specific",
      text: "Share the subjects, level and goals you need help with."
    },
    {
      icon: BookOpen,
      title: "Include key details",
      text: "Let tutors know about availability, preferred lesson format and any learning challenges."
    },
    {
      icon: CheckCircle2,
      title: "Update your profile",
      text: "Keeping your profile up to date helps tutors find and message you more easily."
    }
  ];

  return (
    <aside className="rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <Lightbulb className="h-6 w-6 text-[#0F9F8F]" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-[#102F45]">Tips for getting the best tutor</h2>
      </div>
      <div className="mt-7 space-y-7">
        {tips.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#102F45]">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-[#31536A]">{text}</p>
            </div>
          </div>
        ))}
      </div>
      <Button asChild variant="outline" className="mt-8 w-full border-[#C8D6E2] bg-white text-[#0F766E]">
        <Link href={guidanceHref}>
          View full guidance
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Button>
    </aside>
  );
}

type TutorChecklistDisplayItem = {
  label: string;
  complete: boolean;
  optional?: boolean;
  actionLabel: string;
  href: string;
};

function ProfileStrengthCard({
  percent,
  tipsHref
}: {
  percent: number;
  tipsHref: string;
}) {
  return (
    <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-[#102F45]">Profile strength</h2>
      <div className="mt-5 flex items-center gap-5">
        <div
          className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(#0F9F8F ${percent * 3.6}deg, #E6EDF4 0deg)`
          }}
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-xl font-semibold text-[#102F45]">
            {percent}%
          </div>
        </div>
        <div>
          <p className="font-semibold text-[#102F45]">{percent >= 70 ? "Good progress!" : "Good start!"}</p>
          <p className="mt-1 text-sm leading-5 text-[#52677A]">
            Complete the remaining steps to increase your visibility and get more enquiries.
          </p>
        </div>
      </div>
      <Link
        href={tipsHref}
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0F9F8F]"
      >
        See tips for each section
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

function ProfileChecklistCard({ items, publicProfileHref }: {
  items: TutorChecklistDisplayItem[];
  publicProfileHref: string;
}) {
  return (
    <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-[#102F45]">Profile checklist</h2>
      <div className="mt-5 divide-y divide-[#E6EDF4] border-t border-[#E6EDF4]">
        {items.map((item) => {
          const Icon = item.complete ? CheckCircle2 : item.optional ? MinusCircle : AlertCircle;
          const statusClass = item.complete
            ? "text-[#0F9F8F]"
            : item.optional
              ? "text-[#9AAABB]"
              : "text-[#F59E0B]";
          const actionClass = item.complete ? "text-[#0F9F8F]" : item.optional ? "text-[#52677A]" : "text-[#F15A24]";

          return (
            <Link
              key={item.label}
              href={item.href}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
            >
              <Icon className={`h-5 w-5 ${statusClass}`} aria-hidden="true" />
              <span className="text-sm font-semibold text-[#102F45]">{item.label}</span>
              <span className={`col-start-2 text-xs font-semibold ${actionClass} sm:col-start-auto`}>
                {item.actionLabel}
              </span>
            </Link>
          );
        })}
      </div>
      <Button asChild variant="outline" className="mt-5 w-full border-[#c8d6e2] bg-white text-[#0F766E]">
        <Link href={publicProfileHref}>
          <Eye className="h-4 w-4" aria-hidden="true" />
          View my profile
        </Link>
      </Button>
    </div>
  );
}

function QuickWinsCard({ items }: {
  items: Array<{
    icon: LucideIcon;
    title: string;
    text: string;
    href: string;
    actionLabel: string;
  }>;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0F9F8F]">
          <Rocket className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg font-semibold text-[#102F45]">Quick wins</h2>
          <p className="mt-1 text-sm text-[#52677A]">
            Complete these key steps to start getting more enquiries.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {items.map(({ icon: Icon, title, text, href, actionLabel }) => (
          <div key={title} className="rounded-lg bg-white/55 p-4">
            <Icon className="h-8 w-8 text-[#0F9F8F]" aria-hidden="true" />
            <h3 className="mt-4 text-sm font-semibold text-[#102F45]">{title}</h3>
            <p className="mt-2 text-sm leading-5 text-[#31536A]">{text}</p>
            <Link
              href={href}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#0F9F8F]"
            >
              {actionLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

function TutorSupportCard({
  tone,
  icon: Icon,
  title,
  text,
  href,
  linkLabel
}: {
  tone: "teal" | "purple";
  icon: LucideIcon;
  title: string;
  text: string;
  href: string;
  linkLabel: string;
}) {
  const isTeal = tone === "teal";

  return (
    <div
      className={`min-w-0 rounded-xl border p-6 shadow-sm ${
        isTeal ? "border-[#B7E3DC] bg-[#E6F4F1]" : "border-[#D9D3F7] bg-[#F1EEFF]"
      }`}
    >
      <Icon className={`h-8 w-8 ${isTeal ? "text-[#0F9F8F]" : "text-[#5B45D6]"}`} aria-hidden="true" />
      <h2 className="mt-4 text-lg font-semibold text-[#102F45]">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-[#31536A]">{text}</p>
      <Link href={href} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#0F9F8F]">
        {linkLabel}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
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
  const [profilePhotoUrl, rejectedProfileMedia, availabilitySummary, profileTipsData] = await Promise.all([
    getVerifiedActiveProfilePhotoUrl(profileProcedureResult, sessionMember.userId),
    getRejectedProfileMediaSummaries(sessionMember.userId),
    roleFlags.isTutor ? getTutorAvailabilitySummary(sessionMember.userId) : Promise.resolve(null),
    roleFlags.isTutor ? getTutorProfileTipsData(sessionMember.userId) : Promise.resolve(null)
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
  const returnTo = readSearchParamValue(resolvedSearchParams.returnTo);
  const isFavouritesReturn = returnTo?.startsWith(FAVOURITES_RETURN_TO) ?? false;
  const allowedReturnTo =
    returnTo === PROFILE_TIPS_RETURN_TO || returnTo === PROFILE_VISITS_RETURN_TO || isFavouritesReturn
      ? returnTo
      : undefined;
  const backHref = allowedReturnTo ?? memberActivityCenterRoute(sessionMember.userId);
  const backLabel =
    returnTo === PROFILE_TIPS_RETURN_TO
      ? "Back to Profile Tips"
      : returnTo === PROFILE_VISITS_RETURN_TO
        ? "Back to Profile Visits"
        : isFavouritesReturn
          ? "Back to Favourites"
          : "Back to Activity Center";

  const displayName =
    profileHeader.preferredName.length > 0
      ? profileHeader.preferredName
      : `Member ${sessionMember.userId}`;

  if (roleFlags.isTutor && profileTipsData) {
    const currentProfileRoute = memberProfileRoute(sessionMember.userId);
    const profilePhotoHref = membersProfileMediaProfileViewRoute(sessionMember.userId, "photo");
    const aboutHref = memberProfileSectionRoute(sessionMember.userId, "about");
    const subjectsHref = memberProfileSectionRoute(sessionMember.userId, "subjects");
    const availabilityHref = memberProfileAvailabilityRoute(sessionMember.userId);
    const qualificationsHref = memberProfileExamsRoute(sessionMember.userId);
    const languagesHref = memberProfileSectionRoute(sessionMember.userId, "languages");
    const videoHref = membersProfileMediaProfileViewRoute(sessionMember.userId, "video");
    const publicProfileHref = `${membersTutorProfileRoute(sessionMember.userId)}?returnTo=${encodeURIComponent(currentProfileRoute)}`;
    const profileTipsHref = "/member/profile-visits/profile-tips";

    const photoCheck = getChecklistItem(profileTipsData.checklist, "photo");
    const aboutCheck = getChecklistItem(profileTipsData.checklist, "about");
    const subjectsCheck = getChecklistItem(profileTipsData.checklist, "subjects");
    const availabilityCheck = getChecklistItem(profileTipsData.checklist, "availability");
    const qualificationsCheck = getChecklistItem(profileTipsData.checklist, "qualifications");
    const videoCheck = getChecklistItem(profileTipsData.checklist, "video");

    const checklistItems: TutorChecklistDisplayItem[] = [
      {
        label: "Profile photo",
        complete: photoCheck?.complete ?? false,
        actionLabel: photoCheck?.complete ? "Complete" : "Add photo",
        href: profilePhotoHref
      },
      {
        label: "About you",
        complete: aboutCheck?.complete ?? false,
        actionLabel: aboutCheck?.complete ? "Complete" : "Add details",
        href: aboutHref
      },
      {
        label: "Subjects taught",
        complete: subjectsCheck?.complete ?? false,
        actionLabel: subjectsCheck?.complete ? "Complete" : "Add subjects",
        href: subjectsHref
      },
      {
        label: "Tutoring availability",
        complete: availabilityCheck?.complete ?? false,
        actionLabel: availabilityCheck?.complete ? "Complete" : "Add availability",
        href: availabilityHref
      },
      {
        label: "Qualifications",
        complete: qualificationsCheck?.complete ?? false,
        actionLabel: qualificationsCheck?.complete ? "Complete" : "Add details",
        href: qualificationsHref
      },
      {
        label: "Languages",
        complete: profileLanguages.length > 0,
        optional: true,
        actionLabel: profileLanguages.length > 0 ? "Complete" : "Optional",
        href: languagesHref
      },
      {
        label: "Video introduction",
        complete: videoCheck?.complete ?? false,
        optional: true,
        actionLabel: videoCheck?.complete ? "Complete" : "Optional",
        href: videoHref
      }
    ];
    const requiredChecklistItems = checklistItems.filter((item) => !item.optional);
    const tutorProfileStrengthPercent = Math.round(
      (requiredChecklistItems.filter((item) => item.complete).length / requiredChecklistItems.length) * 100
    );

    const quickWinItems = [
      {
        icon: Camera,
        title: "Add a profile photo",
        text: "Profiles with photos get more views.",
        href: profilePhotoHref,
        actionLabel: photoCheck?.complete ? "Manage photo" : "Add photo"
      },
      {
        icon: UserRound,
        title: "Write about yourself",
        text: "A strong bio helps students understand how you teach.",
        href: aboutHref,
        actionLabel: aboutCheck?.complete ? "Edit about you" : "Add about you"
      },
      {
        icon: CalendarDays,
        title: "Set your availability",
        text: "Students can't book you until you add availability.",
        href: availabilityHref,
        actionLabel: availabilityCheck?.complete ? "Manage availability" : "Set availability"
      }
    ];

    return (
      <main className="flex-1 bg-[#F7FAFC] py-8 md:py-10">
        <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
          <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
            <Link href={backHref}>
              <FaArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>
          </Button>

          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">My Profile</h1>
            <p className="max-w-3xl text-sm leading-6 text-[#52677A]">
              Keep your profile up to date to attract more students and bookings.
            </p>
          </div>

          <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
            <div className="min-w-0 space-y-5">
              <ProfileHeaderCard
                userId={sessionMember.userId}
                preferredName={displayName}
                profileTitle={profileHeader.profileTitle}
                statusText={profileHeader.statusText}
                rating={profileHeader.rating}
                reviewCount={profileHeader.reviewCount}
                showReviewSummary={visibility.showReviews}
                showTutorSummary
                showVideoButton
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

              <QuickWinsCard items={quickWinItems} />

              <AboutSectionCard
                userId={sessionMember.userId}
                aboutData={aboutData}
                showTeachingSections
                showStatusBadge={aboutData.status !== "verified"}
              />

              {visibility.showSubjects ? (
                <SubjectsSectionCard userId={sessionMember.userId} subjects={profileSubjects} />
              ) : null}

              {availabilityView && currentWeekStartDate ? (
                <AvailabilitySectionCard
                  userId={sessionMember.userId}
                  availability={availabilityView}
                  currentWeekStartDate={currentWeekStartDate}
                />
              ) : (
                <SectionCard
                  title="Tutoring Availability"
                  actionLabel="Add"
                  actionHref={availabilityHref}
                >
                  <EmptyState message="No availability has been set for this week." />
                </SectionCard>
              )}

              {visibility.showQualifications ? (
                <QualificationsSectionCard
                  userId={sessionMember.userId}
                  qualifications={qualifications}
                />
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
                    <div className="rounded-lg border border-dashed border-[#c8d6e2] bg-[#F8FBFE] p-4">
                      <p className="text-sm text-[#52677A]">You don't have any reviews yet.</p>
                      <div className="mt-4 rounded-lg border border-[#c8d6e2] bg-white p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3">
                            <StarRating rating={0} reviewCount={0} />
                            <div>
                              <p className="text-sm font-semibold text-[#102F45]">
                                Ask your first student for a review
                              </p>
                              <p className="mt-1 text-sm text-[#52677A]">
                                After a lesson, ask your student to leave a review to help others choose you.
                              </p>
                            </div>
                          </div>
                          <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#0F766E]">
                            <Link href={profileTipsHref}>Learn how</Link>
                          </Button>
                        </div>
                      </div>
                    </div>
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

            <aside className="min-w-0 space-y-5">
              <ProfileStrengthCard percent={tutorProfileStrengthPercent} tipsHref={profileTipsHref} />
              <ProfileChecklistCard items={checklistItems} publicProfileHref={publicProfileHref} />
              <TutorSupportCard
                tone="teal"
                icon={Lightbulb}
                title="Why this matters"
                text="Tutors with complete profiles get up to 3x more enquiries and bookings."
                href={profileTipsHref}
                linkLabel="See tips for more views"
              />
              <TutorSupportCard
                tone="purple"
                icon={Video}
                title="Want more bookings?"
                text="Responding quickly and keeping your availability up to date can significantly increase your chances of getting booked."
                href={profileTipsHref}
                linkLabel="See our top tips"
              />
            </aside>
          </div>
        </section>
      </main>
    );
  }

  if (roleFlags.isParentOrStudent) {
    const aboutText = getProfileAboutText(aboutData);
    const accountTypeLabel = roleFlags.isParent ? "Parent" : getMemberAccountTypeLabel(sessionMember.accountType);
    const profileDescription =
      profileHeader.profileTitle ?? (aboutText.length > 0 ? aboutText : "Tell tutors what support you are looking for.");
    const currentProfileHref = memberProfileRoute(sessionMember.userId);
    const previewProfileHref = `${membersTutorProfileRoute(sessionMember.userId)}?returnTo=${encodeURIComponent(
      currentProfileHref
    )}`;
    const guidanceHref = `/member/profile-visits/guidance?returnTo=${encodeURIComponent(currentProfileHref)}`;

    return (
      <main className="flex-1 bg-[#F7FAFC] py-8 md:py-10">
        <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
          <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
            <Link href={backHref}>
              <FaArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>
          </Button>

          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">My Profile</h1>
            <p className="max-w-3xl text-sm leading-6 text-[#52677A]">
              Keep your profile up to date so tutors understand what support you need.
            </p>
          </div>

          <ParentStudentHeaderCard
            userId={sessionMember.userId}
            displayName={displayName}
            accountTypeLabel={accountTypeLabel}
            location={profileHeader.statusText}
            description={profileDescription}
            joined={getHeaderStatValue(profileHeader.headerStats, "Joined")}
            lastOnline={getHeaderStatValue(profileHeader.headerStats, "Last online")}
            profilePhotoUrl={profilePhotoUrl}
          />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
            <div className="space-y-5">
              <ParentStudentAboutCard userId={sessionMember.userId} aboutText={aboutText} />
              <ParentStudentVisibilityCard previewHref={previewProfileHref} />
            </div>
            <ParentStudentGuidanceCard guidanceHref={guidanceHref} />
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={backHref}>
            <FaArrowLeft className="h-4 w-4" />
            {backLabel}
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
