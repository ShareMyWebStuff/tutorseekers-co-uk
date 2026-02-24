export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { getSessionMemberContext } from "@/lib/member/session-member";

export default async function PostLoginRedirectPage() {
  const sessionMember = await getSessionMemberContext();

  if (!sessionMember) {
    redirect("/");
  }

  redirect(`/member/${sessionMember.userId}/activity-center`);
}
