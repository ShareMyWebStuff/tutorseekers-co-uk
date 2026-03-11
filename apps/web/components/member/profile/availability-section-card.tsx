import { SectionCard } from "@/components/member/profile/section-card";
import { Badge } from "@/components/ui/badge";
import type { TutorAvailabilitySummary } from "@/lib/member/availability-models";
import { memberProfileSectionRoute } from "@/lib/member/profile-routes";

type AvailabilitySectionCardProps = {
  userId: number;
  summary: TutorAvailabilitySummary;
};

export function AvailabilitySectionCard({
  userId,
  summary
}: AvailabilitySectionCardProps) {
  const hasAvailability = summary.ruleCount > 0 || summary.blockCount > 0;

  return (
    <SectionCard
      title="Tutoring Availability"
      titleBadge={hasAvailability ? <Badge variant="secondary">Configured</Badge> : undefined}
      actionLabel="Manage"
      actionHref={memberProfileSectionRoute(userId, "availability")}
    >
      <div className="space-y-3">
        {hasAvailability ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1c4966]">
                  Weekly rules
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#1c4966]">{summary.ruleCount}</p>
              </div>
              <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1c4966]">
                  One-off blocks
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#1c4966]">{summary.blockCount}</p>
              </div>
              <div className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1c4966]">
                  Blocked periods
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#1c4966]">{summary.overrideCount}</p>
              </div>
            </div>

            <div className="rounded-md border border-[#d4dce4] bg-white p-3 text-sm text-[#1c4966]">
              <p>
                Time zone: <span className="font-medium">{summary.settings.timeZone}</span>
              </p>
              <p className="mt-1">
                Lesson slot length:{" "}
                <span className="font-medium">
                  {summary.settings.slotDurationMinutes} minutes
                </span>
              </p>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            No tutoring availability has been configured yet.
          </p>
        )}
      </div>
    </SectionCard>
  );
}
