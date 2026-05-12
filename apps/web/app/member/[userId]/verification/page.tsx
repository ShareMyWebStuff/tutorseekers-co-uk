export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  BadgeCheck,
  CalendarCheck,
  Circle,
  HelpCircle,
  Home,
  IdCard,
  Image as ImageIcon,
  ShieldCheck,
  UserRoundCheck,
  Users
} from "lucide-react";
import { FaArrowLeft } from "react-icons/fa";

import { Button } from "@/components/ui/button";
import { requireTutorVerificationRouteAccess } from "@/lib/member/media-route-guard";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import {
  getMemberVerificationSummary,
  type VerificationAction,
  type VerificationStatusTone
} from "@/lib/member/verification-data";

type MemberVerificationPageProps = {
  params: Promise<{ userId: string }>;
};

type VerificationRowProps = {
  icon: typeof ImageIcon;
  stepNumber?: number | string;
  title: string;
  description: string;
  statusLabel: string;
  statusTone: VerificationStatusTone;
  action?: VerificationAction | null;
};

type VerificationGroupProps = {
  icon: typeof ImageIcon;
  title: string;
  description?: string;
  stepCount?: number;
  rows: VerificationRowProps[];
};

function getStatusClasses(tone: VerificationStatusTone): string {
  if (tone === "success") {
    return "bg-[#D7F0EA] text-[#0F766E]";
  }

  if (tone === "warning") {
    return "bg-[#FFF0E8] text-[#D94E1F]";
  }

  if (tone === "destructive") {
    return "bg-error/10 text-error";
  }

  return "bg-[#EEF3F8] text-muted-foreground";
}

function getDisplayStatusLabel(label: string, tone: VerificationStatusTone): string {
  if (tone === "success") {
    return "Completed";
  }

  if (label === "Pending review" || label === "With admin") {
    return "In progress";
  }

  return label;
}

function VerificationStepMarker({
  complete,
  stepNumber
}: {
  complete: boolean;
  stepNumber?: number | string;
}) {
  return complete ? (
    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1FA7A0] text-white">
      <BadgeCheck className="h-4 w-4" aria-hidden="true" />
    </span>
  ) : (
    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#B7C7D6] bg-white text-xs font-semibold text-[#6B7C93]">
      {stepNumber ?? <Circle className="h-3 w-3" aria-hidden="true" />}
    </span>
  );
}

function VerificationRow({
  icon: Icon,
  stepNumber,
  title,
  description,
  statusLabel,
  statusTone,
  action
}: VerificationRowProps) {
  const isComplete = statusTone === "success";

  return (
    <div className="grid gap-4 border-b border-[#D9E2EC] px-5 py-4 last:border-b-0 md:grid-cols-[5.5rem_2.75rem_minmax(0,1fr)_9rem_8.5rem] md:items-center">
      <div className="hidden md:flex md:justify-center">
        <VerificationStepMarker complete={isComplete} stepNumber={stepNumber} />
      </div>
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6F4F1] text-[#0F7990]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div>
        <div className="flex items-center gap-3 md:hidden">
          <VerificationStepMarker complete={isComplete} stepNumber={stepNumber} />
          <h3 className="text-sm font-semibold text-[#1c4966]">{title}</h3>
        </div>
        <h3 className="hidden text-sm font-semibold text-[#1c4966] md:block">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
      <span className={`w-fit rounded-lg px-3 py-1 text-xs font-semibold md:w-36 md:text-center ${getStatusClasses(statusTone)}`}>
        {getDisplayStatusLabel(statusLabel, statusTone)}
      </span>
      {action ? (
        action.disabled ? (
          <Button type="button" size="sm" disabled className="w-full md:w-32">
            {action.label}
          </Button>
        ) : (
          <Button asChild type="button" size="sm" className="w-full md:w-32">
            <Link href={action.href}>{action.label}</Link>
          </Button>
        )
      ) : (
        <span className="hidden md:block md:w-32" />
      )}
    </div>
  );
}

