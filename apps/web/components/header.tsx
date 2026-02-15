"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  LogIn,
  Menu,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const outlineButtonClass =
  "border-[#e7e9ec] text-[#e7e9ec] bg-transparent hover:bg-[#e7e9ec]/10 hover:text-[#e7e9ec]";

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [studentsOpen, setStudentsOpen] = useState(false);

  return (
    <header className="w-full bg-primary text-primary-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-4">
          <Link href="/" className="min-w-0">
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
            <Button variant="outline" className={outlineButtonClass}>
              <LogIn className="mr-2 h-4 w-4" />
              Sign In
            </Button>
            <Button variant="outline" className={outlineButtonClass}>
              <UserPlus className="mr-2 h-4 w-4" />
              Register
            </Button>
          </div>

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
              <SheetContent side="right" className="w-[320px] max-w-[90vw] bg-primary text-primary-foreground">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>

                <div className="mt-6 space-y-4">
                  <div className="space-y-2">
                    <Button variant="outline" className={`w-full justify-start ${outlineButtonClass}`}>
                      <LogIn className="mr-2 h-4 w-4" />
                      Sign In
                    </Button>
                    <Button variant="outline" className={`w-full justify-start ${outlineButtonClass}`}>
                      <UserPlus className="mr-2 h-4 w-4" />
                      Register
                    </Button>
                  </div>

                  <div className="h-px w-full bg-[#e7e9ec]" />

                  <nav className="space-y-2">
                    <Link href="/" className="block rounded-md px-2 py-2 hover:bg-primary-hover">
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
                          <Link href="/search/courses" className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover">
                            Courses
                          </Link>
                          <Link href="/search/tutors" className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover">
                            Tutors
                          </Link>
                          <Link href="/search/resources" className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover">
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
                          <Link href="/students/dashboard" className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover">
                            Dashboard
                          </Link>
                          <Link href="/students/profile" className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover">
                            Profile
                          </Link>
                          <Link href="/students/settings" className="block rounded-md px-2 py-1.5 text-sm hover:bg-primary-hover">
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
        </div>
      </div>

      <div className="w-full border-t border-[#e7e9ec]" />

      <div className="mx-auto hidden w-full max-w-[1280px] px-4 sm:px-6 md:flex lg:px-8">
        <nav className="flex items-center gap-2 py-3" aria-label="Primary navigation">
          <Button asChild variant="ghost" className="justify-start px-3 text-primary-foreground hover:bg-primary-hover">
            <Link href="/">Home</Link>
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