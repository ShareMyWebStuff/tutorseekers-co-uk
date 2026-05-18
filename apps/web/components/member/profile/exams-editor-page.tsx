"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { FaArrowLeft, FaPlus, FaTrash } from "react-icons/fa";
import {
  ArrowRight,
  CheckCircle2,
  CloudUpload,
  HelpCircle,
  Info,
  LockKeyhole
} from "lucide-react";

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

const MAX_CERTIFICATE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_CERTIFICATE_TYPES = new Set(["image/jpeg", "image/png", "application/pdf"]);
const LEVEL_OPTIONS = [
  "GCSE",
  "O-Level",
  "CSE",
  "A-Level",
  "AS-Level",
  "T Level",
  "BTEC",
  "NVQ",
  "VRQ",
  "Functional Skills",
  "Entry Level",
  "Level 1",
  "Level 2",
  "Level 3",
  "Level 4",
  "Level 5",
  "Level 6",
  "Level 7",
  "Level 8",
  "Certificate",
  "Diploma",
  "HNC",
  "HND",
  "CertHE",
  "DipHE",
  "Foundation Degree",
  "Degree",
  "Bachelor's Degree",
  "Master's Degree",
  "Doctorate",
  "PGCE",
  "QTS",
  "IB Diploma",
  "Access to HE",
  "Scottish National 5",
  "Scottish Higher",
  "Advanced Higher",
  "Apprenticeship",
  "Other"
];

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
  returnTo?: string | null;
};

type FormStep = 1 | 2 | 3;

