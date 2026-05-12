export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  ClipboardList,
  Clock,
  GraduationCap,
  HelpCircle,
  MessageCircle,
  Minus,
  PencilLine,
  Star,
  UserRound,
  Video
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberProfileAvailabilityRoute,
  memberProfileRoute,
  memberProfileSectionRoute,
  membersProfileMediaProfileAddRoute,
  membersTutorProfileRoute
} from "@/lib/member/profile-routes";
import {
  getTutorProfileTipsData,
  type TutorProfileChecklistItem
} from "@/lib/member/profile-tips-service";
import { getSessionMemberContext } from "@/lib/member/session-member";

const PROFILE_TIPS_ROUTE = "/member/profile-visits/profile-tips";

const topTips = [
  {
    title: "Add a clear, friendly photo",
    text: "A professional photo helps build trust and makes you more approachable.",
    icon: Camera,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-[#0F9F8F]"
  },
  {
    title: "Write a great bio",
    text: "Tell students about your experience, teaching style and what they can expect from lessons.",
    icon: ClipboardList,
    tint: "bg-[#ECE6FF]",
    iconColor: "text-[#7C3AED]"
  },
  {
    title: "Focus your subjects",
    text: "Specialise in the subjects and levels you teach best. Quality over quantity.",
    icon: BookOpen,
    tint: "bg-[#DCEEFF]",
    iconColor: "text-[#2E8AD1]"
  },
  {
    title: "Show relevant qualifications",
    text: "Add the qualifications that are relevant to the subjects and levels you teach.",
    icon: GraduationCap,
    tint: "bg-[#FFF1C7]",
    iconColor: "text-[#E5A126]"
  },
  {
    title: "Explain your teaching approach",
    text: "Share your teaching style, lesson structure and how you help students progress.",
    icon: MessageCircle,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-[#0F9F8F]"
  },
  {
    title: "Respond quickly",
    text: "Quick replies lead to more bookings. Aim to respond within 24 hours.",
    icon: Clock,
    tint: "bg-[#FFE4EF]",
    iconColor: "text-[#DF5D93]"
  }
];

const moreTips = [
  {
    title: "Get great reviews",
    text: "Reviews build trust. Ask happy students or parents to leave a review after lessons.",
    action: "Find out how",
    icon: Star
  },
  {
    title: "Keep your availability up to date",
    text: "Up-to-date availability helps students find and book you easier.",
    action: "Manage availability",
    icon: CalendarDays
  },
  {
    title: "Add a video introduction",
    text: "A short video helps students connect with you before they message you.",
    action: "Add video",
    icon: Video
  }
];

function getChecklistHref(userId: number, item: TutorProfileChecklistItem): string {
  switch (item.key) {
    case "photo":
      return membersProfileMediaProfileAddRoute(userId, "photo");
    case "about":
    case "teaching":
      return memberProfileSectionRoute(userId, "about");
    case "subjects":
      return memberProfileSectionRoute(userId, "subjects");
    case "qualifications":
      return memberProfileSectionRoute(userId, "qualifications");
    case "availability":
      return memberProfileAvailabilityRoute(userId);
    case "video":
      return membersProfileMediaProfileAddRoute(userId, "video");
  }
}

function withProfileTipsReturnTo(href: string): string {
  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}returnTo=${encodeURIComponent(PROFILE_TIPS_ROUTE)}`;
}

function ChecklistStatus({ item }: { item: TutorProfileChecklistItem }) {
  if (item.complete) {
    return (
      <>
        <span className="text-[#0F9F8F]">Complete</span>
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F9F8F] text-white">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </>
    );
  }

  if (item.optional) {
    return (
      <>
        <span className="text-[#71869A]">Optional</span>
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#D8E4EF] text-[#71869A]">
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </>
    );
  }

  return (
    <>
      <span className="text-[#0F9F8F]">{item.actionLabel}</span>
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F5B942] text-white">
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </>
  );
}

export default async function TutorProfileTipsPage() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect("/member/profile-visits");
  }

  const data = await getTutorProfileTipsData(sessionMember.userId);

  return (
    <main className="flex-1 bg-[#F7FAFC] py-6 md:py-8">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#C8D6E2] bg-white text-[#1c4966]">
          <Link href="/member/profile-visits">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Profile Visits
          </Link>
        </Button>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <header className="space-y-2">
              <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">Profile Tips</h1>
              <p className="text-sm text-[#52677A]">
                Improve your profile to get more views, enquiries and bookings.
              </p>
            </header>

            <section className="grid gap-6 rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm md:grid-cols-[180px_1fr] md:items-center">
              <div className="relative h-32 w-40">
                <div className="absolute inset-0 rounded-lg border-2 border-[#879CB0] bg-white p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
                    <UserRound className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div className="mt-3 flex gap-1 text-[#F5B942]">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <div className="mt-4 h-2 w-24 rounded-full bg-[#D8E4EF]" />
                  <div className="mt-2 h-2 w-16 rounded-full bg-[#E6EDF4]" />
                </div>
                <ArrowRight className="absolute bottom-7 right-1 h-8 w-8 text-[#0F9F8F]" aria-hidden="true" />
                <div className="absolute bottom-0 right-0 flex items-end gap-1 text-[#56C2A9]">
                  <span className="h-5 w-3 bg-current" />
                  <span className="h-9 w-3 bg-current" />
                  <span className="h-14 w-3 bg-current" />
                </div>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-[#102F45]">A great profile gets you noticed</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#52677A]">
                  Students and parents use your profile to decide if you're the right tutor for them.
                  Follow these tips to stand out and get more enquiries.
                </p>
                <Button asChild className="mt-5 bg-[#0F9F8F] text-white hover:bg-[#0D8277]">
                  <Link href={withProfileTipsReturnTo(memberProfileRoute(sessionMember.userId))}>
                    Edit my profile
                  </Link>
                </Button>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-[#102F45]">Top tips to improve your profile</h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {topTips.map((tip, index) => {
                  const Icon = tip.icon;
                  return (
                    <article
                      key={tip.title}
                      className="relative rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm"
                    >
                      <span className="absolute left-5 top-5 flex h-7 w-7 items-center justify-center rounded-full bg-[#0F9F8F] text-sm font-semibold text-white">
                        {index + 1}
                      </span>
                      <span
                        className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${tip.tint} ${tip.iconColor}`}
                      >
                        <Icon className="h-10 w-10" aria-hidden="true" />
                      </span>
                      <h3 className="mt-6 text-base font-semibold text-[#102F45]">{tip.title}</h3>
                      <p className="mt-3 text-sm leading-6 text-[#52677A]">{tip.text}</p>
                      <Link
                        href={withProfileTipsReturnTo(memberProfileRoute(sessionMember.userId))}
                        className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0F9F8F]"
                      >
                        Learn more
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 shadow-sm">
              <div className="flex items-center gap-4">
                <div
                  className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(#0F9F8F ${data.profileStrengthPercent * 3.6}deg, #D6E7E4 0deg)`
                  }}
                >
                  <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E6F4F1] text-xl font-semibold text-[#102F45]">
                    {data.profileStrengthPercent}%
                  </div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#31536A]">Profile strength</p>
                  <h2 className="mt-1 text-lg font-semibold text-[#102F45]">
                    {data.profileStrengthPercent >= 70 ? "Good start!" : "Keep going"}
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-[#52677A]">
                    Complete the remaining tips to increase your chances of getting more enquiries.
                  </p>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-[#D9E2EC] bg-white shadow-sm">
              <div className="border-b border-[#E6EDF4] p-5">
                <h2 className="text-base font-semibold text-[#102F45]">Profile checklist</h2>
              </div>

              <div>
                {data.checklist.map((item) => (
                  <Link
                    key={item.key}
                    href={withProfileTipsReturnTo(getChecklistHref(sessionMember.userId, item))}
                    className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-[#E6EDF4] px-5 py-4 text-sm last:border-b-0 hover:bg-[#F7FAFC]"
                  >
                    <span className="font-semibold text-[#102F45]">{item.label}</span>
                    <span className="flex items-center gap-2 text-xs font-semibold">
                      <ChecklistStatus item={item} />
                    </span>
                  </Link>
                ))}
              </div>

              <div className="border-t border-[#E6EDF4] p-5 text-center">
                <Link
                  href={withProfileTipsReturnTo(membersTutorProfileRoute(sessionMember.userId))}
                  className="text-sm font-semibold text-[#0F9F8F] hover:text-[#0D8277]"
                >
                  View my profile
                </Link>
              </div>
            </section>
          </aside>
        </div>

        <section className="rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-5">
          <h2 className="text-lg font-semibold text-[#102F45]">More ways to get noticed</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {moreTips.map((tip, index) => {
              const Icon = tip.icon;
              const href =
                index === 1
                  ? memberProfileAvailabilityRoute(sessionMember.userId)
                  : index === 2
                    ? membersProfileMediaProfileAddRoute(sessionMember.userId, "video")
                    : memberProfileRoute(sessionMember.userId);

              return (
                <article key={tip.title} className="flex gap-4 md:border-r md:border-[#CFE4E0] md:pr-6 last:border-r-0">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-[#0F9F8F]">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#102F45]">{tip.title}</h3>
                    <p className="mt-1 text-sm leading-5 text-[#52677A]">{tip.text}</p>
                    <Link href={withProfileTipsReturnTo(href)} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#0F9F8F]">
                      {tip.action}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-xl border border-[#F3D58A] bg-[#FFF8E6] p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF1C7] text-[#F5B942]">
              <Star className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#102F45]">Need more help?</h2>
              <p className="mt-1 text-sm text-[#52677A]">
                Our tutor support team is here to help you build the best profile possible.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" className="border-[#F5B942] bg-white text-[#B46B00]">
            <Link href="/company/contact-us">
              Contact support
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </section>
    </main>
  );
}
