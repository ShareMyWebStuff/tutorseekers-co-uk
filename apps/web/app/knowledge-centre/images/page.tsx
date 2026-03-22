export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

import { KnowledgeCentreImageLibrary } from "@/components/knowledge-centre/knowledge-centre-image-library";
import { KnowledgeCentrePageShell } from "@/components/knowledge-centre/knowledge-centre-page-shell";
import { buildSignInRoute } from "@/lib/auth-routes";
import {
  getKnowledgeCentreImagePickerPurpose,
  isKnowledgeCentreImagePickerTarget
} from "@/lib/knowledge-centre/constants";
import {
  appendKnowledgeCentreDraftState,
  knowledgeCentreImageAddRoute,
  knowledgeCentreImageLibraryRoute,
  knowledgeCentreRoute,
  normalizeKnowledgeCentreReturnTo
} from "@/lib/knowledge-centre/routes";
import { searchKnowledgeCentreImages } from "@/lib/knowledge-centre/service";
import { getSessionMemberContext } from "@/lib/member/session-member";

type KnowledgeCentreImageLibraryPageProps = {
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

export default async function KnowledgeCentreImageLibraryPage({
  searchParams
}: KnowledgeCentreImageLibraryPageProps) {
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
        knowledgeCentreImageLibraryRoute({
          returnTo,
          pickerTarget,
          selectedMediaId
        })
      )
    );
  }

  const imageLibrary = await searchKnowledgeCentreImages(
    {
      keywords: [],
      purpose: getKnowledgeCentreImagePickerPurpose(pickerTarget)
    },
    sessionMember
  );
  const backHref = returnTo
    ? appendKnowledgeCentreDraftState(returnTo, {
        resumeDraft: true,
        pickerTarget,
        selectedMediaId
      })
    : knowledgeCentreRoute();
  const backLabel = returnTo
    ? pickerTarget === "course-header"
      ? "Back to Course Editor"
      : "Back to Blog Editor"
    : "Back to Knowledge Centre";

  return (
    <KnowledgeCentrePageShell
      title="Knowledge Centre images"
      description="Search the images you have uploaded to the Knowledge Centre, update their tags, and pick the right image for headers or blog content."
      backHref={backHref}
      backLabel={backLabel}
    >
      <KnowledgeCentreImageLibrary
        initialItems={imageLibrary}
        addImageHref={
          knowledgeCentreImageAddRoute({
            returnTo,
            pickerTarget,
            selectedMediaId
          })
        }
        pickerTarget={pickerTarget}
        selectedMediaId={selectedMediaId ?? null}
        selectionReturnTo={returnTo ?? null}
      />
    </KnowledgeCentrePageShell>
  );
}
