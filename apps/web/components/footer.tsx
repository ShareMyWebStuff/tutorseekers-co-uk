"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { buildTutorSubjectRoute } from "@/lib/search/tutor-search-shared";
import {
  blogsRoute,
  becomeTutorRoute,
  knowledgeCentreRoute,
  serviceQuestionsRoute,
  tutorCoursesRoute,
  tutorSearchRoute,
  videoCoursesRoute
} from "@/lib/service-routes";

type FooterLinkGroup = {
  title: string;
  links: Array<{ label: string; href: string }>;
};

const footerLinkGroups: FooterLinkGroup[] = [
  {
    title: "Company",
    links: [
      { label: "Terms", href: "/company/legal/terms" },
      { label: "Privacy", href: "/company/legal/privacy" },
      { label: "Cookie", href: "/company/legal/cookie" },
      { label: "Safeguarding", href: "/company/legal/safeguarding" },
      { label: "FAQs", href: "/company/faq" },
      { label: "Contact Us", href: "/company/contact-us" }
    ]
  },
  {
    title: "For Families",
    links: [
      { label: "Find a Tutor", href: tutorSearchRoute },
      { label: "Knowledge Centre", href: knowledgeCentreRoute },
      { label: "Blogs", href: blogsRoute },
      { label: "Questions & Answers", href: serviceQuestionsRoute }
    ]
  },
  {
    title: "For Tutors",
    links: [
      { label: "Become a Tutor", href: becomeTutorRoute },
      { label: "Tutor Courses", href: tutorCoursesRoute },
      { label: "Video Courses", href: videoCoursesRoute },
      { label: "Knowledge Centre", href: knowledgeCentreRoute }
    ]
  },
  {
    title: "Popular Subjects",
    links: [
      { label: "Maths", href: buildTutorSubjectRoute("maths") },
      { label: "English", href: buildTutorSubjectRoute("english") },
      { label: "Biology", href: buildTutorSubjectRoute("biology") },
      { label: "Chemistry", href: buildTutorSubjectRoute("chemistry") },
      { label: "Physics", href: buildTutorSubjectRoute("physics") },
      { label: "French", href: buildTutorSubjectRoute("french") }
    ]
  }
];

async function loadSignedInUserId(signal: AbortSignal): Promise<number | null> {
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

    const payload = (await response.json()) as { isSignedIn?: boolean; userId?: number | null };
    return payload.isSignedIn && typeof payload.userId === "number" ? payload.userId : null;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }

    return null;
  }
}

export function Footer() {
  const pathname = usePathname();
  const [signedInUserId, setSignedInUserId] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void (async () => {
      setSignedInUserId(await loadSignedInUserId(controller.signal));
    })();

    return () => controller.abort();
  }, [pathname]);

  const logoHref = signedInUserId ? memberActivityCenterRoute(signedInUserId) : "/";

  return (
    <footer className="w-full bg-primary text-primary-foreground">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        <div className="grid gap-8 py-12 md:grid-cols-2 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-6">
          <div className="min-w-0">
            <Link href={logoHref} className="inline-block max-w-full">
              <Image
                src="/logo.png"
                alt="TutorSeekers"
                width={1162}
                height={215}
                className="h-12 w-auto max-w-full sm:h-14"
                priority={false}
              />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-7 text-primary-foreground/80 sm:text-base">
              Search by real availability, keep tutoring organised from any device, and give
              parents and students clearer visibility between lessons.
            </p>
          </div>

          {footerLinkGroups.map((group) => (
            <section key={group.title} className="min-w-0">
              <h3 className="text-base font-semibold text-primary-foreground">{group.title}</h3>
              <ul className="mt-4 space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-primary-foreground/80 transition-colors hover:text-[#1FA7A0] hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <div className="w-full border-t border-primary-foreground/15" />

      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        <div className="py-5 text-center">
          <p className="text-sm text-primary-foreground/85">
            Copyright &copy; 2015 - 2026 Cameron and Guy Limited
          </p>
        </div>
      </div>
    </footer>
  );
}
