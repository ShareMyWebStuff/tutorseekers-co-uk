export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { BusinessPageShell } from "@/components/member/business/business-page-shell";
import { TutorPaymentProviderClient } from "@/components/member/business/tutor-payment-provider-client";
import {
  getTutorPaymentProviderPageData,
  refreshTutorStripeProviderStatus
} from "@/lib/business/service";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberPaymentProviderPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function normalizeQueryValue(value: string | string[] | undefined): string | null {
  return typeof value === "string" ? value.trim() : Array.isArray(value) ? (value[0]?.trim() ?? null) : null;
}

export default async function MemberPaymentProviderPage({
  searchParams
}: MemberPaymentProviderPageProps) {
  const [resolvedSearchParams, sessionMember] = await Promise.all([
    searchParams,
    getSessionMemberContext()
  ]);

  if (!sessionMember) {
    redirect("/");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  const shouldRefresh = normalizeQueryValue(resolvedSearchParams.refresh) === "1";
  if (shouldRefresh) {
    await refreshTutorStripeProviderStatus({ tutorUserId: sessionMember.userId }).catch(() => undefined);
  }

  const data = await getTutorPaymentProviderPageData(sessionMember.userId);

  return (
    <BusinessPageShell
      title="Payment Provider"
      description="Connect your Stripe account so parents and students can pay you online."
      backHref={memberActivityCenterRoute(sessionMember.userId)}
    >
      <TutorPaymentProviderClient
        data={data}
        initialMessage={shouldRefresh ? "Stripe status refreshed." : null}
      />
    </BusinessPageShell>
  );
}
