import Image from "next/image";
import Link from "next/link";
import {
  LogIn,
  UserPlus,
} from "lucide-react";

import { HeaderDesktopNavDropdown } from "@/components/header-desktop-nav-dropdown";
import { HeaderNotificationsClient } from "@/components/header-notifications-client";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { HeaderMobileMenu } from "@/components/header-mobile-menu";
import { Button } from "@/components/ui/button";
import { getHeaderNotificationsData } from "@/lib/header-notifications/service";
import type { HeaderNotificationsData } from "@/lib/header-notifications/types";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { servicesMenuLinks } from "@/lib/service-routes";
import { buildTutorSubjectRoute } from "@/lib/search/tutor-search-shared";

const outlineButtonClass =
  "border-[#e7e9ec] text-[#e7e9ec] bg-transparent hover:bg-[#e7e9ec]/10 hover:text-[#e7e9ec]";

const emptyHeaderNotifications: HeaderNotificationsData = {
  mail: {
    unreadCount: 0,
    items: []
  },
  bookingRequests: {
    unreadCount: 0,
    items: []
  }
};

export async function Header() {
  let isSignedIn = false;
  let signedInUserId: number | null = null;
  let logoHref = "/";
  let homeHref = "/";
  let initialNotifications: HeaderNotificationsData | null = null;
  try {
    const sessionMember = await getSessionMemberContext();
    isSignedIn = Boolean(sessionMember?.userId);
    if (sessionMember?.userId) {
      signedInUserId = sessionMember.userId;
      logoHref = memberActivityCenterRoute(sessionMember.userId);
      homeHref = logoHref;
    }
  } catch {
    // Auth is optional for initial render; fall back to signed-out UI.
    isSignedIn = false;
    signedInUserId = null;
    logoHref = "/";
    homeHref = "/";
  }

  if (signedInUserId) {
    try {
      initialNotifications = await getHeaderNotificationsData(signedInUserId);
    } catch {
      initialNotifications = emptyHeaderNotifications;
    }
  }

  return (
    <header className="w-full bg-primary text-primary-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-4">
          <Link href={logoHref} className="min-w-0">
            <Image
              src="/logo.png"
              alt="TutorSeekers"
              width={420}
              height={110}
              priority
              className="h-auto w-45 sm:w-60 md:w-[320px]"
            />
          </Link>

          <div className="hidden items-center gap-3 md:flex">
            {isSignedIn ? (
              <SignOutButton className={outlineButtonClass} />
            ) : (
              <>
                <Button asChild variant="outline" className={outlineButtonClass}>
                  <Link href="/auth/sign-in">
                    <LogIn className="mr-2 h-4 w-4" />
                    Sign In
                  </Link>
                </Button>
                <Button asChild variant="outline" className={outlineButtonClass}>
                  <Link href="/auth/sign-up">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Register
                  </Link>
                </Button>
              </>
            )}
          </div>

          <HeaderMobileMenu
            isSignedIn={isSignedIn}
            outlineButtonClass={outlineButtonClass}
            homeHref={homeHref}
          />
        </div>
      </div>

      <div className="w-full border-t border-[#e7e9ec]" />

      <div className="mx-auto hidden w-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 md:flex lg:px-8">
        <nav className="flex items-center gap-2 py-3" aria-label="Primary navigation">
          <Button asChild variant="ghost" className="justify-start px-3 text-primary-foreground hover:bg-primary-hover">
            <Link href={homeHref}>Home</Link>
          </Button>

          <HeaderDesktopNavDropdown
            label="Search"
            items={[
              { href: "/search/courses", label: "Courses" },
              { href: "/tutor-search", label: "Tutor Search" },
              { href: buildTutorSubjectRoute("maths"), label: "Maths Tutors" }
            ]}
          />

          <HeaderDesktopNavDropdown
            label="Services"
            items={servicesMenuLinks}
          />
        </nav>

        {signedInUserId && initialNotifications ? (
          <HeaderNotificationsClient initialData={initialNotifications} className="py-3" />
        ) : null}
      </div>
    </header>
  );
}
