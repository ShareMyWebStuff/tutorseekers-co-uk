"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Trash2 } from "lucide-react";

import {
  deleteKnowledgeCentreImageForSession,
  saveKnowledgeCentreImageTagsForSession,
  searchKnowledgeCentreImagesForSession
} from "@/lib/knowledge-centre/actions";
import {
  getKnowledgeCentreImagePickerPurpose,
  knowledgeCentreImagePickerTarget,
  type KnowledgeCentreImagePickerTarget
} from "@/lib/knowledge-centre/constants";
import type { KnowledgeCentreImageLibraryItem } from "@/lib/knowledge-centre/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type KnowledgeCentreImageLibraryProps = {
  initialItems: KnowledgeCentreImageLibraryItem[];
  isLoading?: boolean;
  addImageHref?: string | null;
  onAddImageClick?: () => void;
  onSelectImage?: (item: KnowledgeCentreImageLibraryItem, resolvedPreviewUrl: string | null) => void;
  pickerTarget?: KnowledgeCentreImagePickerTarget | null;
  selectedMediaId?: number | null;
  selectionReturnTo?: string | null;
};

function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function uniquePreviewCandidates(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    if (!value || seen.has(value)) {
      continue;
    }

    seen.add(value);
    result.push(value);
  }

  return result;
}

