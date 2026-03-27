"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  LogIn,
  Menu,
  UserPlus,
} from "lucide-react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { servicesMenuLinks } from "@/lib/service-routes";

type HeaderMobileMenuProps = {
  isSignedIn: boolean;
  outlineButtonClass: string;
  homeHref: string;
};

export function HeaderMobileMenu({
  isSignedIn,
  outlineButtonClass,
  homeHref,
}: HeaderMobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  function handleOpenChange(nextOpen: boolean): void {
    setIsOpen(nextOpen);
    if (!nextOpen) {
      setSearchOpen(false);
      setServicesOpen(false);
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
            className="border-[#e7e9ec] text-[#e7e9ec] bg-transparent hover:bg-[#e7e9ec]/10"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="right"
          className="w-[320px] max-w-[90vw] bg-primary text-primary-foreground"
        >
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            <div className="space-y-2">
              {isSignedIn ? (
                <SignOutButton
                  className={`w-full justify-start ${outlineButtonClass}`}
                />
              ) : (
                <>
                  <Button
                    asChild
                    variant="outline"
                    className={`w-full justify-start ${outlineButtonClass}`}
                  >
                    <Link href="/auth/sign-in" onClick={handleNavigate}>
                      <LogIn className="mr-2 h-4 w-4" />
                      Sign In
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className={`w-full justify-start ${outlineButtonClass}`}
                  >
                    <Link href="/auth/sign-up" onClick={handleNavigate}>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Register
                    </Link>
                  </Button>
                </>
              )}
            </div>

            <div className="h-px w-full bg-[#e7e9ec]" />

            <nav className="space-y-2">
              <Link
                href={homeHref}
                onClick={handleNavigate}
                className="block rounded-md px-2 py-2 hover:bg-primary-hover"
              >
                Home
              </Link>

              <div>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left hover:bg-primary-hover"
                  aria-expanded={searchOpen}
                  onClick={() => setSearchOpen((v) => !v)}
                >
                  <span>Search</span>
                  {searchOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                {searchOpen ? (
                  <div className="ml-3 mt-1 space-y-1 border-l border-[#e7e9ec] pl-3">
                    <Link
                      href="/search/courses"
                      onClick={handleNavigate}
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Courses
                    </Link>
                    <Link
                      href="/tutor-search"
                      onClick={handleNavigate}
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Tutor Search
                    </Link>
                    <Link
                      href="/subjects/maths"
                      onClick={handleNavigate}
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Maths Tutors
                    </Link>
                  </div>
                ) : null}
              </div>

              <div>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left hover:bg-primary-hover"
                  aria-expanded={servicesOpen}
                  onClick={() => setServicesOpen((v) => !v)}
                >
                  <span>Services</span>
                  {servicesOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                {servicesOpen ? (
                  <div className="ml-3 mt-1 space-y-1 border-l border-[#e7e9ec] pl-3">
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
