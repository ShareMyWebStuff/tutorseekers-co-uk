"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft, FaPlus, FaTrash } from "react-icons/fa";

import { mediaRequestUpload } from "@/lib/member/media-actions";
import { mediaCategory, mediaType } from "@/lib/member/media-constants";
import { saveQualificationForSession } from "@/lib/member/qualification-actions";
import { memberProfileRoute } from "@/lib/member/profile-routes";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getFileSuffix } from "@/components/member/profile/media-upload-client-utils";

const MAX_CERTIFICATE_BYTES = 8 * 1024 * 1024;

type QualificationExamDraft = {
  examId: number | null;
  subject: string;
  grade: string;
};

export type ExamsEditorInitialData = {
  certificateId: number | null;
  mediaId: number | null;
  previewUrl: string | null;
  institute: string;
  level: string;
  certificateYear: string;
  comment: string | null;
  exams: QualificationExamDraft[];
};

type ExamsEditorPageProps = {
  userId: number;
  initialData: ExamsEditorInitialData;
};

type FormStep = 1 | 2 | 3;

export function ExamsEditorPage({ userId, initialData }: ExamsEditorPageProps) {
  const router = useRouter();
  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);

  const [step, setStep] = useState<FormStep>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFilePreview, setSelectedFilePreview] = useState<string | null>(null);
  const [uploadedMediaId, setUploadedMediaId] = useState<number | null>(initialData.mediaId);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(initialData.previewUrl);
  const [institute, setInstitute] = useState(initialData.institute);
  const [level, setLevel] = useState(initialData.level);
  const [certificateYear, setCertificateYear] = useState(initialData.certificateYear);
  const [exams, setExams] = useState<QualificationExamDraft[]>(
    initialData.exams.length > 0 ? initialData.exams : [{ examId: null, subject: "", grade: "" }]
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const previewUrl = selectedFilePreview ?? uploadedPreviewUrl;

  useEffect(() => {
    if (!selectedFilePreview) {
      return;
    }

    return () => {
      URL.revokeObjectURL(selectedFilePreview);
    };
  }, [selectedFilePreview]);

  function onFilePicked(file: File | null): void {
    setErrorMessage(null);

    if (!file) {
      setSelectedFile(null);
      setSelectedFilePreview(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please choose an image file.");
      return;
    }

    if (file.size > MAX_CERTIFICATE_BYTES) {
      setErrorMessage("File is too large. Maximum size is 8MB.");
      return;
    }

    if (selectedFilePreview) {
      URL.revokeObjectURL(selectedFilePreview);
    }

    setSelectedFile(file);
    setSelectedFilePreview(URL.createObjectURL(file));
  }

  async function onUploadCertificate(): Promise<void> {
    if (!selectedFile) {
      setErrorMessage("Select a certificate image first.");
      return;
    }

    setErrorMessage(null);
    setIsUploading(true);

    try {
      const request = await mediaRequestUpload({
        mediaCatId: mediaCategory.EXAM_CERTIFICATE,
        mediaTypeId: mediaType.EXAM_CERTIFICATE,
        fileSuffix: getFileSuffix(selectedFile.name),
        contentType: selectedFile.type || "application/octet-stream"
      });

      if (!request.ok) {
        setErrorMessage(request.message);
        return;
      }

      const uploadResponse = await fetch(request.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": selectedFile.type || "application/octet-stream"
        },
        body: selectedFile
      });

      if (!uploadResponse.ok) {
        setErrorMessage("Upload failed. Please try again.");
        return;
      }

      setUploadedMediaId(request.mediaId);
      setSelectedFile(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  }

  function validateStepTwo(): string | null {
    const instituteValue = institute.trim();
    const levelValue = level.trim();
    const yearValue = certificateYear.trim();

    if (instituteValue.length < 4 || instituteValue.length > 100) {
      return "Institute must be between 4 and 100 characters.";
    }

    if (levelValue.length < 2 || levelValue.length > 25) {
      return "Level must be between 2 and 25 characters.";
    }

    if (!/^\d{4}$/.test(yearValue)) {
      return "Certificate year is required.";
    }

    return null;
  }

  function validateStepThree(): string | null {
    if (exams.length === 0) {
      return "At least one exam is required.";
    }

    for (const exam of exams) {
      if (exam.subject.trim().length === 0 || exam.grade.trim().length === 0) {
        return "Each exam must include subject and grade.";
      }
    }

    return null;
  }

  function goToStepTwo(): void {
    if (!uploadedMediaId) {
      setErrorMessage("Upload a certificate before continuing.");
      return;
    }

    setErrorMessage(null);
    setStep(2);
  }

  function goToStepThree(): void {
    const validationError = validateStepTwo();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    setStep(3);
  }

  async function onSave(): Promise<void> {
    const stepTwoError = validateStepTwo();
    if (stepTwoError) {
      setErrorMessage(stepTwoError);
      return;
    }

    const stepThreeError = validateStepThree();
    if (stepThreeError) {
      setErrorMessage(stepThreeError);
      return;
    }

    if (!uploadedMediaId) {
      setErrorMessage("Upload a certificate before saving.");
      return;
    }

    setErrorMessage(null);
    setIsSaving(true);

    try {
      const result = await saveQualificationForSession({
        certificateId: initialData.certificateId ?? undefined,
        mediaId: uploadedMediaId,
        institute: institute.trim(),
        level: level.trim(),
        certificateYear: Number.parseInt(certificateYear, 10),
        exams: exams.map((exam) => ({
          subject: exam.subject.trim(),
          grade: exam.grade.trim()
        }))
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      router.push(profileRoute);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save qualification.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <Card className="mx-auto w-full max-w-[980px] border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-3 border-b border-[#dfe7ef]">
            <CardTitle className="text-2xl text-[#1c4966] md:text-3xl">Qualifications</CardTitle>
            <p className="text-sm text-muted-foreground">
              Step {step} of 3
            </p>
            {initialData.comment ? (
              <Alert variant="destructive">
                <AlertDescription>{initialData.comment}</AlertDescription>
              </Alert>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            {step === 1 ? (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-[#1c4966]">1. Certificate Upload</h2>
                <p className="text-sm text-muted-foreground">
                  Upload your qualification certificate image before continuing.
                </p>

                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Uploaded certificate preview"
                    className="max-h-[420px] w-full rounded-md border border-[#d4dce4] bg-white object-contain"
                  />
                ) : null}

                <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(event) => onFilePicked(event.target.files?.[0] ?? null)}
                  />
                  <Button
                    type="button"
                    onClick={() => void onUploadCertificate()}
                    disabled={!selectedFile || isUploading}
                  >
                    {isUploading ? "Uploading..." : "Upload Certificate"}
                  </Button>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-[#1c4966]">2. Certificate Details</h2>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="qualification-institute">Institute</Label>
                    <Input
                      id="qualification-institute"
                      value={institute}
                      onChange={(event) => setInstitute(event.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="qualification-year">Certificate Year</Label>
                    <Input
                      id="qualification-year"
                      inputMode="numeric"
                      placeholder="YYYY"
                      value={certificateYear}
                      onChange={(event) => setCertificateYear(event.target.value)}
                    />
                  </div>

                  <div className="space-y-2 md:col-span-3">
                    <Label htmlFor="qualification-level">Level</Label>
                    <Input
                      id="qualification-level"
                      value={level}
                      onChange={(event) => setLevel(event.target.value)}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-[#1c4966]">3. Exams Passed</h2>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setExams((current) => [...current, { examId: null, subject: "", grade: "" }])
                    }
                  >
                    <FaPlus className="mr-2 h-3 w-3" />
                    Add Exam
                  </Button>
                </div>

                <div className="space-y-3">
                  {exams.map((exam, index) => (
                    <div
                      key={`exam-row-${index}`}
                      className="grid gap-3 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3 md:grid-cols-[1fr_220px_auto]"
                    >
                      <div className="space-y-2">
                        <Label htmlFor={`exam-subject-${index}`}>Subject</Label>
                        <Input
                          id={`exam-subject-${index}`}
                          value={exam.subject}
                          onChange={(event) =>
                            setExams((current) =>
                              current.map((item, rowIndex) =>
                                rowIndex === index
                                  ? { ...item, subject: event.target.value }
                                  : item
                              )
                            )
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`exam-grade-${index}`}>Grade</Label>
                        <Input
                          id={`exam-grade-${index}`}
                          value={exam.grade}
                          onChange={(event) =>
                            setExams((current) =>
                              current.map((item, rowIndex) =>
                                rowIndex === index
                                  ? { ...item, grade: event.target.value }
                                  : item
                              )
                            )
                          }
                        />
                      </div>

                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            setExams((current) =>
                              current.filter((_, rowIndex) => rowIndex !== index)
                            )
                          }
                          disabled={exams.length <= 1}
                        >
                          <FaTrash className="mr-2 h-3 w-3" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dfe7ef] pt-4">
              <Button
                type="button"
                variant="outline"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={() => {
                  if (step === 1) {
                    router.push(profileRoute);
                    return;
                  }

                  setErrorMessage(null);
                  setStep((current) => (current === 3 ? 2 : 1));
                }}
              >
                <FaArrowLeft className="h-4 w-4" />
                Back
              </Button>

              {step === 1 ? (
                <Button type="button" onClick={goToStepTwo} disabled={!uploadedMediaId}>
                  Next
                </Button>
              ) : null}

              {step === 2 ? (
                <Button type="button" onClick={goToStepThree}>
                  Next
                </Button>
              ) : null}

              {step === 3 ? (
                <Button type="button" onClick={() => void onSave()} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Qualification"}
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
