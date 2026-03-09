import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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

  if (summary.overallVerificationComplete) {
    return null;
  }

  return (
    <Alert className="border-[#e6b25c] bg-[#fff6e2] text-[#1c4966] [&>svg]:text-[#b9770e]">
      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>Complete your account verification</AlertTitle>
      <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span>
          Finish your photo identity, address, and references checks so families can see that your account details have been reviewed.
        </span>
        <Button asChild size="sm" className="sm:w-auto">
          <Link href={href}>Open verification</Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}
