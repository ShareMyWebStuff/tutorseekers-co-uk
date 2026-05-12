import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  GraduationCap,
  Laptop,
  MessageCircle,
  NotebookText,
  PartyPopper,
  PoundSterling,
  Star,
  Target,
  TrendingUp,
  UserRound
} from "lucide-react";

import { Button } from "@/components/ui/button";

const tips = [
  {
    title: "Be clear about your goals",
    text: "Think about what you want to achieve and what support you need. Clear goals help you find a tutor with the right expertise.",
    icon: Target,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-[#0F9F8F]"
  },
  {
    title: "Check their subject specialism",
    text: "Make sure the tutor specialises in the subject or topic you need help with.",
    icon: BookOpen,
    tint: "bg-[#ECE6FF]",
    iconColor: "text-[#6D5AE6]"
  },
  {
    title: "Look at reviews and ratings",
    text: "Read reviews from other students and parents to get a sense of the tutor's teaching style and reliability.",
    icon: Star,
    tint: "bg-[#FFF2CF]",
    iconColor: "text-[#F5B942]"
  },
  {
    title: "Check qualifications and experience",
    text: "Review their qualifications, teaching experience and background to ensure they're a good fit.",
    icon: GraduationCap,
    tint: "bg-[#DCEEFF]",
    iconColor: "text-[#2E8AD1]"
  },
  {
    title: "Message before you book",
    text: "Send a message to ask questions and make sure they understand your needs.",
    icon: MessageCircle,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-[#0F9F8F]"
  },
  {
    title: "Check availability",
    text: "Find a tutor whose availability matches your schedule and preferred lesson times.",
    icon: CalendarDays,
    tint: "bg-[#FFE4EF]",
    iconColor: "text-[#DF5D93]"
  },
  {
    title: "Consider the cost",
    text: "Compare lesson rates and packages to find an option that fits your budget.",
    icon: PoundSterling,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-[#0F9F8F]"
  },
  {
    title: "Think about lesson format",
    text: "Decide whether you prefer online, in-person or a mix of both.",
    icon: Laptop,
    tint: "bg-[#E7E8FF]",
    iconColor: "text-[#5767DA]"
  },
  {
    title: "Look for a good personal fit",
    text: "A tutor who is patient, encouraging and easy to communicate with can boost confidence and progress.",
    icon: UserRound,
    tint: "bg-[#FFE8B8]",
    iconColor: "text-[#E5A126]"
  },
  {
    title: "Start and review progress",
    text: "After a few lessons, review progress together and adjust your plan if needed.",
    icon: TrendingUp,
    tint: "bg-[#DFF7EF]",
    iconColor: "text-[#0F9F8F]"
  }
];

const successTips = [
  {
    title: "Be prepared",
    text: "Share what you want to achieve and come ready to your lessons.",
    icon: NotebookText
  },
  {
    title: "Communicate openly",
    text: "Give feedback and ask questions so your tutor can support you better.",
    icon: MessageCircle
  },
  {
    title: "Be consistent",
    text: "Regular lessons and practice between sessions lead to better results.",
    icon: Clock3
  },
  {
    title: "Celebrate progress",
    text: "Recognise small wins and stay motivated on your learning journey.",
    icon: PartyPopper
  }
];

const faqs = [
  {
    question: "How do I know if a tutor is right for me?",
    answer:
      "Look for a tutor who has experience in the subject you need help with and whose teaching style matches your learning preferences. We recommend messaging a few tutors to discuss your goals and see who you feel most comfortable with before booking a lesson."
  },
  {
    question: "Can I change tutors if it's not working out?",
    answer:
      "Yes. Learning is personal, and sometimes it takes a try or two to find the perfect match. You can stop lessons at any time and search for a new tutor who better suits your needs."
  },
  {
    question: "How do online lessons work?",
    answer:
      "Online lessons take place using our secure video platform or a tool agreed with your tutor, such as Zoom. You can share documents, use a whiteboard and chat during lessons, just like in person."
  },
  {
    question: "What age groups do tutors support?",
    answer:
      "Tutors on TutorSeekers support a wide range of learners, from primary school students to GCSE, A-level, university and adult learners. Use our filters to find tutors who specialise in your age group and level."
  },
  {
    question: "How do I book a lesson?",
    answer:
      "Once you've found a tutor you'd like to work with, send them a message to discuss availability and your needs. If you're both happy to proceed, you can book the lesson directly with them."
  }
];

type ProfileVisitsGuidancePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParamValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value.find((item) => typeof item === "string" && item.trim().length > 0)?.trim();
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  return undefined;
}

export default async function ProfileVisitsGuidancePage({
  searchParams
}: ProfileVisitsGuidancePageProps) {
  const resolvedSearchParams = await searchParams;
  const returnTo = readSearchParamValue(resolvedSearchParams.returnTo);
  const backHref = returnTo && /^\/member\/\d+\/profile(?:\?.*)?$/.test(returnTo)
    ? returnTo
    : "/member/profile-visits";
  const backLabel = backHref === "/member/profile-visits" ? "Back to My Tutors" : "Back to My Profile";

  return (
    <main className="flex-1 bg-[#F7FAFC] py-6 md:py-8">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#C8D6E2] bg-white text-[#1c4966]">
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </Link>
        </Button>

        <header className="grid gap-6 md:grid-cols-[1fr_380px] md:items-center">
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">
              Guide: How to find the right tutor
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-[#52677A]">
              Finding the right tutor can make all the difference. Follow these tips to help
              you choose the best match for your goals.
            </p>
          </div>

          <div className="hidden rounded-2xl bg-[#E6F4F1] p-6 md:block">
            <div className="relative mx-auto flex h-44 max-w-sm items-end justify-center">
              <div className="absolute left-5 bottom-3 h-6 w-24 rounded-md bg-[#EC6B43]" />
              <div className="absolute left-8 bottom-9 h-6 w-28 rounded-md bg-[#2E8AD1]" />
              <div className="absolute bottom-[60px] left-14 h-6 w-24 rounded-md bg-[#F5B942]" />
              <div className="relative h-32 w-52 rounded-xl border-4 border-[#102F45] bg-white p-4 shadow-lg">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
                    <UserRound className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div className="space-y-2">
                    <div className="h-2 w-20 rounded-full bg-[#B7C7D6]" />
                    <div className="h-2 w-28 rounded-full bg-[#E2E8F0]" />
                    <div className="flex gap-1 text-[#F5B942]">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star key={index} className="h-4 w-4 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="rounded-xl border border-[#D9E2EC] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-[#102F45]">10 tips for finding the right tutor</h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {tips.map((tip, index) => {
              const Icon = tip.icon;
              return (
                <article
                  key={tip.title}
                  className="relative rounded-xl border border-[#D9E2EC] bg-white p-5 shadow-sm"
                >
                  <span className="absolute left-4 top-4 flex h-6 w-6 items-center justify-center rounded-full bg-[#0F9F8F] text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <span
                    className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full ${tip.tint} ${tip.iconColor}`}
                  >
                    <Icon className="h-10 w-10" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-sm font-semibold text-[#102F45]">{tip.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#52677A]">{tip.text}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-[#B7E3DC] bg-[#F1FAF8] p-5">
          <h2 className="text-lg font-semibold text-[#102F45]">More ways to succeed</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-4">
            {successTips.map((tip) => {
              const Icon = tip.icon;
              return (
                <article key={tip.title} className="flex gap-4 md:border-r md:border-[#CFE4E0] md:pr-4 last:border-r-0">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#0F9F8F]">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#102F45]">{tip.title}</h3>
                    <p className="mt-1 text-sm leading-5 text-[#52677A]">{tip.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102F45]">Frequently asked questions</h2>
          <div className="overflow-hidden rounded-xl border border-[#D9E2EC] bg-white shadow-sm">
            {faqs.map((faq, index) => (
              <details
                key={faq.question}
                open={index === 0}
                className="group border-b border-[#E6EDF4] last:border-b-0"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-sm font-semibold text-[#102F45]">
                  {faq.question}
                  <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="px-5 pb-4 text-sm leading-6 text-[#52677A]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-xl border border-[#F3D58A] bg-[#FFF8E6] p-5 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF1C7] text-[#F5B942]">
              <Star className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#102F45]">Still need help?</h2>
              <p className="mt-1 text-sm text-[#52677A]">
                Our support team is here to help you find the perfect tutor.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" className="border-[#F5B942] bg-white text-[#B46B00]">
            <Link href="/contact-us">
              Contact support
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </section>
    </main>
  );
}
