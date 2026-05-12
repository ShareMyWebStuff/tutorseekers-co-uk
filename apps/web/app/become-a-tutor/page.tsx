import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Landmark,
  MessageSquareMore,
  PenTool,
  PoundSterling,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  Video,
  type LucideIcon
} from "lucide-react";

import { MarketingCtaBand } from "@/components/landing/marketing-cta-band";
import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { TutorAdminFeaturesSection } from "@/components/landing/tutor-admin-features";
import { TutorFaqSection } from "@/components/landing/tutor-faq";
import { TutorMonetisationSection } from "@/components/landing/tutor-monetisation";
import { TutorOnlineFeaturesSection } from "@/components/landing/tutor-online-features";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { marketingCompactPrimaryCtaClass } from "@/lib/marketing/cta-styles";
import {
  tutorCtaBands,
  tutorHeroCopy
} from "@/lib/marketing/landing-copy";
import { buildSignUpRoute } from "@/lib/auth-routes";

export const metadata: Metadata = {
  title: "Become a Tutor",
  description:
    "Grow your tutoring business and manage it in one place. Share real availability, manage lessons and homework, choose Stripe Connect or private payments, and grow income with courses, video and resources."
};

const stripeTrustItems = [
  {
    icon: CreditCard,
    title: "Powered by Stripe",
    description: "Secure, trusted payments"
  },
  {
    icon: ShieldCheck,
    title: "Your students pay",
    description: "securely online"
  },
  {
    icon: Landmark,
    title: "You get paid directly",
    description: "to your bank"
  }
] as const;

const freeStudentBenefits = [
  "Keep 100% of your lesson fees",
  "No platform fees or monthly charges",
  "Only standard Stripe fees when you receive payments",
  "The same great tools to run your business"
] as const;

const tutorBusinessBenefits = [
  {
    icon: PoundSterling,
    title: "More income",
    description: "Keep 100% of your live lesson fees. No commission, no subscription.",
    className: "bg-[#1FA7A0]/10 text-[#1FA7A0]"
  },
  {
    icon: ShieldCheck,
    title: "More freedom",
    description: "Use TutorSeekers for free with your own students. No lock-in, no hassle.",
    className: "bg-primary/10 text-primary"
  },
  {
    icon: Users,
    title: "More students",
    description: "Get discovered by students actively looking for a tutor like you.",
    className: "bg-[#F05A28]/10 text-[#F05A28]"
  },
  {
    icon: BookOpenText,
    title: "Less admin",
    description: "Everything you need to run your tutoring business in one place.",
    className: "bg-primary/10 text-primary"
  }
] as const;

const tutorBusinessSteps = [
  {
    icon: UserRound,
    title: "Create your profile",
    description: "Add your subjects, experience, qualifications and availability."
  },
  {
    icon: Search,
    title: "Get discovered",
    description: "Students find you through search and send enquiries."
  },
  {
    icon: CalendarDays,
    title: "Teach and manage",
    description: "Book lessons, share resources and communicate securely."
  },
  {
    icon: PoundSterling,
    title: "Get paid",
    description: "Receive secure payments via Stripe. You keep your live lesson earnings."
  }
] as const;

const tutorBusinessTools = [
  {
    icon: Video,
    title: "Video lessons",
    description: "Teach live online with HD video, screen sharing and recording."
  },
  {
    icon: PenTool,
    title: "Interactive whiteboard",
    description: "Use a built-in whiteboard for explanations and collaboration."
  },
  {
    icon: BookOpenText,
    title: "Lesson notes",
    description: "Keep lesson notes organised and easy to find."
  },
  {
    icon: CreditCard,
    title: "Secure payments",
    description: "Get paid securely via Stripe. Students pay directly to you."
  },
  {
    icon: PoundSterling,
    title: "Track your earnings",
    description: "See your income, lesson history and performance at a glance."
  },
  {
    icon: CalendarDays,
    title: "Lesson recordings",
    description: "Record and share lessons with students for revision anytime."
  }
] as const;

