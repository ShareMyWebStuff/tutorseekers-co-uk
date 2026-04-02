export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { ProfileOverviewForm } from "@/components/member/profile/profile-overview-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getProfileOverviewForSession } from "@/lib/member/profile-overview-actions";
import {
  memberProfileSectionRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileOverviewPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileOverviewPage({ params }: ProfileOverviewPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileSectionRoute(sessionMember.userId, "overview"));
  }

  const overviewResult = await getProfileOverviewForSession(sessionMember.userId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="mx-auto w-full max-w-[980px] border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-2 text-center">
            <CardTitle className="text-2xl text-[#1c4966] md:text-3xl">
              Profile Details
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Please ensure your details are setup correctly.
            </p>
          </CardHeader>

          <CardContent>
            {!overviewResult.ok ? (
              <Alert variant="destructive">
                <AlertDescription>{overviewResult.message}</AlertDescription>
              </Alert>
            ) : (
              <ProfileOverviewForm
                userId={sessionMember.userId}
                initialValues={overviewResult.data.values}
                profileTitleError={overviewResult.data.profileTitleError}
                countryOptions={overviewResult.data.countryOptions}
                showParentStudentFieldsOnly={roleFlags.isParentOrStudent}
              />
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
