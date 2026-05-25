"use client";

import Image from "next/image";
import Link from "next/link";
import { LogIn, User, UserPlus } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { HeaderDesktopNavDropdown } from "@/components/header-desktop-nav-dropdown";
import { HeaderMobileMenu } from "@/components/header-mobile-menu";
import { HeaderNotificationsClient } from "@/components/header-notifications-client";
import { Button } from "@/components/ui/button";
import type { HeaderNotificationsData } from "@/lib/header-notifications/types";
import { buildSignInRoute, buildSignUpRoute } from "@/lib/auth-routes";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { marketingCompactPrimaryCtaClass } from "@/lib/marketing/cta-styles";
import { buildTutorSubjectRoute } from "@/lib/search/tutor-search-shared";
import { becomeTutorRoute, servicesMenuLinks, tutorSearchRoute } from "@/lib/service-routes";

const outlineButtonClass =
  "border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground";
const headerPrimaryCtaClass = `${marketingCompactPrimaryCtaClass} border-0 focus-visible:ring-[#F05A28] focus-visible:ring-offset-primary`;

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

type HeaderSessionState = {
  isSignedIn: boolean;
  userId: number | null;
  notifications: HeaderNotificationsData | null;
};

async function loadHeaderSession(signal: AbortSignal): Promise<HeaderSessionState | null> {
  try {
    const response = await fetch("/api/member/header-session", {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json"
      },
      signal
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as HeaderSessionState;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }

    return null;
  }
}

export function Header() {
  const signInHref = buildSignInRoute();
  const registerHref = buildSignUpRoute();
  const pathname = usePathname();
  const [sessionState, setSessionState] = useState<HeaderSessionState>({
    isSignedIn: false,
    userId: null,
    notifications: null
  });

  useEffect(() => {
    const controller = new AbortController();

    void (async () => {
      const nextSession = await loadHeaderSession(controller.signal);
      if (nextSession) {
        setSessionState(nextSession);
      }
    })();

    return () => controller.abort();
  }, [pathname]);

  const isSignedIn = sessionState.isSignedIn && typeof sessionState.userId === "number";
  const signedInUserId = isSignedIn ? sessionState.userId : null;
  const logoHref = signedInUserId ? memberActivityCenterRoute(signedInUserId) : "/";
  const homeHref = logoHref;
  const initialNotifications = isSignedIn
    ? (sessionState.notifications ?? emptyHeaderNotifications)
    : null;

  return (
    <header className="w-full bg-primary text-primary-foreground">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-4">
          <Link href={logoHref} className="flex min-w-0 shrink-0 items-center">
            <Image
              src="/logo.png"
              alt="TutorSeekers"
              width={1162}
              height={215}
              priority
              className="block h-10 w-auto sm:h-12 md:h-14 md:translate-y-1"
            />
          </Link>

          <div className="hidden items-center gap-4 md:flex">
            {isSignedIn ? (
              <SignOutButton className={outlineButtonClass} />
            ) : (
              <>
                <Button
                  asChild
                  className={headerPrimaryCtaClass}
                >
                  <Link href={becomeTutorRoute}>
                    <UserPlus className="h-4 w-4" />
                    Become a Tutor
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  className="text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                >
                    <Link href={signInHref}>
                      <LogIn className="h-4 w-4" />
                      Sign In
                    </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  className="text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                >
                    <Link href={registerHref}>
                      <User className="h-4 w-4" />
                      Sign Up
                    </Link>
                </Button>
              </>
            )}
          </div>

          <HeaderMobileMenu isSignedIn={isSignedIn} homeHref={homeHref} />
        </div>
      </div>

      <div className="w-full border-t border-primary-foreground/15" />

      <div className="mx-auto hidden w-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 md:flex lg:px-8">
        <nav className="flex items-center gap-2 py-3" aria-label="Primary navigation">
          <Button
            asChild
            variant="ghost"
            className="justify-start px-3 text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
          >
            <Link href={homeHref}>Home</Link>
          </Button>

          {isSignedIn ? (
            <>
              <HeaderDesktopNavDropdown
                label="Search"
                items={[
                  { href: "/search/courses", label: "Courses" },
                  { href: tutorSearchRoute, label: "Tutor Search" },
                  { href: buildTutorSubjectRoute("maths"), label: "Maths Tutors" }
                ]}
              />
              <HeaderDesktopNavDropdown label="Services" items={servicesMenuLinks} />
            </>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                className="justify-start px-3 text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
              >
                <Link href={tutorSearchRoute}>Find a Tutor</Link>
              </Button>
              <HeaderDesktopNavDropdown label="Resources" items={servicesMenuLinks} />
            </>
          )}
        </nav>

        {signedInUserId && initialNotifications ? (
          <HeaderNotificationsClient
            userId={signedInUserId}
            initialData={initialNotifications}
            className="py-3"
          />
        ) : null}
      </div>
    </header>
  );
}
