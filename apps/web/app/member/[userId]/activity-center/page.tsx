export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import type { IconType } from "react-icons";
import { FaBookReader, FaBusinessTime } from "react-icons/fa";
import { ImProfile } from "react-icons/im";

import {
  ActivityCenterCard,
  type ActivityCenterLink
} from "@/components/member/activity-center-card";
import { AccountVerificationAlert } from "@/components/member/account-verification-alert";
import { ValidateChanges } from "@/components/member/validate-changes";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberProfileRoute,
  memberVerificationRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ActivityCenterPageProps = {
  params: Promise<{ userId: string }>;
};

type ActivityCard = {
  title: string;
  links: ActivityCenterLink[];
  icon: IconType;
};

function getActivityCards(userId: number): ActivityCard[] {
  return [
    {
      title: "My Profile",
      icon: ImProfile,
      links: [
        { label: "Create / Amend Profile", href: memberProfileRoute(userId) },
        { label: "Verification", href: memberVerificationRoute(userId) },
        { label: "Messages", href: "/member/messages" },
        { label: "Profile Visits", href: "/member/profile-visits" },
        { label: "Favourites", href: "/member/favourites" }
      ]
    },
    {
      title: "Book your lesson",
      icon: FaBookReader,
      links: [
        { label: "Reset Password", href: "/member/reset-password" },
        { label: "Change Email", href: "/member/change-email" },
        { label: "Settings", href: "/member/settings" }
      ]
    },
    {
      title: "My Business",
      icon: FaBusinessTime,
      links: [{ label: "Schedule or Diary", href: "/member/schedule" }]
    }
  ];
}

function parseRouteUserId(rawUserId: string): number | null {
  if (!/^\d+$/.test(rawUserId)) {
    return null;
  }

  const parsed = Number.parseInt(rawUserId, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function ActivityCenterPage({ params }: ActivityCenterPageProps) {
  const { userId: rawRouteUserId } = await params;

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseRouteUserId(rawRouteUserId);
  if (routeUserId !== sessionMember.userId) {
    redirect(`/member/${sessionMember.userId}/activity-center`);
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  const activityCards = getActivityCards(sessionMember.userId);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <div className="space-y-6 md:space-y-8">
          <header>
            <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Activity Center</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Manage your account activity, profile details, and member tools.
            </p>
          </header>

          {roleFlags.isAdmin ? <ValidateChanges /> : null}

          {roleFlags.isTutor ? <AccountVerificationAlert /> : null}

          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {activityCards.map((card) => (
              <ActivityCenterCard key={card.title} title={card.title} icon={card.icon} links={card.links} />
            ))}
          </section>
        </div>
      </section>
    </main>
  );
}
