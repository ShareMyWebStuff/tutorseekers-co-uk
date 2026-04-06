export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { ProfileOverviewEditorPage } from "@/components/member/profile/profile-overview-editor-page";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getProfileOverviewForSession } from "@/lib/member/profile-overview-actions";
import {
  memberProfileRoute,
  memberProfileSectionRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa";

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

  if (!overviewResult.ok) {
    return (
      <main className="flex-1 py-8 md:py-10">
        <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
          <div className="mx-auto w-full max-w-[980px] space-y-5">
            <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
              <Link href={memberProfileRoute(sessionMember.userId)}>
                <FaArrowLeft className="h-4 w-4" />
                Back to Profile
              </Link>
            </Button>

            <Alert variant="destructive">
              <AlertDescription>{overviewResult.message}</AlertDescription>
            </Alert>
          </div>
        </section>
      </main>
    );
  }

  return (
    <ProfileOverviewEditorPage
      userId={sessionMember.userId}
      initialValues={overviewResult.data.values}
      profileTitleError={overviewResult.data.profileTitleError}
      countryOptions={overviewResult.data.countryOptions}
      showParentStudentFieldsOnly={roleFlags.isParentOrStudent}
    />
  );
}
