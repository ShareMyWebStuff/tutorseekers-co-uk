"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type DragEvent } from "react";
import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa";
import { Check, FileImage, Info, Trash2, UploadCloud } from "lucide-react";

import {
  MEDIA_TYPE_LABELS,
  mediaCategory,
  mediaType,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { uploadMediaFile } from "@/components/member/profile/media-upload-client-utils";
import {
  CountrySearchSelect,
  type CountryOption
} from "@/components/member/profile/country-search-select";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

type MediaAuthAddClientProps = {
  mediaCatId: MediaCategoryId;
  title: string;
  description: string;
  dragDropText: string;
  blockedMediaTypeId: MediaTypeId | null;
  countries: CountryOption[];
  viewRoute: string;
  authPhotoPromptText?: string;
};

function formatCurrentDateLabel(date = new Date()): string {
  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);

  return `Tutorseekers ${formattedDate}`;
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

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function MediaAuthAddClient({
  mediaCatId,
  title,
  description,
  dragDropText,
  blockedMediaTypeId,
  countries,
  viewRoute,
  authPhotoPromptText
}: MediaAuthAddClientProps) {
  const typeOptions = useMemo(() => getTypeOptions(mediaCatId), [mediaCatId]);
  const firstAvailableType = useMemo(
    () => typeOptions.find((typeId) => !isTypeBlocked(typeId, blockedMediaTypeId)) ?? null,
    [blockedMediaTypeId, typeOptions]
  );

  const [selectedTypeId, setSelectedTypeId] = useState<MediaTypeId | null>(firstAvailableType);
  const [selectedCountryId, setSelectedCountryId] = useState<string>("0");
  const [passportNumber, setPassportNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [dbsNo, setDbsNo] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputId = `media-auth-upload-${mediaCatId}`;

  const requiresDocumentType =
    mediaCatId === mediaCategory.PROOF_OF_ID || mediaCatId === mediaCategory.PROOF_OF_ADDRESS;
  const requiresIssuingCountry = requiresDocumentType;
  const requiresPassportNumber =
    mediaCatId === mediaCategory.PROOF_OF_ID && selectedTypeId === mediaType.ID_PASSPORT;
  const isProofOfIdentity = mediaCatId === mediaCategory.PROOF_OF_ID;
  const isProofOfAddress = mediaCatId === mediaCategory.PROOF_OF_ADDRESS;
  const isVerificationDocument = isProofOfIdentity || isProofOfAddress;
  const isAuthenticationPhoto = mediaCatId === mediaCategory.AUTH_PHOTO;
  const showTopBackButton = isAuthenticationPhoto || isVerificationDocument;
  const requiresDbsNo = mediaCatId === mediaCategory.DBS;
  const requiresExpiry =
    mediaCatId === mediaCategory.PROOF_OF_ID ||
    mediaCatId === mediaCategory.DBS ||
    (mediaCatId === mediaCategory.PROOF_OF_ADDRESS &&
      selectedTypeId === mediaType.ADDR_DRIVING_LICENCE);

  const canUpload = Boolean(selectedFile) && !isPending;
  const authPhotoPrompt = authPhotoPromptText ?? formatCurrentDateLabel();
  const acceptMimeTypes = isAuthenticationPhoto ? "image/*" : "image/*,application/pdf";
  const proofOfIdentityDocumentLabel =
    selectedTypeId === mediaType.ID_DRIVING_LICENCE ? "driving licence" : "passport";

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

  function handleFilePicked(file: File | null): void {
    setErrorMessage(null);

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf";

    if (isAuthenticationPhoto ? !isImage : !isImage && !isPdf) {
      setErrorMessage(
        isAuthenticationPhoto ? "Please choose an image file." : "Please choose an image or PDF file."
      );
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

    if (requiresPassportNumber) {
      if (passportNumber.trim().length === 0) {
        return "Passport number is required";
      }

      if (!/^[A-Z0-9]{6,10}$/.test(passportNumber)) {
        return "Enter a valid passport number (6-10 letters or numbers, no spaces)";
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
          passportNo: requiresPassportNumber ? passportNumber : null,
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
        {showTopBackButton ? (
          <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
            <Link href={viewRoute}>
              <FaArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </Button>
        ) : null}

        <Card className="border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(8,24,35,0.06)]">
          <CardHeader className="space-y-4">
            <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
            <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground">{description}</p>
            {mediaCatId === mediaCategory.AUTH_PHOTO ? (
              <>
                <div className="rounded-xl border border-[#B7D7F0] bg-[#F0F8FF] p-5 text-[#1c4966]">
                  <div className="flex items-center gap-3">
                    <Info className="h-5 w-5 text-[#2E8AD1]" aria-hidden="true" />
                    <h2 className="text-base font-semibold">Photo requirements</h2>
                  </div>
                  <ul className="mt-3 space-y-2 pl-8 text-sm leading-6 text-muted-foreground">
                    {[
                      "Your face and the handwritten text must be clearly visible",
                      "The photo must be recent and in colour",
                      "Accepted formats: JPG, PNG or PDF (max. 8MB)"
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E8AD1]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="text-base font-semibold text-[#1c4966]">Write this text on paper in the photo</p>
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D9E2EC] bg-[#F8FAFC] px-4 py-3">
                    <span className="text-sm font-medium text-[#1c4966]">{`"${authPhotoPrompt}"`}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => navigator.clipboard?.writeText(authPhotoPrompt)}
                    >
                      Copy
                    </Button>
                  </div>
                </div>
              </>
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
                      const nextTypeId = Number.parseInt(value, 10) as MediaTypeId;
                      setSelectedTypeId(nextTypeId);
                      if (nextTypeId !== mediaType.ID_PASSPORT) {
                        setPassportNumber("");
                      }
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
                  <CountrySearchSelect
                    id="issuingCountry"
                    countries={countries}
                    value={selectedCountryId}
                    onValueChange={(value) => {
                      setErrorMessage(null);
                      setSelectedCountryId(value);
                    }}
                  />
                </div>
              ) : null}

              {requiresPassportNumber ? (
                <div className="space-y-2">
                  <Label htmlFor="passportNumber">Passport Number</Label>
                  <Input
                    id="passportNumber"
                    value={passportNumber}
                    maxLength={10}
                    autoComplete="off"
                    placeholder="Enter passport number"
                    onChange={(event) => {
                      setErrorMessage(null);
                      setPassportNumber(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                    }}
                    aria-describedby="passportNumber-help"
                  />
                  <p id="passportNumber-help" className="text-xs text-muted-foreground">
                    Enter the passport number exactly as shown on your document
                  </p>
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

            {isVerificationDocument ? (
              <div className="rounded-xl border border-[#B7D7F0] bg-[#F0F8FF] p-5 text-[#1c4966]">
                <div className="flex items-center gap-3">
                  <Info className="h-5 w-5 text-[#0F7990]" aria-hidden="true" />
                  <h2 className="text-base font-semibold">Image requirements</h2>
                </div>
                <ul className="mt-3 space-y-2 pl-8 text-sm leading-6 text-muted-foreground">
                  {(isProofOfAddress
                    ? [
                        "The document must be recent (issued within the last 3 months)",
                        "All four corners must be visible",
                        "All details must be clear and easy to read",
                        "We accept JPG, PNG or PDF files (max. 8MB)"
                      ]
                    : [
                        `Upload a clear, full image of your ${proofOfIdentityDocumentLabel}${
                          selectedTypeId === mediaType.ID_PASSPORT ? " (photo page)" : ""
                        }`,
                        "All details must be visible and easy to read",
                        "Accepted formats: JPG, PNG or PDF (max. 8MB)"
                      ]).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E8AD1]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {previewUrl && !isVerificationDocument ? (
              <div className="space-y-2 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4">
                <h2 className="text-sm font-semibold text-[#1c4966]">Preview</h2>
                <img
                  src={previewUrl}
                  alt="Selected upload preview"
                  className="max-h-[420px] w-full rounded-md border border-[#d4dce4] bg-white object-contain"
                />
              </div>
            ) : null}

            {isVerificationDocument ? (
              <div className="space-y-3">
                <h2 className="text-base font-semibold text-[#1c4966]">Your uploaded document</h2>
                <div className="rounded-xl border border-[#D9E2EC] bg-white p-3">
                  {selectedFile ? (
                    <div className="grid gap-4 md:grid-cols-[160px_minmax(0,1fr)_auto_auto] md:items-center">
                      <div className="overflow-hidden rounded-lg border border-[#D9E2EC] bg-[#F8FAFC]">
                        {previewUrl && selectedFile.type.startsWith("image/") ? (
                          <img
                            src={previewUrl}
                            alt="Selected upload preview"
                            className="h-28 w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-28 items-center justify-center text-[#0F7990]">
                            <FileImage className="h-10 w-10" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F7990]">
                          <FileImage className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#1c4966]">{selectedFile.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatFileSize(selectedFile.size)} - Uploaded just now
                          </p>
                        </div>
                      </div>
                      <span className="w-fit rounded-full bg-[#D7F0EA] px-4 py-2 text-xs font-semibold text-[#0F766E]">
                        Ready for review
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Remove selected document"
                        onClick={() => handleFilePicked(null)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  ) : (
                    <p className="rounded-lg border border-dashed border-[#D9E2EC] p-4 text-sm text-muted-foreground">
                      No document selected yet.
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            {isAuthenticationPhoto ? <h2 className="text-base font-semibold text-[#1c4966]">Your uploaded photo</h2> : null}

            <div className={
              isVerificationDocument
                ? "space-y-3"
                : isAuthenticationPhoto
                  ? "space-y-3 rounded-xl border border-[#D9E2EC] bg-white p-4"
                  : "space-y-3 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-4"
            }>
              <label
                htmlFor={inputId}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                className={`flex min-h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center text-sm transition-colors ${
                  dropActive
                    ? "border-[#1c4966] bg-[#e7f0f8] text-[#1c4966]"
                    : "border-[#c8d6e2] bg-white text-muted-foreground"
                }`}
              >
                <span className="flex flex-col items-center gap-2">
                  <UploadCloud className="h-8 w-8 text-[#9AAFC1]" aria-hidden="true" />
                  <span>
                    {isAuthenticationPhoto
                      ? "Drag and drop an image here, or click to choose a file"
                      : isVerificationDocument
                      ? "Drag and drop a new file here, or click to choose a file"
                      : dragDropText}
                  </span>
                  {isVerificationDocument || isAuthenticationPhoto ? (
                    <span className="text-xs">Up to 1 image, max 8MB</span>
                  ) : null}
                </span>
              </label>
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                className="hidden"
                accept={acceptMimeTypes}
                onChange={(event) => handleFilePicked(event.target.files?.[0] ?? null)}
              />
              {isAuthenticationPhoto ? (
                <p className="text-xs leading-5 text-muted-foreground">
                  Make sure your face and the handwritten text are clear and easy to read.
                </p>
              ) : null}
            </div>

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {isVerificationDocument ? (
                <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#0F766E]">
                  <Link href={viewRoute}>Back</Link>
                </Button>
              ) : (
                <span aria-hidden="true" />
              )}
              <Button
                type="button"
                className="w-full sm:w-auto"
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
