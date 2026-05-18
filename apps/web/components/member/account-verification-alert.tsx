import Link from "next/link";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { memberVerificationRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { getMemberVerificationSummary } from "@/lib/member/verification-data";

export async function AccountVerificationAlert() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    return null;
  }

  const summary = await getMemberVerificationSummary(sessionMember.userId);
  const href = memberVerificationRoute(sessionMember.userId);

  if (summary.accountVerified || summary.overallVerificationComplete) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-[#B7E3DC] bg-[#E6F4F1] px-6 py-6 text-[#1c4966] shadow-[0_10px_30px_rgba(8,24,35,0.05)]">
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_1px_auto] md:items-center">
        <div className="flex items-center gap-6">
          <span className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#1FA7A0] text-white shadow-[0_14px_28px_rgba(31,167,160,0.24)]">
            <span className="absolute -bottom-3 h-7 w-7 rounded-br-full bg-[#1FA7A0]" />
            <ShieldCheck className="relative h-11 w-11" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold leading-tight text-[#1c4966]">
                Get verified to start tutoring
              </h2>
              <span className="rounded-full border border-[#B7E3DC] bg-white/80 px-3 py-1 text-xs font-semibold text-[#0F7990]">
                Recommended next step
              </span>
            </div>
            <p className="mt-3 max-w-3xl text-base leading-7 text-[#1c4966]/85">
              Complete your verification so families can trust your profile and you can start receiving bookings.
            </p>
            <p className="mt-3 flex items-center gap-2 text-sm text-[#1c4966]/75">
              <LockKeyhole className="h-4 w-4 shrink-0" aria-hidden="true" />
              Required before you can accept bookings.
            </p>
          </div>
        </div>

        <div className="hidden h-20 w-px bg-[#B7E3DC] md:block" />

        <Button asChild className="w-full px-8 md:w-auto">
          <Link href={href}>
            Get verified
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