function VerificationGroup({ icon: Icon, title, description, stepCount, rows }: VerificationGroupProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(8,24,35,0.04)]">
      <div className="grid gap-4 px-5 py-4 md:px-10 md:grid-cols-[5.5rem_2.75rem_minmax(0,1fr)] md:items-start">
        <div className="hidden md:flex md:justify-center">
          {typeof stepCount === "number" ? (
            <span className="rounded-full bg-[#EEF3F8] px-3 py-1 text-xs font-semibold text-muted-foreground">
              {stepCount} {stepCount === 1 ? "step" : "steps"}
            </span>
          ) : null}
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F1] text-[#0F7990]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold text-[#1c4966]">{title}</h2>
            {typeof stepCount === "number" ? (
              <span className="rounded-full bg-[#EEF3F8] px-3 py-1 text-xs font-semibold text-muted-foreground md:hidden">
                {stepCount} {stepCount === 1 ? "step" : "steps"}
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="mt-2 max-w-3xl text-xs leading-5 text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      <div className="mx-5 mb-4 overflow-hidden rounded-xl border border-[#D9E2EC]">
        {rows.map((row) => (
          <VerificationRow key={row.title} {...row} />
        ))}
      </div>
    </section>
  );
}

export default async function MemberVerificationPage({ params }: MemberVerificationPageProps) {
  const { userId: rawUserId } = await params;
  const { userId } = await requireTutorVerificationRouteAccess(rawUserId);
  const summary = await getMemberVerificationSummary(userId);
  const requiredVerificationRows = [
    summary.authPhoto,
    summary.proofOfId,
    summary.idCheck,
    summary.address,
    summary.references
  ];
  const completedCount = requiredVerificationRows.filter((item) => item.statusTone === "success").length;
  const totalCount = requiredVerificationRows.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  return (
    <main className="flex-1 bg-background py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Center
          </Link>
        </Button>

        <div className="rounded-2xl border border-[#D9E2EC] bg-white p-5 shadow-[0_10px_30px_rgba(8,24,35,0.05)]">
          <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_360px] md:items-center">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <span className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F7990] sm:h-40 sm:w-40">
                <ShieldCheck className="h-20 w-20 sm:h-24 sm:w-24" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-3xl font-semibold text-[#1c4966]">Get verified to start tutoring safely</h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Help us confirm your identity so students and parents can trust who they're learning with.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#E6F4F1] px-4 py-2 text-xs font-semibold text-[#1c4966]">
                  <ShieldCheck className="h-4 w-4 text-[#0F7990]" aria-hidden="true" />
                  You must complete verification before you can accept bookings.
                </div>
              </div>
            </div>

            <div className="border-[#D9E2EC] md:border-l md:pl-8">
              <p className="text-sm font-semibold text-[#1c4966]">Verification progress</p>
              <p className="mt-1 text-sm text-[#1c4966]">
                {completedCount} of {totalCount} steps completed
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#D9E2EC]">
                <div
                  className="h-full rounded-full bg-[#1FA7A0]"
                  style={{ width: `${progressPercent}%` }}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-7 flex items-start gap-3 text-sm text-[#1c4966]">
                <CalendarCheck className="h-5 w-5 shrink-0 text-[#0F7990]" aria-hidden="true" />
                <span>Complete these steps to start receiving bookings.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 text-[#1c4966]">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/55 text-[#0F7990]">
              <Users className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-semibold">Why we verify tutors</h2>
              <p className="mt-1 max-w-4xl text-sm leading-6 text-[#1c4966]/80">
                To keep students safe and maintain trust on TutorSeekers, we verify every tutor's identity and address.
                This ensures everyone on the platform is genuine and accountable.
              </p>
            </div>
          </div>
        </div>

        <VerificationGroup
          icon={IdCard}
          title="Confirm your identity"
          description="We match your photo with your ID to confirm you are who you say you are. This helps protect students and ensures a safe learning environment."
          stepCount={3}
          rows={[
            {
              icon: ImageIcon,
              stepNumber: 1,
              title: summary.authPhoto.title,
              description: "Upload a recent photo so we can confirm it matches your ID.",
              statusLabel: summary.authPhoto.statusLabel,
              statusTone: summary.authPhoto.statusTone,
              action: summary.authPhoto.action
            },
            {
              icon: IdCard,
              stepNumber: 2,
              title: summary.proofOfId.title,
              description: "Upload a passport or driving licence so we can verify your name and identity.",
              statusLabel: summary.proofOfId.statusLabel,
              statusTone: summary.proofOfId.statusTone,
              action: summary.proofOfId.action
            },
            {
              icon: ShieldCheck,
              stepNumber: 3,
              title: "Identity check complete",
              description: "We'll match your photo with your ID.",
              statusLabel: summary.idCheck.statusLabel,
              statusTone: summary.idCheck.statusTone
            }
          ]}
        />

        <VerificationGroup
          icon={Home}
          title="Confirm your address"
          description="We verify where you're based so we can maintain accurate records and support safeguarding if needed."
          stepCount={1}
          rows={[
            {
              icon: Home,
              stepNumber: 4,
              title: summary.address.title,
              description: "Upload a current document that confirms where you live.",
              statusLabel: summary.address.statusLabel,
              statusTone: summary.address.statusTone,
              action: summary.address.action
            }
          ]}
        />

        <VerificationGroup
          icon={Users}
          title="Build trust with references"
          description="References help demonstrate your reliability and professionalism to families."
          stepCount={1}
          rows={[
            {
              icon: Users,
              stepNumber: 5,
              title: "Request references",
              description: "Add two referees who can vouch for your reliability and professionalism.",
              statusLabel: summary.references.statusLabel,
              statusTone: summary.references.statusTone,
              action: summary.references.action
            }
          ]}
        />

        <VerificationGroup
          icon={ShieldCheck}
          title="Add a DBS check (optional but recommended)"
          description="A DBS can increase trust with families and improve your chances of being chosen."
          rows={[
            {
              icon: ShieldCheck,
              stepNumber: "☆",
              title: summary.dbs.title,
              description: "Upload your DBS certificate so we can verify your status.",
              statusLabel: summary.dbs.statusTone === "success" ? summary.dbs.statusLabel : "Optional",
              statusTone: summary.dbs.statusTone,
              action: summary.dbs.action
            }
          ]}
        />

        <div className="rounded-2xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 text-[#1c4966]">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/70 text-[#0F7990]">
                <HelpCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Need help?</h2>
                <p className="mt-1 text-xs leading-5 text-[#1c4966]/75">
                  If you're unsure what to upload or need help with any step, our team is here to help.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="w-full md:w-auto">
              <Link href="/company/contact-us">Contact support</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
