export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { KnowledgeCentreImageAddClient } from "@/components/knowledge-centre/knowledge-centre-image-add-client";
import { KnowledgeCentrePageShell } from "@/components/knowledge-centre/knowledge-centre-page-shell";
import { buildSignInRoute } from "@/lib/auth-routes";
import { isKnowledgeCentreImagePickerTarget } from "@/lib/knowledge-centre/constants";
import {
  knowledgeCentreImageAddRoute,
  knowledgeCentreImageLibraryRoute,
  normalizeKnowledgeCentreReturnTo
} from "@/lib/knowledge-centre/routes";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreImageAddPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function normalizeSearchValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value.find((item) => item.trim().length > 0)?.trim() ?? null;
  }

  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function parsePositiveInteger(value: string | null): number | undefined {
  if (!value || !/^\d+$/.test(value)) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function KnowledgeCentreImageAddPage({
  searchParams
}: KnowledgeCentreImageAddPageProps) {
  const rawSearchParams = await searchParams;
  const returnTo = normalizeKnowledgeCentreReturnTo(normalizeSearchValue(rawSearchParams.returnTo));
  const pickerTargetValue = normalizeSearchValue(rawSearchParams.pickerTarget);
  const pickerTarget = isKnowledgeCentreImagePickerTarget(pickerTargetValue)
    ? pickerTargetValue
    : null;
  const selectedMediaId = parsePositiveInteger(normalizeSearchValue(rawSearchParams.selectedMediaId));

  const sessionMember = await getSessionMemberContext();
  if (!sessionMember) {
    redirect(
      buildSignInRoute(
        knowledgeCentreImageAddRoute({
          returnTo,
          pickerTarget,
          selectedMediaId
        })
      )
    );
  }

  const backHref = knowledgeCentreImageLibraryRoute({
    returnTo,
    pickerTarget,
    selectedMediaId
  });

  return (
    <KnowledgeCentrePageShell
      title="Add image"
      description="Upload and prepare a Knowledge Centre image for headers, blog content, or both."
      backHref={backHref}
      backLabel="Back to Images"
    >
      <KnowledgeCentreImageAddClient
        postUploadHref={backHref}
        initialPickerTarget={pickerTarget}
      />
    </KnowledgeCentrePageShell>
  );
}