export function ExamsEditorPage({ userId, initialData, returnTo }: ExamsEditorPageProps) {
  const router = useRouter();
  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const backRoute = returnTo ?? profileRoute;
  const backLabel =
    returnTo === "/member/profile-visits/profile-tips" ? "Back to Profile Tips" : "Back to Profile";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<FormStep>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFilePreview, setSelectedFilePreview] = useState<string | null>(null);
  const [uploadedMediaId, setUploadedMediaId] = useState<number | null>(initialData.mediaId);
  const [uploadedPreviewUrl] = useState<string | null>(initialData.previewUrl);
  const [qualificationName, setQualificationName] = useState("");
  const [institute, setInstitute] = useState(initialData.institute);
  const [level, setLevel] = useState(initialData.level);
  const [isLevelOptionsOpen, setIsLevelOptionsOpen] = useState(false);
  const [levelOptionsPosition, setLevelOptionsPosition] = useState<{
    left: number;
    top: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [certificateYear, setCertificateYear] = useState(initialData.certificateYear);
  const [isYearOptionsOpen, setIsYearOptionsOpen] = useState(false);
  const [yearOptionsPosition, setYearOptionsPosition] = useState<{
    left: number;
    top: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [exams, setExams] = useState<QualificationExamDraft[]>(
    initialData.exams.length > 0 ? initialData.exams : [{ examId: null, subject: "", grade: "" }]
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);
  const previewUrl = selectedFilePreview ?? uploadedPreviewUrl;
  const selectedFileLabel = selectedFile?.name ?? (uploadedMediaId ? "Certificate uploaded" : null);
  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 61 }, (_, index) => String(currentYear - index));
  }, []);
  const filteredLevelOptions = useMemo(() => {
    const searchValue = level.trim().toLowerCase();

    if (!searchValue) {
      return LEVEL_OPTIONS;
    }

    return LEVEL_OPTIONS.filter((option) => option.toLowerCase().includes(searchValue));
  }, [level]);
  const filteredYearOptions = useMemo(() => {
    const searchValue = certificateYear.trim();

    if (!searchValue) {
      return yearOptions;
    }

    return yearOptions.filter((year) => year.includes(searchValue));
  }, [certificateYear, yearOptions]);
  const getOptionsPosition = useCallback((inputId: string) => {
    if (typeof window === "undefined") {
      return null;
    }

    const input = document.getElementById(inputId);

    if (!input) {
      return null;
    }

    const rect = input.getBoundingClientRect();
    const maxVisibleHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openAbove = spaceBelow < 160 && spaceAbove > spaceBelow;
    const availableHeight = openAbove ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(maxVisibleHeight, availableHeight));

    return {
      left: rect.left,
      top: openAbove ? Math.max(8, rect.top - maxHeight - 4) : rect.bottom + 4,
      width: rect.width,
      maxHeight
    };
  }, []);
  const updateLevelOptionsPosition = useCallback(() => {
    setLevelOptionsPosition(getOptionsPosition("qualification-level"));
  }, [getOptionsPosition]);
  const updateYearOptionsPosition = useCallback(() => {
    setYearOptionsPosition(getOptionsPosition("qualification-year"));
  }, [getOptionsPosition]);

  const closeOptions = useCallback(() => {
    setIsLevelOptionsOpen(false);
    setIsYearOptionsOpen(false);
  }, []);

  const openLevelOptions = useCallback(() => {
    updateLevelOptionsPosition();
    setIsYearOptionsOpen(false);
    setIsLevelOptionsOpen(true);
  }, [updateLevelOptionsPosition]);
  const openYearOptions = useCallback(() => {
    updateYearOptionsPosition();
    setIsLevelOptionsOpen(false);
    setIsYearOptionsOpen(true);
  }, [updateYearOptionsPosition]);

  const levelOptionsDropdown =
    isLevelOptionsOpen && levelOptionsPosition && typeof document !== "undefined"
      ? createPortal(
          <div
            id="qualification-level-options"
            role="listbox"
            className="fixed z-[1000] overflow-y-auto rounded-md border border-[#C8D6E2] bg-white py-1 shadow-lg"
            style={{
              left: levelOptionsPosition.left,
              top: levelOptionsPosition.top,
              width: levelOptionsPosition.width,
              maxHeight: levelOptionsPosition.maxHeight
            }}
          >
            {filteredLevelOptions.length > 0 ? (
              filteredLevelOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={level === option}
                  className="flex h-10 w-full items-center px-3 text-left text-sm text-[#102F45] hover:bg-[#E6F4F1] focus:bg-[#E6F4F1] focus:outline-none"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setLevel(option);
                    setIsLevelOptionsOpen(false);
                  }}
                >
                  {option}
                </button>
              ))
            ) : (
              <p className="px-3 py-2 text-sm text-[#52677A]">
                No matching level. You can enter a custom level.
              </p>
            )}
          </div>,
          document.body
        )
      : null;
  const yearOptionsDropdown =
    isYearOptionsOpen && yearOptionsPosition && typeof document !== "undefined"
      ? createPortal(
          <div
            id="qualification-year-options"
            role="listbox"
            className="fixed z-[1000] overflow-y-auto rounded-md border border-[#C8D6E2] bg-white py-1 shadow-lg"
            style={{
              left: yearOptionsPosition.left,
              top: yearOptionsPosition.top,
              width: yearOptionsPosition.width,
              maxHeight: yearOptionsPosition.maxHeight
            }}
          >
            {filteredYearOptions.length > 0 ? (
              filteredYearOptions.map((year) => (
                <button
                  key={year}
                  type="button"
                  role="option"
                  aria-selected={certificateYear === year}
                  className="flex h-10 w-full items-center px-3 text-left text-sm text-[#102F45] hover:bg-[#E6F4F1] focus:bg-[#E6F4F1] focus:outline-none"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setCertificateYear(year);
                    setIsYearOptionsOpen(false);
                  }}
                >
                  {year}
                </button>
              ))
            ) : (
              <p className="px-3 py-2 text-sm text-[#52677A]">
                No matching year. Enter a four-digit year.
              </p>
            )}
          </div>,
          document.body
        )
      : null;

  useEffect(() => {
    if (!selectedFilePreview) {
      return;
    }

    return () => {
      URL.revokeObjectURL(selectedFilePreview);
    };
  }, [selectedFilePreview]);

  useEffect(() => {
    if (!isLevelOptionsOpen && !isYearOptionsOpen) {
      return;
    }

    function updateOpenOptionsPosition() {
      if (isLevelOptionsOpen) {
        updateLevelOptionsPosition();
      }

      if (isYearOptionsOpen) {
        updateYearOptionsPosition();
      }
    }

    window.addEventListener("resize", updateOpenOptionsPosition);
    window.addEventListener("scroll", updateOpenOptionsPosition, true);

    return () => {
      window.removeEventListener("resize", updateOpenOptionsPosition);
      window.removeEventListener("scroll", updateOpenOptionsPosition, true);
    };
  }, [isLevelOptionsOpen, isYearOptionsOpen, updateLevelOptionsPosition, updateYearOptionsPosition]);

  function onFilePicked(file: File | null): void {
    setErrorMessage(null);

    if (!file) {
      setSelectedFile(null);
      setSelectedFilePreview(null);
      return;
    }

    const suffix = getFileSuffix(file.name);
    const isAcceptedSuffix = ["jpg", "jpeg", "png", "pdf"].includes(suffix);
    const isAcceptedType = ACCEPTED_CERTIFICATE_TYPES.has(file.type);

    if (!isAcceptedSuffix || !isAcceptedType) {
      setErrorMessage("Accepted file types are JPG, PNG or PDF.");
      return;
    }

    if (file.size > MAX_CERTIFICATE_BYTES) {
      setErrorMessage("File is too large. Maximum size is 10MB.");
      return;
    }

    if (selectedFilePreview) {
      URL.revokeObjectURL(selectedFilePreview);
    }

    setSelectedFile(file);
    setSelectedFilePreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>): void {
    event.preventDefault();
    setIsDropActive(false);
    onFilePicked(event.dataTransfer.files?.[0] ?? null);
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

    if (!yearOptions.includes(yearValue)) {
      return "Year awarded must be this year or one of the previous 60 years.";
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

      router.push(backRoute);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save qualification.");
    } finally {
      setIsSaving(false);
    }
  }

  function onBackClick(): void {
    if (step === 1) {
      router.push(backRoute);
      return;
    }

    setErrorMessage(null);
    setStep((current) => (current === 3 ? 2 : 1));
  }

  return (
    <>
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button
          type="button"
          variant="outline"
          className="border-[#c8d6e2] bg-white text-[#0F9F8F]"
          onClick={onBackClick}
        >
          <FaArrowLeft className="h-4 w-4" />
          {backLabel}
        </Button>

        <Card className="w-full overflow-hidden border-[#d4dce4] bg-card shadow-sm">
          <CardHeader className="space-y-6 border-b border-[#dfe7ef] px-6 py-8 md:px-8">
            <div className="space-y-2">
              <CardTitle className="text-3xl font-semibold text-[#102F45] md:text-4xl">
                Qualifications
              </CardTitle>
              <p className="text-sm text-[#31536A]">
                Add your qualifications so families can see what you have studied and achieved.
              </p>
            </div>

            <div className="mx-auto flex w-full max-w-3xl text-center">
              {[
                ["1", "Certificate upload"],
                ["2", "Qualification details"],
                ["3", "Subjects"]
              ].map(([number, label], index) => {
                const stepNumber = Number(number);

                return (
                  <div key={number} className="relative flex flex-1 flex-col items-center gap-2">
                    {index < 2 ? (
                      <span
                        className={`absolute left-[calc(50%+18px)] right-[calc(-50%+18px)] top-[18px] h-0.5 ${
                          stepNumber < step ? "bg-[#0F9F8F]" : "bg-[#B7C7D6]"
                        }`}
                        aria-hidden="true"
                      />
                    ) : null}
                    <span
                      className={
                        stepNumber <= step
                          ? "relative z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#0F9F8F] text-sm font-semibold text-white"
                          : "relative z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#B7C7D6] bg-white text-sm font-semibold text-[#31536A]"
                      }
                    >
                      {stepNumber < step ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : number}
                    </span>
                    <span className="text-xs font-semibold text-[#31536A]">{label}</span>
                  </div>
                );
              })}
            </div>

            {initialData.comment ? (
              <Alert variant="destructive">
                <AlertDescription>{initialData.comment}</AlertDescription>
              </Alert>
            ) : null}
          </CardHeader>

          <CardContent className="grid gap-6 p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_250px]">
            <div className="space-y-6">
              {step === 1 ? (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold text-[#102F45]">
                      Step 1 of 3: Certificate upload
                    </h2>
                    <p className="text-sm text-[#31536A]">
                      Upload proof of your qualification. This can be a certificate, transcript or confirmation letter.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 rounded-lg border border-[#C8D6E2] bg-[#F8FAFC] p-4 text-sm text-[#31536A]">
                    <Info className="h-5 w-5 shrink-0 text-[#1C8AD9]" aria-hidden="true" />
                    Accepted formats: JPG, PNG or PDF. Maximum file size: 10MB.
                  </div>

                  <label
                    htmlFor="qualification-certificate-file"
                    onDrop={onDrop}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDropActive(true);
                    }}
                    onDragLeave={(event) => {
                      event.preventDefault();
                      setIsDropActive(false);
                    }}
                    className={`flex min-h-[156px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center transition ${
                      isDropActive
                        ? "border-[#0F9F8F] bg-[#E6F4F1]"
                        : "border-[#0F9F8F] bg-white"
                    }`}
                  >
                    <CloudUpload className="h-14 w-14 text-[#0F9F8F]" aria-hidden="true" />
                    <span className="mt-3 text-lg font-semibold text-[#102F45]">
                      Drag and drop your file here
                    </span>
                    <span className="mt-1 text-sm text-[#52677A]">or</span>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 min-w-44 border-[#0F9F8F] bg-white text-[#0F766E]"
                      onClick={(event) => {
                        event.preventDefault();
                        fileInputRef.current?.click();
                      }}
                    >
                      Choose file
                    </Button>
                    <span className="mt-2 text-xs text-[#52677A]">JPG, PNG or PDF up to 10MB</span>
                    {selectedFileLabel ? (
                      <span className="mt-3 rounded-full bg-[#E6F4F1] px-3 py-1 text-xs font-semibold text-[#0F766E]">
                        {selectedFileLabel}
                      </span>
                    ) : null}
                  </label>
                  <Input
                    ref={fileInputRef}
                    id="qualification-certificate-file"
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    className="hidden"
                    onChange={(event) => onFilePicked(event.target.files?.[0] ?? null)}
                  />

                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Uploaded certificate preview"
                      className="max-h-[320px] w-full rounded-lg border border-[#d4dce4] bg-white object-contain"
                    />
                  ) : null}

                  <p className="flex items-center gap-3 text-sm font-medium text-[#52677A]">
                    <LockKeyhole className="h-5 w-5 text-[#0F9F8F]" aria-hidden="true" />
                    Your certificate is used for verification purposes and is not shown publicly unless you choose to display it.
                  </p>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-semibold text-[#102F45]">
                      Step 2 of 3: Qualification details
                    </h2>
                    <p className="text-sm text-[#31536A]">
                      Tell us about this qualification.
                    </p>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="qualification-name" className="flex items-center gap-2 text-sm font-semibold text-[#102F45]">
                        Qualification name
                        <Info className="h-4 w-4 text-[#52677A]" aria-hidden="true" />
                      </Label>
                      <Input
                        id="qualification-name"
                        value={qualificationName}
                        onChange={(event) => setQualificationName(event.target.value)}
                        placeholder="e.g. BSc Mathematics, A-Level Physics, GCSE English"
                        className="h-12 border-[#C8D6E2] text-[#102F45]"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="qualification-institute" className="text-sm font-semibold text-[#102F45]">
                        Institute or awarding body
                      </Label>
                      <Input
                        id="qualification-institute"
                        value={institute}
                        onChange={(event) => setInstitute(event.target.value)}
                        placeholder="e.g. University of Manchester, AQA, Edexcel, OCR"
                        className="h-12 border-[#C8D6E2] text-[#102F45]"
                      />
                    </div>

                    <div className="relative space-y-2">
                      <Label htmlFor="qualification-level" className="text-sm font-semibold text-[#102F45]">
                        Level
                      </Label>
                      <Input
                        id="qualification-level"
                        value={level}
                        onChange={(event) => {
                          setLevel(event.target.value);
                          openLevelOptions();
                        }}
                        onFocus={openLevelOptions}
                        onBlur={closeOptions}
                        placeholder="Type or choose a level"
                        className="h-12 border-[#C8D6E2] text-[#102F45]"
                        role="combobox"
                        aria-expanded={isLevelOptionsOpen}
                        aria-controls="qualification-level-options"
                      />
                    </div>

                    <div className="relative space-y-2">
                      <Label htmlFor="qualification-year" className="flex items-center gap-2 text-sm font-semibold text-[#102F45]">
                        Year awarded
                        <Info className="h-4 w-4 text-[#52677A]" aria-hidden="true" />
                      </Label>
                      <Input
                        id="qualification-year"
                        value={certificateYear}
                        onChange={(event) => {
                          setCertificateYear(event.target.value);
                          openYearOptions();
                        }}
                        onFocus={openYearOptions}
                        onBlur={closeOptions}
                        placeholder="Type or choose a year"
                        inputMode="numeric"
                        className="h-12 border-[#C8D6E2] text-[#102F45]"
                        role="combobox"
                        aria-expanded={isYearOptionsOpen}
                        aria-controls="qualification-year-options"
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-2">
                      <h2 className="text-2xl font-semibold text-[#102F45]">Step 3 of 3: Subjects</h2>
                      <p className="text-sm text-[#31536A]">
                        Add the subjects and grades covered by this qualification.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setExams((current) => [...current, { examId: null, subject: "", grade: "" }])
                      }
                    >
                      <FaPlus className="mr-2 h-3 w-3" />
                      Add subject
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {exams.map((exam, index) => (
                      <div
                        key={`exam-row-${index}`}
                        className="grid gap-3 rounded-lg border border-[#d4dce4] bg-[#f8fafc] p-4 md:grid-cols-[1fr_220px_auto]"
                      >
                        <div className="space-y-2">
                          <Label htmlFor={`exam-subject-${index}`}>Subject</Label>
                          <Input
                            id={`exam-subject-${index}`}
                            value={exam.subject}
                            onChange={(event) =>
                              setExams((current) =>
                                current.map((item, rowIndex) =>
                                  rowIndex === index ? { ...item, subject: event.target.value } : item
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
                                  rowIndex === index ? { ...item, grade: event.target.value } : item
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
                              setExams((current) => current.filter((_, rowIndex) => rowIndex !== index))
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

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBackClick}
                  className="h-12 min-w-28 border-[#C8D6E2] bg-white text-[#102F45]"
                >
                  {step === 1 ? "Cancel" : "Back"}
                </Button>

                {step === 1 ? (
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void onUploadCertificate()}
                      disabled={!selectedFile || isUploading}
                      className="h-12 min-w-40 border-[#0F9F8F] bg-white text-[#0F766E]"
                    >
                      {isUploading ? "Uploading..." : uploadedMediaId ? "Replace file" : "Upload file"}
                    </Button>
                    <Button type="button" onClick={goToStepTwo} disabled={!uploadedMediaId} className="h-12 min-w-60">
                      Next: Qualification details
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ) : null}

                {step === 2 ? (
                  <Button type="button" onClick={goToStepThree} className="h-12 min-w-44">
                    Next: Subjects
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                ) : null}

                {step === 3 ? (
                  <Button type="button" onClick={() => void onSave()} disabled={isSaving} className="h-12 min-w-44">
                    {isSaving ? "Saving..." : "Save Qualification"}
                  </Button>
                ) : null}
              </div>
            </div>

            <aside className="rounded-xl border border-[#B7E3DC] bg-[#F1FBF8] p-5 lg:self-start">
              <div className="flex items-center gap-3">
                <HelpCircle className="h-5 w-5 text-[#0F9F8F]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#102F45]">Need help?</h2>
              </div>
              {step === 2 ? (
                <>
                  <p className="mt-4 text-sm leading-6 text-[#31536A]">Not sure what to enter?</p>
                  <p className="mt-2 text-sm leading-6 text-[#31536A]">Here are some examples:</p>
                  <ul className="mt-5 list-disc space-y-4 pl-5 text-sm leading-6 text-[#31536A]">
                    <li>
                      <strong className="text-[#102F45]">Qualification name</strong>
                      <br />
                      BSc Mathematics
                      <br />
                      A-Level Physics
                      <br />
                      GCSE English Language
                    </li>
                    <li>
                      <strong className="text-[#102F45]">Institute or awarding body</strong>
                      <br />
                      University of Bristol
                      <br />
                      AQA, Edexcel, OCR
                    </li>
                    <li>
                      <strong className="text-[#102F45]">Level</strong>
                      <br />
                      Degree, A-Level, GCSE, BTEC, PGCE, etc.
                    </li>
                  </ul>
                  <p className="mt-6 text-sm leading-6 text-[#52677A]">
                    We&apos;ll ask for the subjects in the next step.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-4 text-sm leading-6 text-[#31536A]">
                    If you&apos;re unsure what to upload, any of the following are acceptable:
                  </p>
                  <ul className="mt-5 space-y-3 text-sm font-semibold text-[#31536A]">
                    {["Certificate", "Transcript", "Confirmation letter", "Official document"].map((item) => (
                      <li key={item} className="flex items-center gap-3">
                        <CheckCircle2 className="h-5 w-5 fill-[#0F9F8F] text-white" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-6 text-sm leading-6 text-[#52677A]">
                    We&apos;ll guide you through the next steps.
                  </p>
                </>
              )}
            </aside>
          </CardContent>
        </Card>
      </section>
    </main>
    {levelOptionsDropdown}
    {yearOptionsDropdown}
    </>
  );
}
