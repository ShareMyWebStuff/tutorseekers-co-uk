export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { AboutEditForm } from "@/components/member/profile/about-edit-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAboutFromProfileProcedure } from "@/lib/member/about-data";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import {
  memberProfileSectionRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ProfileAboutPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileAboutPage({ params }: ProfileAboutPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberProfileSectionRoute(sessionMember.userId, "about"));
  }

  const aboutData = await getAboutFromProfileProcedure(sessionMember.userId);
  const roleFlags = getMemberRoleFlags(sessionMember.accountType);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="mx-auto w-full max-w-[920px] border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-2 text-center">
            <CardTitle className="text-2xl text-[#1c4966] md:text-3xl">About You</CardTitle>
            <p className="text-sm text-muted-foreground">
              {roleFlags.isTutor
                ? "This is where you get to sell yourself. Why should a parent / student use you"
                : "Describe what you are looking for and tell tutors a little about yourself."}
            </p>
          </CardHeader>

          <CardContent>
            <AboutEditForm
              userId={sessionMember.userId}
              initialValues={aboutData.values}
              adminErrors={aboutData.errors}
              showAdminErrors={aboutData.hasPendingRow}
              showTeachingSections={roleFlags.isTutor}
              aboutYouPlaceholder={
                roleFlags.isTutor
                  ? undefined
                  : "Describe what you are looking for."
              }
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
