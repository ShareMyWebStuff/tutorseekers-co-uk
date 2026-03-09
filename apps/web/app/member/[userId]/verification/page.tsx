export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { FaArrowLeft, FaCheckCircle, FaShieldAlt } from "react-icons/fa";

import { SectionCard } from "@/components/member/profile/section-card";
import { VerificationItemRow } from "@/components/member/verification/verification-item-row";
import { VerificationStatusBadge } from "@/components/member/verification/verification-status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireTutorVerificationRouteAccess } from "@/lib/member/media-route-guard";
import { memberActivityCenterRoute } from "@/lib/member/profile-routes";
import { getMemberVerificationSummary } from "@/lib/member/verification-data";

type MemberVerificationPageProps = {
  params: Promise<{ userId: string }>;
};

function getOverallMessage(summary: Awaited<ReturnType<typeof getMemberVerificationSummary>>) {
  if (summary.overallVerificationComplete) {
    return {
      title: "Verification complete",
      description:
        "Your identity, address, references, and DBS checks are all complete. Families will see your account as fully verified.",
      variant: "success" as const
    };
  }

  if (summary.coreVerificationComplete) {
    return {
      title: "Core verification complete",
      description:
        "Your identity, address, and references are complete. Upload or resolve your DBS to finish the remaining check.",
      variant: undefined
    };
  }

  return {
    title: "Complete your verification",
    description:
      "Finish your photo identity, address, and reference checks so the team can confirm your account details.",
    variant: undefined
  };
}

export default async function MemberVerificationPage({ params }: MemberVerificationPageProps) {
  const { userId: rawUserId } = await params;
  const { userId } = await requireTutorVerificationRouteAccess(rawUserId);
  const summary = await getMemberVerificationSummary(userId);
  const overallMessage = getOverallMessage(summary);

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={memberActivityCenterRoute(userId)}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Center
          </Link>
        </Button>

        <Alert
          variant={overallMessage.variant}
          className={
            overallMessage.variant
              ? undefined
              : "border-[#d4dce4] bg-[#f8fafc] text-[#1c4966] [&>svg]:text-[#1c4966]"
          }
        >
          {summary.overallVerificationComplete ? (
            <FaCheckCircle className="h-4 w-4" aria-hidden="true" />
          ) : (
            <FaShieldAlt className="h-4 w-4" aria-hidden="true" />
          )}
          <AlertTitle>{overallMessage.title}</AlertTitle>
          <AlertDescription>{overallMessage.description}</AlertDescription>
        </Alert>

        <SectionCard
          title="Photo Identity"
          titleBadge={
            <VerificationStatusBadge
              label={summary.photoIdentityComplete ? "Complete" : "In progress"}
              tone={summary.photoIdentityComplete ? "success" : "secondary"}
            />
          }
        >
          <div className="space-y-4">
            <VerificationItemRow
              title={summary.authPhoto.title}
              description="Upload a recent authentication photo so we can confirm the person on the account matches the identity documents provided."
              statusLabel={summary.authPhoto.statusLabel}
              statusTone={summary.authPhoto.statusTone}
              note={summary.authPhoto.note}
              action={summary.authPhoto.action}
            />
            <VerificationItemRow
              title={summary.proofOfId.title}
              description="Upload a passport or driving licence so the team can verify your name and identity."
              statusLabel={summary.proofOfId.statusLabel}
              statusTone={summary.proofOfId.statusTone}
              note={summary.proofOfId.note}
              action={summary.proofOfId.action}
            />
            <VerificationItemRow
              title="ID Complete"
              description="Once both uploads are approved, we complete the identity match between your authentication photo and your photo ID."
              statusLabel={summary.idCheck.statusLabel}
              statusTone={summary.idCheck.statusTone}
              note={summary.idCheck.note}
            />
          </div>
        </SectionCard>

        <div className="grid gap-5 xl:grid-cols-2">
          <SectionCard
            title="Address Identification"
            titleBadge={
              <VerificationStatusBadge
                label={summary.addressComplete ? "Complete" : "In progress"}
                tone={summary.addressComplete ? "success" : "secondary"}
              />
            }
          >
            <VerificationItemRow
              title={summary.address.title}
              description="Upload a current document that confirms where you live so we can complete your address check."
              statusLabel={summary.address.statusLabel}
              statusTone={summary.address.statusTone}
              note={summary.address.note}
              action={summary.address.action}
            />
          </SectionCard>

          <SectionCard
            title="DBS"
            titleBadge={
              <VerificationStatusBadge
                label={summary.dbsComplete ? "Complete" : "Optional pending"}
                tone={summary.dbsComplete ? "success" : "secondary"}
              />
            }
          >
            <VerificationItemRow
              title={summary.dbs.title}
              description="Upload your DBS certificate so the team can review it and add the verified DBS status to your account."
              statusLabel={summary.dbs.statusLabel}
              statusTone={summary.dbs.statusTone}
              note={summary.dbs.note}
              action={summary.dbs.action}
            />
          </SectionCard>
        </div>

        <SectionCard
          title="References"
          titleBadge={
            <VerificationStatusBadge
              label={summary.referencesComplete ? "Complete" : "In progress"}
              tone={summary.referencesComplete ? "success" : "secondary"}
            />
          }
        >
          <VerificationItemRow
            title="Request references"
            description="Add two referees who can speak confidently about your reliability, professionalism, or tutoring experience. We will email them a secure form."
            statusLabel={summary.references.statusLabel}
            statusTone={summary.references.statusTone}
            note={summary.references.note}
            action={summary.references.action}
          />
        </SectionCard>
      </section>
    </main>
  );
}
