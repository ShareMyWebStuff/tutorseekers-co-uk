export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import type { IconType } from "react-icons";
import { FaBookReader, FaBusinessTime, FaCalendarAlt, FaGlobe } from "react-icons/fa";
import { ImProfile } from "react-icons/im";

import {
  ActivityCenterCard,
  type ActivityCenterLink
} from "@/components/member/activity-center-card";
import { AccountVerificationAlert } from "@/components/member/account-verification-alert";
import { ValidateChanges } from "@/components/member/validate-changes";
import { Badge } from "@/components/ui/badge";
import {
  getMemberAccountTypeLabel,
  getMemberRoleFlags
} from "@/lib/member/account-type";
import { isTutorPaymentsEnabledForCurrentEnvironment } from "@/lib/business/service";
import {
  adminBusinessFeesRoute,
  memberBankRoute,
  memberActivityCenterRoute,
  memberProfileAvailabilityRoute,
  memberProfileHolidaysIllnessRoute,
  memberFinancesRoute,
  memberPaymentProviderRoute,
  memberPaymentsRoute,
  memberPersonalInfoRoute,
  memberRequestsRoute,
  memberScheduleRoute,
  memberProfileRoute,
  memberVerificationRoute
} from "@/lib/member/profile-routes";
import { getMemberAccountSettings } from "@/lib/member/account-settings-service";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { activityCenterServiceLinks } from "@/lib/service-routes";

type ActivityCenterPageProps = {
  params: Promise<{ userId: string }>;
};

type ActivityCard = {
  title: string;
  links: ActivityCenterLink[];
  icon: IconType;
};

function getActivityCards(
  userId: number,
  isAdmin: boolean,
  isTutor: boolean,
  tutorPaymentsEnabled: boolean,
  hasCredentialAccount: boolean,
  createdWithGoogle: boolean
): ActivityCard[] {
  const accountSettingsLinks: ActivityCenterLink[] = [];

  if (hasCredentialAccount) {
    accountSettingsLinks.push({ label: "Reset Password", href: "/member/reset-password" });
  }

  if (!createdWithGoogle) {
    accountSettingsLinks.push({ label: "Change Email", href: "/member/change-email" });
  }

  if (isTutor) {
    accountSettingsLinks.push({ label: "Personal Info", href: memberPersonalInfoRoute(userId) });
  }

  accountSettingsLinks.push({ label: "Settings", href: "/member/settings" });

  const cards: ActivityCard[] = [
    {
      title: "My Profile",
      icon: ImProfile,
      links: [
        { label: "Create / Amend Profile", href: memberProfileRoute(userId) },
        ...(isTutor ? [{ label: "Verification & Safety", href: memberVerificationRoute(userId) }] : []),
        { label: "Messages", href: "/member/messages" },
        { label: "Profile Visits", href: "/member/profile-visits" },
        { label: "Favourites", href: "/member/favourites" }
      ]
    },
    {
      title: "Account Settings",
      icon: FaBookReader,
      links: accountSettingsLinks
    }
  ];

  if (isTutor) {
    cards.push({
      title: "My Lessons",
      icon: FaCalendarAlt,
      links: [
        {
          label: "Tutoring Availability",
          href: memberProfileAvailabilityRoute(userId, {
            returnTo: memberActivityCenterRoute(userId)
          })
        },
        {
          label: "Diary",
          href: memberScheduleRoute()
        },
        {
          label: "Booking Requests",
          href: memberRequestsRoute()
        },
        {
          label: "Holidays / Illness",
          href: memberProfileHolidaysIllnessRoute(userId)
        }
      ]
    });

    cards.push({
      title: "My Business",
      icon: FaBusinessTime,
      links: [
        {
          label: "Payment Provider",
          href: memberPaymentProviderRoute()
        },
        ...(tutorPaymentsEnabled
          ? [
              {
                label: "Payments",
                href: memberPaymentsRoute()
              }
            ]
          : []),
        {
          label: "Finances",
          href: memberFinancesRoute()
        },
        {
          label: "Bank",
          href: memberBankRoute()
        }
      ]
    });
  } else if (isAdmin) {
    cards.push({
      title: "My Business",
      icon: FaBusinessTime,
      links: [
        {
          label: "Fees",
          href: adminBusinessFeesRoute()
        }
      ]
    });
  } else {
    cards.push({
      title: "My Lessons",
      icon: FaBusinessTime,
      links: [
        {
          label: "Diary",
          href: memberScheduleRoute()
        },
        {
          label: "Requests",
          href: memberRequestsRoute()
        },
        {
          label: "Holidays / Illness",
          href: memberProfileHolidaysIllnessRoute(userId)
        }
      ]
    });

    cards.push({
      title: "My Business",
      icon: FaBusinessTime,
      links: [
        {
          label: "Payments",
          href: memberPaymentsRoute()
        }
      ]
    });
  }

  cards.push({
    title: "Other Services",
    icon: FaGlobe,
    links: activityCenterServiceLinks
  });

  return cards;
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
  const accountTypeLabel = getMemberAccountTypeLabel(sessionMember.accountType);
  const accountSettings = await getMemberAccountSettings(sessionMember);
  const tutorPaymentsEnabled = roleFlags.isTutor
    ? await isTutorPaymentsEnabledForCurrentEnvironment(sessionMember.userId)
    : false;
  const activityCards = getActivityCards(
    sessionMember.userId,
    roleFlags.isAdmin,
    roleFlags.isTutor,
    tutorPaymentsEnabled,
    accountSettings?.hasCredentialAccount ?? false,
    accountSettings?.createdWithGoogle ?? false
  );

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <div className="space-y-6 md:space-y-8">
          <header>
            <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Activity Center</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Manage your account activity, profile details, and member tools.
            </p>
            <div className="mt-3">
              <Badge variant="secondary">Account type: {accountTypeLabel}</Badge>
            </div>
          </header>

          {roleFlags.isAdmin ? <ValidateChanges /> : null}

          {roleFlags.isTutor ? <AccountVerificationAlert /> : null}

          <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
            {activityCards.map((card) => (
              <ActivityCenterCard key={card.title} title={card.title} icon={card.icon} links={card.links} />
            ))}
          </section>
        </div>
      </section>
    </main>
  );
}