function TutorNoCommissionSection() {
  return (
    <section className="border-b border-[#D9E2EC] bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow="You keep what you earn"
          title={
            <>
              <span className="text-[#1FA7A0]">No commission.</span> More money in your pocket.
            </>
          }
          description="Most tutoring platforms take a cut. We don’t."
        />

        <div className="mx-auto mt-10 grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_260px] lg:items-center">
          <Card className="relative h-full border-[#D9E2EC] bg-white shadow-[0_16px_40px_rgba(11,42,58,0.08)]">
            <CardContent className="p-6">
              <p className="text-sm font-semibold text-foreground">Other platforms</p>
              <p className="mt-1 text-xs font-medium text-[#F05A28]">Typical 20-40% commission</p>

              <div className="mt-7 space-y-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Lesson fee</span>
                  <span className="font-semibold text-foreground">£50.00</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Platform commission (30%)</span>
                  <span className="font-semibold text-[#F05A28]">- £15.00</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Stripe fees</span>
                  <span className="font-semibold text-foreground">£0.00</span>
                </div>
                <div className="rounded-xl bg-[#FFF0E8] px-4 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-semibold text-[#F05A28]">You receive</span>
                    <span className="text-xl font-semibold text-[#F05A28]">£35.00</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="relative">
            <span className="absolute -left-9 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-xs font-semibold uppercase text-primary-foreground shadow-sm lg:flex">
              vs
            </span>
            <Card className="h-full border-[#D9E2EC] bg-white shadow-[0_16px_40px_rgba(11,42,58,0.08)]">
              <CardContent className="p-6">
                <p className="text-sm font-semibold text-foreground">With TutorSeekers</p>
                <p className="mt-1 text-xs font-medium text-[#1FA7A0]">0% commission</p>

                <div className="mt-7 space-y-5 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Lesson fee</span>
                    <span className="font-semibold text-foreground">£50.00</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Platform fee</span>
                    <span className="font-semibold text-foreground">£0.00</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Stripe fees (approx. 1.5-3%)</span>
                    <span className="font-semibold text-[#1FA7A0]">- £0.90</span>
                  </div>
                  <div className="rounded-xl bg-[#E6F6F5] px-4 py-4">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-semibold text-[#1FA7A0]">You receive</span>
                      <span className="text-xl font-semibold text-[#1FA7A0]">£49.10+</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-5 lg:border-l lg:border-[#D9E2EC] lg:pl-8">
            <div className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-[0_10px_30px_rgba(11,42,58,0.06)]">
              <span className="text-lg font-bold text-[#635BFF]">stripe</span>
              <div>
                <p className="text-sm font-semibold text-foreground">Powered by Stripe</p>
                <p className="text-xs text-muted-foreground">Secure, trusted payments</p>
              </div>
            </div>

            {stripeTrustItems.slice(1).map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="flex items-center gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-8 text-center text-xs leading-6 text-muted-foreground">
          Only standard Stripe processing fees apply, typically around 1.5-3%. That’s it.
        </p>
      </div>
    </section>
  );
}

function TutorFreePlatformSections() {
  return (
    <section className="border-b border-[#D9E2EC] bg-white">
      <div className="bg-background py-16 sm:py-20">
        <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.95fr)] lg:items-center lg:px-8">
          <div className="relative min-h-[280px]">
            <div className="absolute left-0 top-6 hidden h-32 w-20 rounded-full bg-[#7CB342]/15 blur-2xl sm:block" />
            <div className="relative mx-auto max-w-xl">
              <div className="rounded-2xl border-4 border-[#102A43] bg-white p-4 shadow-[0_24px_70px_rgba(11,42,58,0.18)]">
                <div className="grid grid-cols-[130px_1fr] gap-4">
                  <div className="rounded-xl bg-[#F5F7FA] p-3">
                    {["Overview", "Lessons", "Students", "Messages", "Resources", "Earnings"].map((item) => (
                      <div key={item} className="mb-3 h-3 rounded-full bg-[#D9E2EC]" aria-label={item} />
                    ))}
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="h-3 w-32 rounded-full bg-[#D9E2EC]" />
                      <span className="h-7 w-14 rounded-lg bg-[#1FA7A0]" />
                    </div>
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="flex items-center gap-3 rounded-xl border border-[#D9E2EC] p-3">
                        <span className="h-9 w-9 rounded-full bg-[#F2C94C]/30" />
                        <div className="flex-1 space-y-2">
                          <span className="block h-3 w-28 rounded-full bg-[#C8D6E2]" />
                          <span className="block h-2 w-44 rounded-full bg-[#E4EAF0]" />
                        </div>
                        <span className="h-7 w-12 rounded-lg bg-[#1FA7A0]" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-8 right-6 w-32 rounded-[1.6rem] border-4 border-[#102A43] bg-white p-3 shadow-[0_20px_50px_rgba(11,42,58,0.22)]">
                <div className="space-y-4">
                  {["Earnings", "Payout", "Fees"].map((label, index) => (
                    <div key={label} className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>{label}</span>
                      <span className={index === 2 ? "font-semibold text-[#1FA7A0]" : "text-foreground"}>
                        {index === 0 ? "£1,240.00" : index === 1 ? "£1,240.00" : "£0.00"}
                      </span>
                    </div>
                  ))}
                  <div className="h-1.5 rounded-full bg-[#1FA7A0]" />
                </div>
              </div>
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#1FA7A0]">
              Use for free with your own students
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold text-foreground sm:text-4xl">
              Already have students? Use <span className="text-[#1FA7A0]">TutorSeekers completely free.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Manage your lessons, notes, resources and payments all in one place. No subscription, no hidden fees.
            </p>

            <ul className="mt-6 space-y-3">
              {freeStudentBenefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm leading-6 text-foreground">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1FA7A0]" aria-hidden="true" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center">
              <Button asChild className={marketingCompactPrimaryCtaClass}>
                <Link href={buildSignUpRoute({ accountType: "T" })}>
                  Get started for free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#1FA7A0] text-center text-white shadow-[0_18px_42px_rgba(31,167,160,0.32)]">
                <div>
                  <p className="text-3xl font-semibold leading-none">£0</p>
                  <p className="mt-1 text-[11px] font-semibold leading-4">Platform fees always</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden bg-primary py-16 sm:py-20">
        <div className="relative mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.78fr)] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#1FA7A0]">
                Earn beyond live lessons
              </p>
              <h2 className="mt-5 max-w-3xl text-balance text-4xl font-semibold leading-tight text-primary-foreground sm:text-5xl">
                Create courses and video lessons. <span className="text-[#1FA7A0]">Earn</span> beyond your hourly rate.
              </h2>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-primary-foreground/85">
                Turn your expertise into scalable income. Create once, and earn as students learn.
              </p>

              <ul className="mt-8 space-y-5">
                {[
                  {
                    title: "Record and upload structured courses or video lessons",
                    description: "Share your knowledge in a format that works for you."
                  },
                  {
                    title: "Sell to your students or a wider audience",
                    description: "Choose to keep your content private or publish to reach more learners."
                  },
                  {
                    title: "Build income that continues even when you're not teaching",
                    description: "Create once and earn repeatedly, on your own terms."
                  }
                ].map((item) => (
                  <li key={item.title} className="flex gap-4">
                    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#1FA7A0] text-[#1FA7A0]">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-base font-semibold text-primary-foreground">{item.title}</span>
                      <span className="mt-1 block text-sm leading-6 text-primary-foreground/75">{item.description}</span>
                    </span>
                  </li>
                ))}
              </ul>

            </div>

            <Card className="border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
              <CardContent className="p-8">
                <div className="flex items-start gap-5">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1FA7A0]/10 text-[#1FA7A0]">
                    <PoundSterling className="h-9 w-9" aria-hidden="true" />
                  </span>
                  <h3 className="text-2xl font-semibold leading-8 text-foreground">
                    A new way to earn with your expertise
                  </h3>
                </div>
                <div className="my-7 h-px bg-[#D9E2EC]" />
                <p className="text-base leading-7 text-muted-foreground">
                  TutorSeekers takes a small commission on course and video sales.
                </p>
                <p className="mt-4 text-base font-semibold leading-7 text-[#1FA7A0]">
                  No commission is taken on your live lessons.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-12 border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
            <CardContent className="grid gap-6 p-6 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Video,
                  title: "Flexible formats",
                  description: "Create structured courses or standalone videos."
                },
                {
                  icon: Users,
                  title: "Private or public",
                  description: "Sell to your students or a global audience."
                },
                {
                  icon: PoundSterling,
                  title: "Scalable income",
                  description: "Create once and earn over and over again."
                },
                {
                  icon: ShieldCheck,
                  title: "You're in control",
                  description: "Set your prices, manage access, and track sales."
                }
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div key={item.title} className="flex gap-4 lg:border-r lg:border-[#D9E2EC] lg:pr-6 last:lg:border-r-0">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1FA7A0]/10 text-[#1FA7A0]">
                      <Icon className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

    </section>
  );
}

function TutorBusinessPlatformSection() {
  return (
    <section id="tutor-features" className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow="Why tutors use TutorSeekers"
          title={
            <>
              Everything you need to <span className="text-[#1FA7A0]">run your tutoring business</span>
            </>
          }
          description="Attract more students, deliver lessons, manage your workflow, and grow your income - all with zero commission on live lessons."
        />

        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {tutorBusinessBenefits.map((item) => {
            const Icon = item.icon;

            return (
              <Card key={item.title} className="h-full border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
                <CardContent className="p-6">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.className}`}>
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{item.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_10px_30px_rgba(0,0,0,0.05)] sm:p-8">
          <h3 className="text-center text-2xl font-semibold text-foreground">How it works</h3>
          <div className="mt-8 grid gap-8 md:grid-cols-4">
            {tutorBusinessSteps.map((step, index) => {
              const Icon = step.icon;

              return (
                <div key={step.title} className="relative text-center">
                  {index < tutorBusinessSteps.length - 1 ? (
                    <div className="absolute left-1/2 top-8 hidden h-px w-full bg-[#C8D6E2] md:block" />
                  ) : null}
                  <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EEF3F8] text-primary">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span className="relative mx-auto -mt-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#1FA7A0] text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <h4 className="mt-3 text-sm font-semibold text-foreground">{step.title}</h4>
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-12">
          <h3 className="text-center text-2xl font-semibold text-foreground">Tools included</h3>
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tutorBusinessTools.map((tool) => {
              const Icon = tool.icon;

              return (
                <Card key={tool.title} className="h-full border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
                  <CardContent className="flex gap-4 p-6">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1FA7A0]/10 text-[#1FA7A0]">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="text-base font-semibold text-foreground">{tool.title}</h4>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{tool.description}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function BecomeATutorPage() {
  const tutorSignUpHref = buildSignUpRoute({ accountType: "T" });
  const tutorHeroFeatureIconMap: Record<
    (typeof tutorHeroCopy.heroFeatureRows)[number]["key"],
    LucideIcon
  > = {
    availability: Clock3,
    payments: CreditCard,
    workflow: MessageSquareMore,
    resources: BookOpenText,
    online: Video
  };

  return (
    <main className="flex-1 bg-background">
      <section className="overflow-hidden bg-primary">
        <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-10 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pb-20 lg:pt-14">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.72fr)] lg:items-center">
            <div className="max-w-3xl">
            {/* <div className="inline-flex items-center rounded-full border border-[#1FA7A0] bg-[#0B2A3A] px-4 py-2 text-sm font-medium text-[#1FA7A0]">
              {tutorHeroCopy.eyebrow}
            </div> */}

            <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight text-primary-foreground sm:text-5xl lg:text-[4.35rem] lg:leading-[1.02]">
              Keep <span className="text-[#1FA7A0]">100%</span> of your lesson fees and earn beyond the lesson.
            </h1>
              <p className="mt-6 text-lg font-semibold leading-8 text-primary-foreground">
                No commission. No subscription.
              </p>
              <p className="mt-2 max-w-2xl text-base leading-7 text-primary-foreground/85 sm:text-lg">
                Use TutorSeekers for free with your own students, or get discovered by new ones.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild className={`min-w-44 ${marketingCompactPrimaryCtaClass}`}>
                  <Link href={tutorSignUpHref}>
                    {tutorHeroCopy.primaryCta.label}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="min-w-44 !border-white/80 bg-transparent text-white hover:bg-white/10 hover:text-white"
                >
                  <Link href={tutorHeroCopy.secondaryCta.href}>{tutorHeroCopy.secondaryCta.label}</Link>
                </Button>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  { title: "No commission", description: "Keep 100% of your fees." },
                  { title: "Use for free", description: "With your own students." },
                  { title: "Only pay Stripe fees", description: "When you get paid." }
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl border border-white/75 bg-[#10394A]/85 px-4 py-3"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/6 text-[#1FA7A0]">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-5 text-primary-foreground">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-5 text-primary-foreground/72">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Card className="h-full border-white/15 bg-white/95 shadow-[0_24px_60px_-30px_rgba(8,24,35,0.55)]">
              <CardHeader className="space-y-3 pb-4">
                <CardTitle className="text-2xl leading-8 text-foreground">
                  Everything you need to run your tutoring business
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-3">
                  {tutorHeroCopy.heroFeatureRows.map((item) => {
                    const Icon = tutorHeroFeatureIconMap[item.key];

                    return (
                      <li key={item.key} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="pt-1 text-sm leading-6 text-muted-foreground">
                          {item.text}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <TutorNoCommissionSection />
      <TutorFreePlatformSections />
      <TutorBusinessPlatformSection />

      <section className="border-b border-[#D9E2EC] bg-background pb-16">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <MarketingCtaBand
            title={tutorCtaBands.mid.title}
            description={tutorCtaBands.mid.description}
            primaryCta={{ ...tutorCtaBands.mid.primaryCta, href: tutorSignUpHref }}
            secondaryCta={tutorCtaBands.mid.secondaryCta}
            tone="dark"
            ctaSize="default"
            primaryCtaClassName={marketingCompactPrimaryCtaClass}
          />
        </div>
      </section>

      <TutorMonetisationSection />
      <TutorAdminFeaturesSection />
      <TutorOnlineFeaturesSection />
      <TutorFaqSection />

      <section className="bg-white pb-16 sm:pb-20">
        <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <MarketingCtaBand
            title={tutorCtaBands.final.title}
            description={tutorCtaBands.final.description}
            primaryCta={{ ...tutorCtaBands.final.primaryCta, href: tutorSignUpHref }}
            secondaryCta={tutorCtaBands.final.secondaryCta}
            tone="dark"
            ctaSize="default"
            primaryCtaClassName={marketingCompactPrimaryCtaClass}
          />
        </div>
      </section>
    </main>
  );
}
