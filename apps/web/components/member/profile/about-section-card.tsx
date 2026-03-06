import type { ReactNode } from "react";

import { SectionCard } from "@/components/member/profile/section-card";
import { Badge } from "@/components/ui/badge";
import type { NormalizedAboutData, AboutFieldName } from "@/lib/member/about-data";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";

type AboutSectionCardProps = {
  userId: number;
  aboutData: NormalizedAboutData;
};

function getStatusBadge(status: NormalizedAboutData["status"]): ReactNode {
  if (status === "verified") {
    return <Badge variant="success">Verified</Badge>;
  }

  if (status === "pending") {
    return <Badge variant="secondary">Pending verification</Badge>;
  }

  if (status === "rejected") {
    return <Badge variant="destructive">Changes rejected</Badge>;
  }

  return null;
}

function toFieldLabel(fieldName: AboutFieldName): string {
  if (fieldName === "aboutYou") {
    return "About You";
  }

  if (fieldName === "experience") {
    return "Teaching Experience";
  }

  return "Teaching Methods";
}

export function AboutSectionCard({ userId, aboutData }: AboutSectionCardProps) {
  const statusBadge = getStatusBadge(aboutData.status);

  return (
    <SectionCard
      title="About You"
      titleBadge={statusBadge}
      actionLabel="Edit"
      actionHref={memberProfileSectionRoute(userId, "about")}
    >
      <div className="space-y-3">
        {aboutData.isBlank ? (
          <p className="text-sm text-muted-foreground">
            No about information has been entered.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
              {aboutData.values.aboutYou}
            </p>

            {aboutData.values.experience.trim().length > 0 ? (
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#1c4966]">Teaching Experience</h3>
                <p className="whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
                  {aboutData.values.experience}
                </p>
              </div>
            ) : null}

            {aboutData.values.methods.trim().length > 0 ? (
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#1c4966]">Teaching Methods</h3>
                <p className="whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
                  {aboutData.values.methods}
                </p>
              </div>
            ) : null}
          </div>
        )}

        {aboutData.hasRejectionErrors ? (
          <p className="text-xs text-muted-foreground">
            Some fields were rejected - see details in Edit.
            {aboutData.rejectedFields.length > 0
              ? ` (${aboutData.rejectedFields.map(toFieldLabel).join(", ")})`
              : ""}
          </p>
        ) : null}
      </div>
    </SectionCard>
  );
}
