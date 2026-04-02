import Image from "next/image";
import Link from "next/link";

import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { buildTutorSubjectRoute } from "@/lib/search/tutor-search-shared";
import {
  serviceCoursesRoute,
  serviceQuestionsRoute,
  studentAdsRoute,
  studyBuddiesRoute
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
    title: "Services",
    links: [
      { label: "Tutor Search", href: "/tutor-search" },
      { label: "Search Student Ads", href: studentAdsRoute },
      { label: "Question & Answers", href: serviceQuestionsRoute },
      { label: "Knowledge Centre", href: "/knowledge-centre" },
      { label: "Courses", href: serviceCoursesRoute },
      { label: "Study Buddies", href: studyBuddiesRoute }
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

export async function Footer() {
  let logoHref = "/";
  try {
    const sessionMember = await getSessionMemberContext();
    if (sessionMember?.userId) {
      logoHref = memberActivityCenterRoute(sessionMember.userId);
    }
  } catch {
    logoHref = "/";
  }

  return (
    <footer className="w-full bg-[#1c4966] text-[#e7e9ec]">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6">
        <div className="grid gap-8 py-12 md:grid-cols-2 lg:grid-cols-[minmax(0,2.0fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-6">
          <div className="min-w-0">
            <Link href={logoHref} className="inline-block max-w-full">
              <Image
                src="/logo.png"
                alt="TutorSeekers"
                width={440}
                height={120}
                className="h-auto w-full max-w-[280px] sm:max-w-[340px]"
                priority={false}
              />
            </Link>
            <p className="mt-4 max-w-sm text-sm text-[#e7e9ec]/85 sm:text-base">
              Empowering students to achieve more
            </p>
          </div>

          {footerLinkGroups.map((group) => (
            <section key={group.title} className="min-w-0">
              <h3 className="text-base font-semibold text-[#e7e9ec]">{group.title}</h3>
              <ul className="mt-4">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-[#e7e9ec]/80 transition-colors hover:text-[#e7e9ec] hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="border-t border-[#e7e9ec]" />

        <div className="py-5 text-center">
          <p className="text-sm text-[#e7e9ec]/85">
            Copyright &copy; 2015 - 2026 Cameron and Guy Limited
          </p>
        </div>
      </div>
    </footer>
  );
}
