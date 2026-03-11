import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  LogIn,
  UserPlus,
} from "lucide-react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { HeaderMobileMenu } from "@/components/header-mobile-menu";
import { Button } from "@/components/ui/button";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { servicesMenuLinks } from "@/lib/service-routes";
import { buildTutorSubjectRoute } from "@/lib/search/tutor-search-shared";

const outlineButtonClass =
  "border-[#e7e9ec] text-[#e7e9ec] bg-transparent hover:bg-[#e7e9ec]/10 hover:text-[#e7e9ec]";

type DesktopNavDropdownProps = {
  label: string;
  items: Array<{
    href: string;
    label: string;
  }>;
};

function DesktopNavDropdown({ label, items }: DesktopNavDropdownProps) {
  return (
    <div className="group relative">
      <Button
        type="button"
        variant="ghost"
        className="px-3 text-primary-foreground hover:bg-primary-hover focus-visible:bg-primary-hover"
        aria-haspopup="menu"
      >
        {label}
        <ChevronDown className="ml-1 h-4 w-4 transition-transform duration-150 group-hover:rotate-180 group-focus-within:rotate-180" />
      </Button>

      <div
        role="menu"
        className="pointer-events-none invisible absolute left-0 top-full z-50 min-w-52 rounded-xl border border-[#d4dce4] bg-white p-1 opacity-0 shadow-lg transition-all duration-150 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100"
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            role="menuitem"
            className="block rounded-lg px-3 py-2 text-sm font-medium text-[#1c4966] transition-colors hover:bg-[#eef4fa] focus:bg-[#eef4fa] focus:outline-none"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export async function Header() {
  let isSignedIn = false;
  let logoHref = "/";
  let homeHref = "/";
  try {
    const sessionMember = await getSessionMemberContext();
    isSignedIn = Boolean(sessionMember?.userId);
    if (sessionMember?.userId) {
      logoHref = memberActivityCenterRoute(sessionMember.userId);
      homeHref = logoHref;
    }
  } catch {
    // Auth is optional for initial render; fall back to signed-out UI.
    isSignedIn = false;
    logoHref = "/";
    homeHref = "/";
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

      <div className="mx-auto hidden w-full max-w-[1280px] px-4 sm:px-6 md:flex lg:px-8">
        <nav className="flex items-center gap-2 py-3" aria-label="Primary navigation">
          <Button asChild variant="ghost" className="justify-start px-3 text-primary-foreground hover:bg-primary-hover">
            <Link href={homeHref}>Home</Link>
          </Button>

          <DesktopNavDropdown
            label="Search"
            items={[
              { href: "/search/courses", label: "Courses" },
              { href: "/tutor-search", label: "Tutor Search" },
              { href: buildTutorSubjectRoute("maths"), label: "Maths Tutors" }
            ]}
          />

          <DesktopNavDropdown
            label="Services"
            items={servicesMenuLinks}
          />
        </nav>
      </div>
    </header>
  );
}