function appendImageSelectionToReturnPath(
  returnTo: string,
  params: {
    pickerTarget: KnowledgeCentreImagePickerTarget;
    selectedMediaId?: number | null;
  }
): string {
  const [pathWithoutHash, hash = ""] = returnTo.split("#", 2);
  const [pathname, existingQuery = ""] = pathWithoutHash.split("?", 2);
  const searchParams = new URLSearchParams(existingQuery);

  searchParams.set("resumeDraft", "1");
  searchParams.set("pickerTarget", params.pickerTarget);

  if (params.selectedMediaId != null) {
    searchParams.set("selectedMediaId", String(params.selectedMediaId));
  } else {
    searchParams.delete("selectedMediaId");
  }

  const query = searchParams.toString();
  return `${pathname}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
}

function getPickerButtonLabel(target: KnowledgeCentreImagePickerTarget, selected: boolean): string {
  if (target === knowledgeCentreImagePickerTarget.BLOG_CONTENT) {
    return selected ? "Selected content image" : "Set as Content";
  }

  return selected ? "Selected header image" : "Set as Header";
}

export function KnowledgeCentreImageLibrary({
  initialItems,
  isLoading = false,
  addImageHref = null,
  onAddImageClick,
  onSelectImage,
  pickerTarget = null,
  selectedMediaId = null,
  selectionReturnTo = null
}: KnowledgeCentreImageLibraryProps) {
  const router = useRouter();
  const refreshRequestIdRef = useRef(0);
  const [items, setItems] = useState(initialItems);
  const [searchInput, setSearchInput] = useState("");
  const [tagDrafts, setTagDrafts] = useState<Record<number, string>>({});
  const [previewFallbackIndexByMediaId, setPreviewFallbackIndexByMediaId] = useState<Record<number, number>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const pickerPurpose = useMemo(
    () => getKnowledgeCentreImagePickerPurpose(pickerTarget),
    [pickerTarget]
  );

  useEffect(() => {
    setItems(initialItems);
    setPreviewFallbackIndexByMediaId({});
  }, [initialItems]);

  useEffect(() => {
    const nextDrafts: Record<number, string> = {};
    for (const item of items) {
      nextDrafts[item.mediaId] = item.tags.join(", ");
    }
    setTagDrafts(nextDrafts);
  }, [items]);

  function setMessage(error: string | null, success: string | null) {
    setErrorMessage(error);
    setSuccessMessage(success);
  }

  async function refreshItems(nextKeywords: string) {
    const requestId = refreshRequestIdRef.current + 1;
    refreshRequestIdRef.current = requestId;

    const result = await searchKnowledgeCentreImagesForSession({
      keywords: splitTags(nextKeywords),
      purpose: pickerPurpose
    });

    if (requestId !== refreshRequestIdRef.current) {
      return;
    }

    if (!result.ok) {
      setMessage(result.message, null);
      return;
    }

    setItems(result.items);
  }

  function onSearch() {
    setMessage(null, null);
    startTransition(() => {
      void refreshItems(searchInput);
    });
  }

  function onSaveTags(mediaId: number) {
    const tags = splitTags(tagDrafts[mediaId] ?? "");
    setMessage(null, null);

    startTransition(() => {
      void (async () => {
        const result = await saveKnowledgeCentreImageTagsForSession({ mediaId, tags });
        if (!result.ok) {
          setMessage(result.message, null);
          return;
        }

        await refreshItems(searchInput);
        setMessage(null, result.message ?? "Image tags saved.");
      })();
    });
  }

  function onDelete(mediaId: number) {
    setMessage(null, null);

    startTransition(() => {
      void (async () => {
        const result = await deleteKnowledgeCentreImageForSession(mediaId);
        if (!result.ok) {
          setMessage(result.message, null);
          return;
        }

        setItems((current) => current.filter((item) => item.mediaId !== mediaId));
        setMessage(null, result.message ?? "Image deleted.");
      })();
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-[#1c4966]">My uploaded images</h3>
            <p className="text-sm text-muted-foreground">
              Search the images you have uploaded to the Knowledge Centre. Search tags by separating
              them with commas.
            </p>
          </div>

          {onAddImageClick ? (
            <Button type="button" onClick={onAddImageClick} disabled={isPending}>
              Add Image
            </Button>
          ) : addImageHref ? (
            <Button asChild type="button" disabled={isPending}>
              <Link href={addImageHref}>Add Image</Link>
            </Button>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-2">
            <Label htmlFor="knowledge-image-search">Search tags</Label>
            <Input
              id="knowledge-image-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="For example maths, gcse, algebra"
              disabled={isPending}
            />
          </div>

          <div className="md:self-end">
            <Button type="button" variant="outline" onClick={onSearch} disabled={isPending}>
              <Search className="h-4 w-4" />
              Search images
            </Button>
          </div>
        </div>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      {isLoading ? (
        <div className="rounded-2xl border border-dashed border-[#d4dce4] bg-white p-6 text-sm text-muted-foreground">
          Loading your uploaded images...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d4dce4] bg-white p-6 text-sm text-muted-foreground">
          No uploaded images matched this search yet.
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const tagDraft = tagDrafts[item.mediaId] ?? item.tags.join(", ");
            const previewCandidates =
              pickerPurpose === "header"
                ? uniquePreviewCandidates([
                    item.cardPreviewUrl,
                    item.headerPreviewUrl,
                    item.previewUrl
                  ])
                : uniquePreviewCandidates([
                    item.previewUrl,
                    item.cardPreviewUrl,
                    item.headerPreviewUrl
                  ]);
            const previewFallbackIndex = previewFallbackIndexByMediaId[item.mediaId] ?? 0;
            const previewUrl = previewCandidates[previewFallbackIndex] ?? null;
            const isSelected = selectedMediaId === item.mediaId;

            return (
              <div
                key={item.mediaId}
                className="overflow-hidden rounded-2xl border border-[#d4dce4] bg-white shadow-sm"
              >
                <div className="aspect-[14/11] bg-[#f8fafc]">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={`Knowledge Centre image ${item.mediaId}`}
                      className="h-full w-full object-cover"
                      onError={() => {
                        setPreviewFallbackIndexByMediaId((current) => ({
                          ...current,
                          [item.mediaId]:
                            (current[item.mediaId] ?? previewFallbackIndex) >=
                            previewCandidates.length - 1
                              ? previewCandidates.length
                              : (current[item.mediaId] ?? previewFallbackIndex) + 1
                        }));
                      }}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted-foreground">
                      No preview is available for this image yet.
                    </div>
                  )}
                </div>

                <div className="space-y-4 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={item.isApproved ? "success" : "warning"}>
                      {item.isApproved ? "Approved" : "Pending review"}
                    </Badge>
                    {item.allowHeader ? <Badge variant="secondary">Header</Badge> : null}
                    {item.allowContent ? <Badge variant="secondary">Content</Badge> : null}
                    {isSelected ? <Badge variant="default">Selected</Badge> : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`image-tags-${item.mediaId}`}>Tags</Label>
                    <Input
                      id={`image-tags-${item.mediaId}`}
                      value={tagDraft}
                      onChange={(event) =>
                        setTagDrafts((current) => ({
                          ...current,
                          [item.mediaId]: event.target.value
                        }))
                      }
                      disabled={isPending}
                    />
                    <p className="text-xs text-muted-foreground">
                      Separate tags with commas, for example: maths, gcse, algebra.
                    </p>
                  </div>

                  {item.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {item.tags.map((tag) => (
                        <span
                          key={`${item.mediaId}-${tag}`}
                          className="rounded-full bg-[#eef4fa] px-3 py-1 text-xs font-medium text-[#1c4966]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    {onSelectImage && pickerTarget ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={isSelected ? "secondary" : "outline"}
                        onClick={() => onSelectImage(item, previewUrl)}
                        disabled={isPending}
                      >
                        {getPickerButtonLabel(pickerTarget, isSelected)}
                      </Button>
                    ) : null}

                    {!onSelectImage && selectionReturnTo && pickerTarget ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={isSelected ? "secondary" : "outline"}
                        onClick={() =>
                          router.push(
                            appendImageSelectionToReturnPath(selectionReturnTo, {
                              pickerTarget,
                              selectedMediaId: item.mediaId
                            })
                          )
                        }
                        disabled={isPending}
                      >
                        {getPickerButtonLabel(pickerTarget, isSelected)}
                      </Button>
                    ) : null}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onSaveTags(item.mediaId)}
                      disabled={isPending}
                    >
                      Save tags
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onDelete(item.mediaId)}
                      disabled={isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
