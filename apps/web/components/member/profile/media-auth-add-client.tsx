"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type DragEvent } from "react";
import Link from "next/link";

import {
  MEDIA_TYPE_LABELS,
  mediaCategory,
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import {
  membersProfileMediaAuthViewRoute,
  type MemberProfileMediaAuthSegment
} from "@/lib/member/profile-routes";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { uploadMediaFile } from "@/components/member/profile/media-upload-client-utils";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

type CountryOption = {
  countryId: number;
  ctryCode: string;
  country: string;
};

type MediaAuthAddClientProps = {
  memberId: number;
  mediaCatSegment: MemberProfileMediaAuthSegment;
  mediaCatId: MediaCategoryId;
  title: string;
  description: string;
  dragDropText: string;
  blockedMediaTypeId: MediaTypeId | null;
  countries: CountryOption[];
};

function formatCurrentDateLabel(date = new Date()): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `Tutorseekers ${day}/${month}/${year}`;
}

function isFutureIsoDate(value: string): boolean {
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return parsed > today;
}

function getTypeOptions(mediaCatId: MediaCategoryId): MediaTypeId[] {
  if (mediaCatId === mediaCategory.PROOF_OF_ID) {
    return [mediaType.ID_PASSPORT, mediaType.ID_DRIVING_LICENCE];
  }

  if (mediaCatId === mediaCategory.PROOF_OF_ADDRESS) {
    return [
      mediaType.ADDR_DRIVING_LICENCE,
      mediaType.ADDR_COUNCIL_TAX,
      mediaType.ADDR_UTILITY,
      mediaType.ADDR_BANK,
      mediaType.ADDR_CREDIT_CARD,
      mediaType.ADDR_CREDIT_UNION,
      mediaType.ADDR_TENANCY,
      mediaType.ADDR_MORTGAGE,
      mediaType.ADDR_BENEFIT,
      mediaType.ADDR_HMRC_TAX,
      mediaType.ADDR_DWP
    ];
  }

  if (mediaCatId === mediaCategory.DBS) {
    return [mediaType.DBS];
  }

  return [mediaType.AUTH_PHOTO];
}

function isTypeBlocked(optionTypeId: MediaTypeId, blockedTypeId: MediaTypeId | null): boolean {
  if (blockedTypeId === null) {
    return false;
  }
  return optionTypeId === blockedTypeId;
}

