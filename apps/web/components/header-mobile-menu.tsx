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
  const [searchOpen, setSearchOpen] = useState(false);
  const [studentsOpen, setStudentsOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Sheet>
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
                    <Link href="/auth/sign-in">
                      <LogIn className="mr-2 h-4 w-4" />
                      Sign In
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className={`w-full justify-start ${outlineButtonClass}`}
                  >
                    <Link href="/auth/sign-up">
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
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Courses
                    </Link>
                    <Link
                      href="/search/tutors"
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Tutors
                    </Link>
                    <Link
                      href="/search/resources"
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Resources
                    </Link>
                  </div>
                ) : null}
              </div>

              <div>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left hover:bg-primary-hover"
                  aria-expanded={studentsOpen}
                  onClick={() => setStudentsOpen((v) => !v)}
                >
                  <span>Students</span>
                  {studentsOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                {studentsOpen ? (
                  <div className="ml-3 mt-1 space-y-1 border-l border-[#e7e9ec] pl-3">
                    <Link
                      href="/students/dashboard"
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Dashboard
                    </Link>
                    <Link
                      href="/students/profile"
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Profile
                    </Link>
                    <Link
                      href="/students/settings"
                      className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover"
                    >
                      Settings
                    </Link>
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
