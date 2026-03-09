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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

const outlineButtonClass =
  "border-[#e7e9ec] text-[#e7e9ec] bg-transparent hover:bg-[#e7e9ec]/10 hover:text-[#e7e9ec]";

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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="px-3 text-primary-foreground hover:bg-primary-hover">
                Search
                <ChevronDown className="ml-1 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem asChild>
                <Link href="/search/courses">Courses</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/search/tutors">Tutors</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/search/resources">Resources</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="px-3 text-primary-foreground hover:bg-primary-hover">
                Students
                <ChevronDown className="ml-1 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem asChild>
                <Link href="/students/dashboard">Dashboard</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/students/profile">Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/students/settings">Settings</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>
      </div>
    </header>
  );
}
