"use client";

import { useRef, useState, useTransition, type DragEvent } from "react";
import Link from "next/link";
import { FaArrowLeft } from "react-icons/fa";
import { Check, FileImage, Info, Trash2, UploadCloud } from "lucide-react";

import { dbsCertificateRequestUpload } from "@/lib/member/dbs-certificate-actions";
import { validateDbsCertificateInput } from "@/lib/member/dbs-certificate-utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getFileSuffix } from "@/components/member/profile/media-upload-client-utils";

type DbsCertificateUploadClientProps = {
  viewRoute: string;
};

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);

function formatDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getYesterdayDateInputValue(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return formatDateInputValue(yesterday);
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function validateFile(file: File): string | null {
  const suffix = getFileSuffix(file.name);
  if (!["pdf", "jpg", "jpeg", "png"].includes(suffix) || !ACCEPTED_TYPES.has(file.type)) {
    return "Accepted file types are PDF, JPG, JPEG and PNG.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "Each DBS file must be 8MB or smaller.";
  }
  return null;
}

export function DbsCertificateUploadClient({ viewRoute }: DbsCertificateUploadClientProps) {
  const [dbsNumber, setDbsNumber] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dropActive, setDropActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestIssueDate = getYesterdayDateInputValue();

  function addFiles(nextFiles: FileList | File[]): void {
    setErrorMessage(null);
    const incoming = Array.from(nextFiles);
    for (const file of incoming) {
      const error = validateFile(file);
      if (error) {
        setErrorMessage(error);
        return;
      }
    }

    setFiles((current) => [...current, ...incoming]);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setDropActive(false);
    addFiles(event.dataTransfer.files);
  }

  function onUploadClick(): void {
    const validationError = validateDbsCertificateInput({
      dbsNumber,
      issueDate: issueDate || null,
      fileCount: files.length
    });
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    startTransition(() => {
      void (async () => {
        const request = await dbsCertificateRequestUpload({
          dbsNumber,
          issueDate: issueDate || null,
          files: files.map((file) => ({
            fileName: file.name,
            fileSuffix: getFileSuffix(file.name),
            contentType: file.type || "application/octet-stream",
            fileSize: file.size
          }))
        });

        if (!request.ok) {
          setErrorMessage(request.message);
          return;
        }

        for (const [index, upload] of request.files.entries()) {
          const file = files[index];
          if (!file) {
            continue;
          }
          const response = await fetch(upload.uploadUrl, {
            method: "PUT",
            headers: {
              "Content-Type": file.type || "application/octet-stream"
            },
            body: file
          });
          if (!response.ok) {
            setErrorMessage("Upload failed. Please try again.");
            return;
          }
        }

        window.location.assign(viewRoute);
      })();
    });
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={viewRoute}>
            <FaArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>

        <Card className="border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(8,24,35,0.06)]">
          <CardHeader className="space-y-4">
            <CardTitle className="text-2xl text-[#1c4966]">Upload DBS Certificate</CardTitle>
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
              Enter your DBS certificate details and upload all pages of your DBS certificate so we
              can review it.
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="dbsNumber">DBS Number</Label>
                <Input
                  id="dbsNumber"
                  value={dbsNumber}
                  inputMode="numeric"
                  maxLength={12}
                  placeholder="12 digits"
                  onChange={(event) => {
                    setErrorMessage(null);
                    setDbsNumber(event.target.value.replace(/\D+/g, "").slice(0, 12));
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="issueDate">Issue Date</Label>
                <Input
                  id="issueDate"
                  type="date"
                  value={issueDate}
                  max={latestIssueDate}
                  onChange={(event) => {
                    setErrorMessage(null);
                    setIssueDate(event.target.value);
                  }}
                />
              </div>

            </div>

            <div className="rounded-xl border border-[#B7D7F0] bg-[#F0F8FF] p-5 text-[#1c4966]">
              <div className="flex items-center gap-3">
                <Info className="h-5 w-5 text-[#0F7990]" aria-hidden="true" />
                <h2 className="text-base font-semibold">File requirements</h2>
              </div>
              <ul className="mt-3 space-y-2 pl-8 text-sm leading-6 text-muted-foreground">
                {[
                  "Upload one PDF, or upload multiple image files if your certificate has separate pages",
                  "All pages must be clear and easy to read",
                  "Accepted formats: PDF, JPG, JPEG or PNG (max. 8MB each)"
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E8AD1]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-base font-semibold text-[#1c4966]">Your DBS certificate files</h2>
              <div className="rounded-xl border border-[#D9E2EC] bg-white p-3">
                {files.length > 0 ? (
                  <div className="divide-y divide-[#D9E2EC]">
                    {files.map((file, index) => (
                      <div key={`${file.name}-${file.size}-${index}`} className="flex items-center gap-4 py-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F7990]">
                          <FileImage className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#1c4966]">{file.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatFileSize(file.size)} - Ready for review
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`Remove ${file.name}`}
                          onClick={() =>
                            setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))
                          }
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-[#D9E2EC] p-4 text-sm text-muted-foreground">
                    No DBS certificate files selected yet.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <label
                htmlFor="dbs-certificate-files"
                onDrop={onDrop}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDropActive(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setDropActive(false);
                }}
                className={`flex min-h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center text-sm transition-colors ${
                  dropActive
                    ? "border-[#1c4966] bg-[#e7f0f8] text-[#1c4966]"
                    : "border-[#c8d6e2] bg-white text-muted-foreground"
                }`}
              >
                <span className="flex flex-col items-center gap-2">
                  <UploadCloud className="h-8 w-8 text-[#9AAFC1]" aria-hidden="true" />
                  <span>Drag and drop files here, or click to choose files</span>
                  <span className="text-xs">One PDF or multiple images, max 8MB each</span>
                </span>
              </label>
              <input
                ref={fileInputRef}
                id="dbs-certificate-files"
                type="file"
                multiple
                className="hidden"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(event) => addFiles(event.target.files ?? [])}
              />
            </div>

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
              <Button type="button" onClick={onUploadClick} disabled={isPending}>
                Upload
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
