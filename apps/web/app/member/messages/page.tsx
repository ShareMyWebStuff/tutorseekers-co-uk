export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { MemberMessagesClient } from "@/components/member/messages/member-messages-client";
import { getMailInboxPageData } from "@/lib/mail/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type MemberMessagesPageProps = {
  searchParams?: Promise<{ thread?: string }>;
};

function parseThreadId(rawThreadId: string | undefined): number | null {
  if (!rawThreadId || !/^\d+$/.test(rawThreadId)) {
    return null;
  }

  const parsed = Number.parseInt(rawThreadId, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export default async function MemberMessagesPage({ searchParams }: MemberMessagesPageProps) {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect("/");
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const selectedThreadId = parseThreadId(resolvedSearchParams?.thread);
  const data = await getMailInboxPageData(sessionMember.userId, selectedThreadId);

  return <MemberMessagesClient data={data} />;
}
