import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type ServicePlaceholderPageProps = {
  title: string;
  description: string;
};

export async function ServicePlaceholderPage({
  title,
  description
}: ServicePlaceholderPageProps) {
  const sessionMember = await getSessionMemberContext();
  const backHref = sessionMember ? memberActivityCenterRoute(sessionMember.userId) : "/";

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={backHref}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Center
          </Link>
        </Button>

        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            <p className="text-sm text-muted-foreground">{description}</p>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-muted-foreground">
            This page is ready to be replaced with full service content when that work is scheduled.
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
