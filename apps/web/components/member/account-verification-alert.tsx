import { AlertTriangle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function AccountVerificationAlert() {
  return (
    <Alert className="border-[#e6b25c] bg-[#fff6e2] text-[#1c4966] [&>svg]:text-[#b9770e]">
      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
      <AlertTitle>Account verification and references</AlertTitle>
      <AlertDescription>
        Get started today - we take the safety of our customers seriously, so we need to verify it's you.
        Please visit My Profile / Verification to verify your account.
      </AlertDescription>
    </Alert>
  );
}
