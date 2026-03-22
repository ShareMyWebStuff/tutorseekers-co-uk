export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpenText, FolderKanban } from "lucide-react";

import { KnowledgeCentrePageShell } from "@/components/knowledge-centre/knowledge-centre-page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  knowledgeCentreBlogCreateRoute,
  knowledgeCentreCourseCreateRoute,
  knowledgeCentreRoute
} from "@/lib/knowledge-centre/routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

export default async function KnowledgeCentreCreatePage() {
  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(buildSignInRoute("/knowledge-centre/create"));
  }

  return (
    <KnowledgeCentrePageShell
      title="Create Knowledge Centre content"
      description="Choose whether you want to write a standalone blog or build a structured course."
      backHref={knowledgeCentreRoute()}
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="border-[#d4dce4] shadow-sm">
          <CardContent className="space-y-4 p-6">
            <div className="rounded-2xl bg-[#eef4fa] p-3 text-[#1c4966]">
              <BookOpenText className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-[#1c4966]">Create Blog</h2>
              <p className="text-sm text-muted-foreground">
                Publish a single learning article with full rich-text editing, reusable images, tags, and optional course linking.
              </p>
            </div>
            <Button asChild>
              <Link href={knowledgeCentreBlogCreateRoute()}>Create blog</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-[#d4dce4] shadow-sm">
          <CardContent className="space-y-4 p-6">
            <div className="rounded-2xl bg-[#eef4fa] p-3 text-[#1c4966]">
              <FolderKanban className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-[#1c4966]">Create Course</h2>
              <p className="text-sm text-muted-foreground">
                Build a structured course with sections and linked blogs, then submit it for admin review before it goes public.
              </p>
            </div>
            <Button asChild>
              <Link href={knowledgeCentreCourseCreateRoute()}>Create course</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </KnowledgeCentrePageShell>
  );
}
