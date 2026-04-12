export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { MemberChangeEmailForm } from "@/components/member/account-settings/member-change-email-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMemberAccountSettings } from "@/lib/member/account-settings-service";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberChangeEmailPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(value: string | string[] | undefined): string | null {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (typeof rawValue !== "string") {
    return null;
  }

  const trimmed = rawValue.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getEmailChangeErrorMessage(error: string): string {
  switch (error) {
    case "invalid_token":
      return "This email change link is invalid. Start the change email process again.";
    case "token_expired":
      return "This email change link has expired. Start the change email process again.";
    case "user_not_found":
      return "We could not find the account for this email change request.";
    case "unauthorized":
      return "Sign in to your current TutorSeekers account before using this email change link.";
    default:
      return error.replace(/_/g, " ");
  }
}

function getEmailChangeStatusMessage(
  currentEmail: string,
  requestedEmail: string | null,
  hasEmailChangeFlag: boolean
): string | null {
  if (!hasEmailChangeFlag || !requestedEmail) {
    return null;
  }

  return normalizeEmail(currentEmail) === normalizeEmail(requestedEmail)
    ? `Your TutorSeekers email has been updated to ${requestedEmail}.`
    : `Your current email has been confirmed. Check ${requestedEmail} for the final verification link.`;
}

export default async function MemberChangeEmailPage({
  searchParams
}: MemberChangeEmailPageProps) {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const accountSettings = await getMemberAccountSettings(sessionMember);
  if (!accountSettings) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  if (accountSettings.createdWithGoogle) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  const resolvedSearchParams = await searchParams;
  const callbackError = readSearchParam(resolvedSearchParams.error);
  const callbackEmail = readSearchParam(resolvedSearchParams.email);
  const emailChangeFlag = readSearchParam(resolvedSearchParams.emailChange) === "1";
  const callbackStatusMessage = getEmailChangeStatusMessage(
    accountSettings.email,
    callbackEmail,
    emailChangeFlag
  );

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-6 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(sessionMember.userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Change Email</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Update the email address used on your TutorSeekers account and verify the new address securely.
          </p>
        </div>

        {callbackError ? (
          <Alert variant="destructive" className="max-w-2xl">
            <AlertTitle>Email change could not be completed</AlertTitle>
            <AlertDescription>{getEmailChangeErrorMessage(callbackError)}</AlertDescription>
          </Alert>
        ) : null}

        {callbackStatusMessage ? (
          <Alert variant="success" className="max-w-2xl">
            <AlertTitle>Email change update</AlertTitle>
            <AlertDescription>{callbackStatusMessage}</AlertDescription>
          </Alert>
        ) : null}

        <Card className="max-w-2xl border-[#d4dce4] bg-white shadow-sm">
          <CardHeader className="space-y-3">
            <CardTitle className="text-2xl text-[#1c4966]">Account email</CardTitle>
            <CardDescription>
              If your current email is already verified, we will ask you to confirm the change there before we activate the new address.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <p className="text-sm font-medium text-[#1c4966]">Current email</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="text-base font-semibold text-[#1c4966]">{accountSettings.email}</p>
                <Badge variant={accountSettings.emailVerified ? "success" : "secondary"}>
                  {accountSettings.emailVerified ? "Verified" : "Unverified"}
                </Badge>
              </div>
            </div>

            <MemberChangeEmailForm
              currentEmail={accountSettings.email}
              currentEmailVerified={accountSettings.emailVerified}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
