"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronRight, LogIn, Menu, User, UserPlus } from "lucide-react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { buildSignInRoute, buildSignUpRoute } from "@/lib/auth-routes";
import { marketingCompactPrimaryCtaClass } from "@/lib/marketing/cta-styles";
import { buildTutorSubjectRoute } from "@/lib/search/tutor-search-shared";
import { becomeTutorRoute, servicesMenuLinks, tutorSearchRoute } from "@/lib/service-routes";

type HeaderMobileMenuProps = {
  isSignedIn: boolean;
  homeHref: string;
};

const headerPrimaryCtaClass = `${marketingCompactPrimaryCtaClass} border-0 focus-visible:ring-[#F05A28] focus-visible:ring-offset-primary`;

export function HeaderMobileMenu({ isSignedIn, homeHref }: HeaderMobileMenuProps) {
  const signInHref = buildSignInRoute();
  const registerHref = buildSignUpRoute();
  const [isOpen, setIsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);

  function handleOpenChange(nextOpen: boolean): void {
    setIsOpen(nextOpen);
    if (!nextOpen) {
      setSearchOpen(false);
      setResourcesOpen(false);
    }
  }

  function handleNavigate(): void {
    handleOpenChange(false);
  }

  return (
    <div className="md:hidden">
      <Sheet open={isOpen} onOpenChange={handleOpenChange}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="right"
          className="w-[320px] max-w-[90vw] border-primary-foreground/10 bg-primary text-primary-foreground"
        >
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              {isSignedIn ? (
                <SignOutButton className="w-full justify-start border border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" />
              ) : (
                <>
                  <Button
                    asChild
                    className={`w-full justify-start ${headerPrimaryCtaClass}`}
                  >
                    <Link href={becomeTutorRoute} onClick={handleNavigate}>
                      <UserPlus className="h-4 w-4" />
                      Become a Tutor
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    className="w-full justify-start text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                  >
                    <Link href={signInHref} onClick={handleNavigate}>
                      <LogIn className="h-4 w-4" />
                      Sign In
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    className="w-full justify-start text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground"
                  >
                    <Link href={registerHref} onClick={handleNavigate}>
                      <User className="h-4 w-4" />
                      Sign Up
                    </Link>
                  </Button>
                </>
              )}
            </div>

            <div className="h-px w-full bg-primary-foreground/15" />

            <nav className="space-y-2">
              <Link
                href={homeHref}
                onClick={handleNavigate}
                className="block rounded-md px-2 py-2 hover:bg-primary-hover"
              >
                Home
              </Link>

              {!isSignedIn ? (
                <>
                  <Link
                    href={tutorSearchRoute}
                    onClick={handleNavigate}
                    className="block rounded-md px-2 py-2 hover:bg-primary-hover"
                  >
                    Find a Tutor
                  </Link>
                </>
              ) : null}

              {isSignedIn ? (
                <div>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left hover:bg-primary-hover"
                    aria-expanded={searchOpen}
                    onClick={() => setSearchOpen((value) => !value)}
                  >
                    <span>Search</span>
                    {searchOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  {searchOpen ? (
                    <div className="ml-3 mt-1 space-y-1 border-l border-primary-foreground/15 pl-3">
                      <Link
                        href="/search/courses"
                        onClick={handleNavigate}
                        className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                      >
                        Courses
                      </Link>
                      <Link
                        href={tutorSearchRoute}
                        onClick={handleNavigate}
                        className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                      >
                        Tutor Search
                      </Link>
                      <Link
                        href={buildTutorSubjectRoute("maths")}
                        onClick={handleNavigate}
                        className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                      >
                        Maths Tutors
                      </Link>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left hover:bg-primary-hover"
                  aria-expanded={resourcesOpen}
                  onClick={() => setResourcesOpen((value) => !value)}
                >
                  <span>{isSignedIn ? "Services" : "Resources"}</span>
                  {resourcesOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
                {resourcesOpen ? (
                  <div className="ml-3 mt-1 space-y-1 border-l border-primary-foreground/15 pl-3">
                    {servicesMenuLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={handleNavigate}
                        className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            </nav>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
