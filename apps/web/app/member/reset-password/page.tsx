export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { MemberResetPasswordRequestForm } from "@/components/member/account-settings/member-reset-password-request-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getMemberAccountSettings } from "@/lib/member/account-settings-service";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

export default async function MemberResetPasswordPage() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const accountSettings = await getMemberAccountSettings(sessionMember);
  if (!accountSettings) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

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
          <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Reset Password</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Send a password reset email to your current TutorSeekers sign-in address.
          </p>
        </div>

        <Card className="max-w-2xl border-[#d4dce4] bg-white shadow-sm">
          <CardHeader className="space-y-3">
            <CardTitle className="text-2xl text-[#1c4966]">Password reset email</CardTitle>
            <CardDescription>
              We will email a secure reset link to the address currently attached to your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {accountSettings.hasCredentialAccount ? (
              <MemberResetPasswordRequestForm email={accountSettings.email} />
            ) : (
              <Alert>
                <AlertTitle>Password sign-in not enabled</AlertTitle>
                <AlertDescription>
                  This account does not use an email and password sign-in, so there is no password to reset.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
