import Link from "next/link";
import { BookOpen } from "lucide-react";

import { SectionCard } from "@/components/member/profile/section-card";
import { SubjectsTaughtList } from "@/components/member/profile/subjects-taught-list";
import { Button } from "@/components/ui/button";
import type { UserSubject } from "@/lib/member/subject-shared";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";

type SubjectsSectionCardProps = {
  userId: number;
  subjects: UserSubject[];
  showEditButton?: boolean;
};

export function SubjectsSectionCard({
  userId,
  subjects,
  showEditButton = true
}: SubjectsSectionCardProps) {
  const actionHref = memberProfileSectionRoute(userId, "subjects");

  return (
    <SectionCard
      title="Subjects Taught"
      titleIcon={BookOpen}
      titleAction={
        showEditButton ? (
          <Button asChild className="min-w-20 shadow-[0_10px_24px_rgba(255,89,37,0.24)]">
            <Link href={actionHref}>Edit</Link>
          </Button>
        ) : undefined
      }
    >
      <SubjectsTaughtList subjects={subjects} />
    </SectionCard>
  );
}
