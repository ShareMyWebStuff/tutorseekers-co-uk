export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { PublicReferenceResponseForm } from "@/components/member/verification/public-reference-response-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicReferenceRequestContext } from "@/lib/member/reference-data";
import { verifyReferenceToken } from "@/lib/member/reference-token";

type ReferencesRespondPageProps = {
  searchParams: Promise<{
    referenceId?: string;
    token?: string;
  }>;
};

function parseReferenceId(rawReferenceId: string | undefined): number | null {
  if (!rawReferenceId || !/^\d+$/.test(rawReferenceId.trim())) {
    return null;
  }

  const parsed = Number.parseInt(rawReferenceId.trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function StatusCard({ title, message }: { title: string; message: string }) {
  return (
    <main className="flex-1 bg-[#F5F8FB] py-6">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="border-[#C9D7E5] bg-white shadow-[0_10px_24px_rgba(11,42,58,0.08)]">
          <CardHeader>
            <CardTitle className="text-2xl text-[#102F45]">{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-6 text-[#31536A]">{message}</p>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

export default async function ReferencesRespondPage({ searchParams }: ReferencesRespondPageProps) {
  const { referenceId: rawReferenceId, token } = await searchParams;
  const referenceId = parseReferenceId(rawReferenceId);

  if (!referenceId || !token || token.trim().length === 0) {
    return (
      <StatusCard
        title="Reference link unavailable"
        message="This link is incomplete or invalid. Please use the original email link, or ask the tutor to send the request again."
      />
    );
  }

  const publicContext = await getPublicReferenceRequestContext(referenceId);
  if (!publicContext) {
    return (
      <StatusCard
        title="Reference request not found"
        message="We could not find that reference request. Please check the link or ask the tutor to send a fresh request."
      />
    );
  }

  const tokenResult = verifyReferenceToken(token, {
    referenceId: publicContext.referenceId,
    userId: publicContext.userId,
    email: publicContext.email
  });
  if (!tokenResult.ok) {
    return <StatusCard title="Reference link expired" message={tokenResult.message} />;
  }

  if (publicContext.hasResponse) {
    return (
      <StatusCard
        title="Reference already received"
        message="This reference has already been submitted. Thank you for taking the time to respond."
      />
    );
  }

  return (
    <main className="flex-1 bg-[#F5F8FB] py-6">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="rounded-xl border-[#C9D7E5] bg-white shadow-[0_10px_24px_rgba(11,42,58,0.08)]">
          <CardContent className="p-7 md:p-9">
            <PublicReferenceResponseForm
              referenceId={publicContext.referenceId}
              token={token}
              tutorDisplayName={publicContext.tutorDisplayName}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
