import Link from "next/link";
import { notFound } from "next/navigation";

import { EditPageShell } from "@/components/member/profile/edit-page-shell";
import { Button } from "@/components/ui/button";
import { parseMemberUserIdParam } from "@/lib/member/profile-routes";

type ProfileMediaOverviewPageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfileMediaOverviewPage({ params }: ProfileMediaOverviewPageProps) {
  const { userId: rawUserId } = await params;
  const userId = parseMemberUserIdParam(rawUserId);

  if (!userId) {
    notFound();
  }

  return (
    <EditPageShell
      userId={userId}
      title="Profile Media Overview"
      description="Open the dedicated media pages for profile, authentication, and exam documents."
    >
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href={`/members/${userId}/profile/media/profile/photo/view`}>Profile photos</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/members/${userId}/profile/media/profile/video/view`}>Profile videos</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/members/${userId}/profile/media/auth/proof-of-id/view`}>Proof of ID</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/members/${userId}/profile/media/auth/proof-of-address/view`}>
            Proof of address
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/members/${userId}/profile/media/auth/dbs/view`}>DBS</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/members/${userId}/profile/media/auth/photo/view`}>Auth photo</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/members/${userId}/profile/media/exams/view`}>Exam certificates</Link>
        </Button>
      </div>
    </EditPageShell>
  );
}