export function MediaAuthAddClient({
  memberId,
  mediaCatSegment,
  mediaCatId,
  title,
  description,
  dragDropText,
  blockedMediaTypeId,
  countries
}: MediaAuthAddClientProps) {
  const typeOptions = useMemo(() => getTypeOptions(mediaCatId), [mediaCatId]);
  const firstAvailableType = useMemo(
    () => typeOptions.find((typeId) => !isTypeBlocked(typeId, blockedMediaTypeId)) ?? null,
    [blockedMediaTypeId, typeOptions]
  );

  const [selectedTypeId, setSelectedTypeId] = useState<MediaTypeId | null>(firstAvailableType);
  const [selectedCountryId, setSelectedCountryId] = useState<string>("0");
  const [expiryDate, setExpiryDate] = useState("");
  const [dbsNo, setDbsNo] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputId = `media-auth-upload-${mediaCatSegment}`;
  const viewRoute = membersProfileMediaAuthViewRoute(memberId, mediaCatSegment);

  const requiresDocumentType =
    mediaCatId === mediaCategory.PROOF_OF_ID || mediaCatId === mediaCategory.PROOF_OF_ADDRESS;
  const requiresIssuingCountry = requiresDocumentType;
  const requiresDbsNo = mediaCatId === mediaCategory.DBS;
  const requiresExpiry =
    mediaCatId === mediaCategory.PROOF_OF_ID ||
    mediaCatId === mediaCategory.DBS ||
    (mediaCatId === mediaCategory.PROOF_OF_ADDRESS &&
      selectedTypeId === mediaType.ADDR_DRIVING_LICENCE);

  const canUpload = Boolean(selectedFile) && !isPending;
  const authPhotoPrompt = formatCurrentDateLabel();

  useEffect(() => {
    setSelectedTypeId(firstAvailableType);
  }, [firstAvailableType]);

  useEffect(() => {
    if (!previewUrl) {
      return;
    }

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function onBrowseClick(): void {
    fileInputRef.current?.click();
  }

  function handleFilePicked(file: File | null): void {
    setErrorMessage(null);

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please choose an image file.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMessage("File is too large. Maximum size is 8MB.");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function onDrop(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setDropActive(false);
    handleFilePicked(event.dataTransfer.files?.[0] ?? null);
  }

  function onDragOver(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setDropActive(true);
  }

  function onDragLeave(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setDropActive(false);
  }

  function validateForm(): string | null {
    if (!selectedFile) {
      return "Select a file first.";
    }

    if (!selectedTypeId) {
      return "Select a document type.";
    }

    if (isTypeBlocked(selectedTypeId, blockedMediaTypeId)) {
      return "Driving licence is already used in the other category.";
    }

    if (requiresIssuingCountry) {
      const parsed = Number.parseInt(selectedCountryId, 10);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        return "Issuing country is required.";
      }
    }

    if (requiresDbsNo && !/^\d{12}$/.test(dbsNo)) {
      return "DBS Number must be exactly 12 digits.";
    }

    if (requiresExpiry && !isFutureIsoDate(expiryDate)) {
      return "Expiry date must be a valid future date.";
    }

    return null;
  }

  function onUploadClick(): void {
    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (!selectedFile || !selectedTypeId) {
      setErrorMessage("Select a file first.");
      return;
    }

    setErrorMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await uploadMediaFile({
          file: selectedFile,
          fileName: selectedFile.name,
          contentType: selectedFile.type || "application/octet-stream",
          mediaCatId,
          mediaTypeId: selectedTypeId,
          issCtryId: requiresIssuingCountry ? Number.parseInt(selectedCountryId, 10) : null,
          dbsNo: requiresDbsNo ? dbsNo : null,
          issueExpiryDt: requiresExpiry ? expiryDate : null
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        window.location.assign(viewRoute);
      })();
    });
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Card className="border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-4">
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            <p className="whitespace-pre-line text-sm text-muted-foreground">{description}</p>
            {mediaCatId === mediaCategory.AUTH_PHOTO ? (
              <p className="rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3 text-sm font-medium text-[#1c4966]">
                {`Write this text on paper in the photo: "${authPhotoPrompt}"`}
              </p>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              {requiresDocumentType ? (
                <div className="space-y-2">
                  <Label htmlFor="documentType">Document Type</Label>
                  <Select
                    value={selectedTypeId ? String(selectedTypeId) : ""}
                    onValueChange={(value) => {
                      setErrorMessage(null);
                      setSelectedTypeId(Number.parseInt(value, 10) as MediaTypeId);
                    }}
                  >
                    <SelectTrigger id="documentType">
                      <SelectValue placeholder="Select document type" />
                    </SelectTrigger>
                    <SelectContent>
                      {typeOptions.map((typeId) => (
                        <SelectItem
                          key={typeId}
                          value={String(typeId)}
                          disabled={isTypeBlocked(typeId, blockedMediaTypeId)}
                        >
                          {MEDIA_TYPE_LABELS[typeId]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {requiresIssuingCountry ? (
                <div className="space-y-2">
                  <Label htmlFor="issuingCountry">Issuing Country</Label>
                  <Select
                    value={selectedCountryId}
                    onValueChange={(value) => {
                      setErrorMessage(null);
                      setSelectedCountryId(value);
                    }}
                  >
                    <SelectTrigger id="issuingCountry">
                      <SelectValue placeholder="Not Selected" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Not Selected</SelectItem>
                      {countries.map((country) => (
                        <SelectItem key={country.countryId} value={String(country.countryId)}>
                          {country.country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {requiresExpiry ? (
                <div className="space-y-2">
                  <Label htmlFor="expiryDate">Expiry Date</Label>
                  <Input
                    id="expiryDate"
                    type="date"
                    value={expiryDate}
                    onChange={(event) => {
                      setErrorMessage(null);
                      setExpiryDate(event.target.value);
                    }}
                  />
                </div>
              ) : null}

              {requiresDbsNo ? (
                <div className="space-y-2">
                  <Label htmlFor="dbsNumber">DBS Number</Label>
                  <Input
                    id="dbsNumber"
                    value={dbsNo}
                    inputMode="numeric"
                    pattern="\\d{12}"
                    maxLength={12}
                    onChange={(event) => {
                      setErrorMessage(null);
                      const value = event.target.value.replace(/\D+/g, "");
                      setDbsNo(value.slice(0, 12));
                    }}
                    placeholder="12 digits"
                  />
                </div>
              ) : null}
            </div>

            {previewUrl ? (
              <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
                <h2 className="text-sm font-semibold text-[#1c4966]">Preview</h2>
                <img
                  src={previewUrl}
                  alt="Selected upload preview"
                  className="max-h-[420px] w-full rounded-md border border-[#d4dce4] bg-white object-contain"
                />
              </div>
            ) : null}

            <div className="space-y-3 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
              <label
                htmlFor={inputId}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                className={`flex min-h-36 cursor-pointer items-center justify-center rounded-md border border-dashed px-4 py-5 text-center text-sm transition-colors ${
                  dropActive
                    ? "border-[#1c4966] bg-[#e7f0f8] text-[#1c4966]"
                    : "border-[#c8d6e2] bg-white text-muted-foreground"
                }`}
              >
                {dragDropText}
              </label>
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(event) => handleFilePicked(event.target.files?.[0] ?? null)}
              />
              <Button type="button" variant="outline" onClick={onBrowseClick}>
                Click or Drag and Drop
              </Button>
            </div>

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <Link href={viewRoute}>Back</Link>
              </Button>
              <Button
                type="button"
                className="w-full sm:ml-auto sm:w-auto"
                onClick={onUploadClick}
                disabled={!canUpload}
              >
                Upload
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
