export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { Mail } from "lucide-react";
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
      <section className="mx-auto w-full max-w-[980px] space-y-8 px-4 md:px-6">
        <Button
          asChild
          variant="outline"
          className="h-12 rounded-xl border-[#c8d6e2] bg-white px-5 text-base font-semibold text-[#1c4966] shadow-sm"
        >
          <Link href={memberActivityCenterRoute(sessionMember.userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Centre
          </Link>
        </Button>

        <div className="space-y-2">
          <h1 className="text-4xl font-semibold tracking-normal text-[#102F45] md:text-5xl">
            Reset your password
          </h1>
          <p className="max-w-3xl text-base leading-7 text-[#31536A]">
            We'll send a secure link to your current TutorSeekers sign-in address so you can reset your password.
          </p>
        </div>

        <Card className="overflow-hidden rounded-xl border-[#c8d6e2] bg-white shadow-[0_10px_30px_rgba(8,47,73,0.08)]">
          <CardHeader className="border-b border-[#dfe7ef] px-7 py-8">
            <div className="flex items-center gap-7">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#E6F4F1] text-[#1c4966]">
                <Mail className="h-8 w-8" aria-hidden="true" />
              </span>
              <div className="space-y-2">
                <CardTitle className="text-3xl font-semibold text-[#102F45]">
                  Email me a reset link
                </CardTitle>
                <CardDescription className="text-base leading-7 text-[#31536A]">
                  We'll email a secure reset link to the address currently attached to your account.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-7 py-7">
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
