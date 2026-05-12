export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";

import { PersonalInfoForm } from "@/components/member/profile/personal-info-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getMemberRoleFlags } from "@/lib/member/account-type";
import { getProfileOverviewForSession } from "@/lib/member/profile-overview-actions";
import {
  memberActivityCenterRoute,
  memberPersonalInfoRoute,
  parseMemberUserIdParam
} from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";
import { toPersonalInfoFormValues } from "@/lib/member/profile-overview-schema";

type PersonalInfoPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function PersonalInfoPage({ params }: PersonalInfoPageProps) {
  const { userId: rawUserId } = await params;
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  const routeUserId = parseMemberUserIdParam(rawUserId);
  if (!routeUserId || routeUserId !== sessionMember.userId) {
    redirect(memberPersonalInfoRoute(sessionMember.userId));
  }

  const roleFlags = getMemberRoleFlags(sessionMember.accountType);
  if (!roleFlags.isTutor) {
    redirect(memberActivityCenterRoute(sessionMember.userId));
  }

  const overviewResult = await getProfileOverviewForSession(sessionMember.userId);

  if (!overviewResult.ok) {
    return (
      <main className="flex-1 py-8 md:py-10">
        <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
          <div className="mx-auto w-full max-w-[980px] space-y-5">
            <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
              <Link href={memberActivityCenterRoute(sessionMember.userId)}>
                <FaArrowLeft className="h-4 w-4" />
                Back to Activity Center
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
    <PersonalInfoForm
      userId={sessionMember.userId}
      initialValues={toPersonalInfoFormValues(overviewResult.data.values)}
      countryOptions={overviewResult.data.countryOptions}
    />
  );
}
