export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import Link from "next/link";

import { BusinessPageShell } from "@/components/member/business/business-page-shell";
import { CustomerPaymentsClient } from "@/components/member/business/customer-payments-client";
import { TutorPaymentsClient } from "@/components/member/business/tutor-payments-client";
import { Button } from "@/components/ui/button";
import {
  finalizeCustomerCheckoutSession,
  getCustomerPaymentsPageData,
  getTutorPaymentsPageData
} from "@/lib/business/service";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberActivityCenterRoute,
  memberPaymentProviderRoute,
  memberPaymentsRoute
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberPaymentsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getQueryValue(value: string | string[] | undefined): string | null {
  return typeof value === "string" ? value.trim() : Array.isArray(value) ? (value[0]?.trim() ?? null) : null;
}

export default async function MemberPaymentsPage({ searchParams }: MemberPaymentsPageProps) {
  const [resolvedSearchParams, sessionMember] = await Promise.all([
    searchParams,
    getSessionMemberContext()
  ]);

  if (!sessionMember) {
    redirect("/");
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  const backHref = memberActivityCenterRoute(sessionMember.userId);

  if (roleFlags.isTutor) {
    const data = await getTutorPaymentsPageData(sessionMember.userId);
    if (!data.providerReady) {
      redirect(memberPaymentProviderRoute());
    }

    return (
      <BusinessPageShell
        title="Payments"
        description="Share lesson and miscellaneous payment cards with the parents and students you already teach."
        backHref={backHref}
        topAction={
          <Button asChild>
            <Link href={`${memberPaymentsRoute()}?addPayment=1`}>Add Payment</Link>
          </Button>
        }
      >
        <TutorPaymentsClient data={data} />
      </BusinessPageShell>
    );
  }

  if (!roleFlags.isParentOrStudent) {
    redirect(backHref);
  }

  const checkoutSessionId = getQueryValue(resolvedSearchParams.checkoutSessionId);
  const status = getQueryValue(resolvedSearchParams.status);
  let initialMessage: { tone: "success" | "error" | "default"; message: string } | null = null;

  if (checkoutSessionId) {
    const result = await finalizeCustomerCheckoutSession({
      purchaserUserId: sessionMember.userId,
      checkoutSessionId
    });

    if (result === "paid") {
      initialMessage = { tone: "success", message: "Payment received successfully." };
    } else if (result === "pending") {
      initialMessage = {
        tone: "default",
        message: "Stripe is still processing that payment. Please check again in a moment."
      };
    } else {
      initialMessage = {
        tone: "error",
        message: "We could not confirm that Stripe payment for this account."
      };
    }
  } else if (status === "cancelled") {
    initialMessage = {
      tone: "default",
      message: "Payment was cancelled before it was completed."
    };
  }

  const data = await getCustomerPaymentsPageData(sessionMember.userId);

  return (
    <BusinessPageShell
      title="Payments"
      description="Review the online payment options your tutors have shared with you."
      backHref={backHref}
    >
      <CustomerPaymentsClient data={data} initialMessage={initialMessage} />
    </BusinessPageShell>
  );
}
