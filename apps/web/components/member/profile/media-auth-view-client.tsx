"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft, FaCheckCircle, FaTrash } from "react-icons/fa";
import {
  Building2,
  CarFront,
  Check,
  CheckCircle2,
  CreditCard,
  Droplet,
  FileText,
  Home,
  IdCard,
  Info,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  UploadCloud
} from "lucide-react";

import { mediaAuthDelete, mediaAuthGet } from "@/lib/member/media-actions";
import {
  MEDIA_TYPE_LABELS,
  mediaCategory,
  type MediaCategoryId,
  type MediaTypeId
} from "@/lib/member/media-constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

type MediaAuthViewClientProps = {
  title: string;
  description: string;
  mediaCatId: MediaCategoryId;
  slotLimit: number | null;
  initialRows: MediaAuthRecord[];
  addRoute: string;
  backHref?: string;
};

type MediaAuthRecord = {
  mediaId: number;
  userId: number;
  mediaCatId: MediaCategoryId;
  mediaTypeId: MediaTypeId;
  slotNo: number;
  fileSuffix: string;
  issCtryId: number | null;
  dbsNo: string | null;
  issueExpiryDt: string | null;
  status: string;
  verifiedBy: number | null;
  comment: string | null;
  rejectedBy: number | null;
  previewUrl: string | null;
};

function AuthenticationPhotoGuide() {
  const checklist = [
    "Show your face clearly",
    "Include a handwritten note on paper",
    "Include today's date and the text shown in the example",
    "Be well-lit and easy to read"
  ];
  const exampleDate = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date());

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)] lg:items-start">
      <div>
        <CardTitle className="text-2xl text-[#1c4966]">Authentication Photo</CardTitle>
        <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">
          Upload a recent photo of yourself holding a handwritten note with today's date and the
          platform name so we can compare it against your ID documents.
        </p>

        <div className="mt-6">
          <p className="text-sm font-semibold text-[#1c4966]">Your photo should:</p>
          <ul className="mt-4 space-y-3">
            {checklist.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex max-w-md items-start gap-4 rounded-xl bg-[#E6F4F1] p-5 text-[#1c4966]">
          <ShieldCheck className="mt-1 h-7 w-7 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-[#0F766E]">Your privacy is important</p>
            <p className="mt-1 text-sm leading-6 text-[#1c4966]/80">
              This photo is used only for identity verification and is never shared.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#F3F6FA] p-6">
        <p className="text-sm font-semibold text-[#1c4966]">Example photo</p>
        <p className="mt-1 text-xs text-muted-foreground">
          This is an example only. Your photo must be your own.
        </p>
        <div className="relative mt-4 overflow-hidden rounded-xl bg-white">
          <img
            src="/member/authentication-photo-example-blank.png"
            alt="Example authentication photo showing a person holding a TutorSeekers verification note"
            className="h-auto w-full object-cover"
          />
          <div className="absolute left-[33%] top-[61%] flex h-[25%] w-[39%] flex-col items-center justify-center text-center font-['Comic_Sans_MS',cursive] text-[#2F2F35]">
            <span className="text-[clamp(0.95rem,2.2vw,1.55rem)] leading-none">
              TutorSeekers
            </span>
            <span className="mt-[7%] text-[clamp(0.9rem,2vw,1.4rem)] leading-none">
              {exampleDate}
            </span>
            <span className="mt-[6%] text-[clamp(0.85rem,1.8vw,1.25rem)] leading-none">
              Verify my account
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProofOfIdentityGuide() {
  const requirements = [
    "The document must be valid and unexpired",
    "All four corners must be visible",
    "Your name and date of birth must be clearly readable",
    "We accept JPG, PNG or PDF files (max. 10MB)"
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1fr)] lg:items-center">
      <div>
        <CardTitle className="text-2xl text-[#1c4966]">Proof of Identity</CardTitle>
        <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground">
          To keep our community safe and trusted, we need to verify your identity.
        </p>
        <p className="mt-2 max-w-xl text-sm leading-7 text-muted-foreground">
          Please upload a clear, valid document so we can confirm who you are.
        </p>

        <div className="mx-auto mt-10 max-w-md">
          <div className="relative flex min-h-56 items-center justify-center">
            <div className="absolute right-10 top-0 flex h-36 w-28 items-center justify-center rounded-[32px] border-[10px] border-[#D9E2EC] text-[#1FA7A0]">
              <Check className="h-20 w-20 stroke-[3]" aria-hidden="true" />
            </div>
            <div className="absolute left-6 top-10 h-36 w-24 -rotate-6 rounded-lg bg-[#1c4966] p-4 text-white shadow-[0_14px_28px_rgba(8,24,35,0.18)]">
              <p className="text-sm font-semibold uppercase tracking-wide">Passport</p>
              <div className="mt-5 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/45">
                <span className="text-3xl">◎</span>
              </div>
              <div className="mt-6 h-2 w-12 rounded-full bg-white/65" />
            </div>
            <div className="relative mt-16 w-56 rounded-lg border border-[#9AAFC1] bg-white p-4 shadow-[0_14px_28px_rgba(8,24,35,0.14)]">
              <div className="flex gap-4">
                <div className="h-16 w-12 rounded bg-[#D9E2EC]">
                  <div className="mx-auto mt-3 h-6 w-6 rounded-full bg-[#1c4966]/80" />
                  <div className="mx-auto mt-1 h-5 w-8 rounded-t-full bg-[#1c4966]/80" />
                </div>
                <div className="flex-1 space-y-3">
                  <div className="h-2.5 rounded-full bg-[#1c4966]" />
                  <div className="h-2 rounded-full bg-[#B7C7D6]" />
                  <div className="h-2 rounded-full bg-[#B7C7D6]" />
                  <div className="h-2 w-2/3 rounded-full bg-[#B7C7D6]" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-center gap-3 text-sm leading-6 text-muted-foreground">
            <LockKeyhole className="h-4 w-4 shrink-0 text-[#6B7C93]" aria-hidden="true" />
            <span>Your documents are securely stored and will only be used for verification.</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_10px_30px_rgba(8,24,35,0.04)]">
        <h2 className="text-lg font-semibold text-[#1c4966]">What you need to upload</h2>
        <p className="mt-3 text-sm text-muted-foreground">You must upload one of the following:</p>

        <div className="mt-5 space-y-5">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F1] text-[#0F7990]">
              <IdCard className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#1c4966]">Passport</p>
              <p className="text-sm text-muted-foreground">A valid passport (any country)</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8] text-[#1c4966]">
              <CarFront className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#1c4966]">
                Driving licence (if not already used for proof of address)
              </p>
              <p className="text-sm text-muted-foreground">A full or provisional driving licence</p>
            </div>
          </div>
        </div>

        <ul className="mt-8 space-y-4">
          {requirements.map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1FA7A0]" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ProofOfAddressGuide() {
  const acceptedDocuments = [
    {
      title: "Driving licence (if not already used for photo ID)",
      text: "A full or provisional driving licence showing your current address.",
      icon: IdCard
    },
    {
      title: "Council tax bill",
      text: "Must be for your current address.",
      icon: Home
    },
    {
      title: "Utility bill",
      text: "e.g. gas, electricity, water, broadband or mobile.",
      icon: Droplet
    },
    {
      title: "Bank statement",
      text: "Must be from the last 3 months.",
      icon: Landmark
    },
    {
      title: "Credit card statement",
      text: "Must be from the last 3 months.",
      icon: CreditCard
    },
    {
      title: "Tenancy agreement / mortgage statement",
      text: "Current tenancy agreement or mortgage statement.",
      icon: Home
    },
    {
      title: "HMRC / Benefit / DWP letter",
      text: "An official letter from the government.",
      icon: Building2
    }
  ];

  const requirements = [
    {
      title: "The document must be recent",
      text: "Issued within the last 3 months."
    },
    {
      title: "All four corners must be visible"
    },
    {
      title: "Your full name must be clearly visible"
    },
    {
      title: "Your current address must be clearly visible"
    },
    {
      title: "The document must be in date"
    },
    {
      title: "We accept JPG, PNG or PDF files (max. 8MB)"
    }
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.72fr)] lg:items-start">
      <div>
        <CardTitle className="text-2xl text-[#1c4966]">Proof of Address</CardTitle>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground">
          To help keep our community safe and trusted, we need to verify your current address.
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
          Please upload a recent document that clearly shows your full name and address.
        </p>

        <div className="mt-10">
          <h2 className="text-lg font-semibold text-[#1c4966]">Accepted documents</h2>
          <p className="mt-4 text-sm text-muted-foreground">You can upload one of the following:</p>

          <div className="mt-5 max-w-2xl divide-y divide-[#D9E2EC]">
            {acceptedDocuments.map(({ title: itemTitle, text, icon: Icon }) => (
              <div key={itemTitle} className="flex gap-4 py-4 first:pt-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8] text-[#1c4966]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#1c4966]">{itemTitle}</p>
                  <p className="mt-1 text-sm leading-5 text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex items-start gap-4 rounded-xl border border-[#D9E2EC] bg-[#F8FAFC] p-5 text-[#1c4966]">
          <LockKeyhole className="mt-1 h-6 w-6 shrink-0 text-[#3B7EBD]" aria-hidden="true" />
          <p className="text-sm leading-6 text-[#1c4966]/85">
            <span className="font-semibold text-[#1c4966]">Your documents are securely stored</span>
            <br />
            and will only be used for verification.
          </p>
        </div>

        <div className="rounded-xl border border-[#B7E3DC] bg-white p-6 shadow-[0_10px_30px_rgba(8,24,35,0.04)]">
          <h2 className="text-lg font-semibold text-[#1c4966]">Document requirements</h2>
          <ul className="mt-5 space-y-4">
            {requirements.map((item) => (
              <li key={item.title} className="flex items-start gap-3 text-sm text-muted-foreground">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1FA7A0]" aria-hidden="true" />
                <span>
                  <span className="text-[#1c4966]">{item.title}</span>
                  {item.text ? (
                    <>
                      <br />
                      <span>{item.text}</span>
                    </>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-start gap-4 rounded-xl border border-[#D9E2EC] bg-[#F8FAFC] p-5">
          <Info className="mt-0.5 h-6 w-6 shrink-0 text-[#3B7EBD]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-[#1c4966]">Important</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              We can only accept documents that are in your name and show your current residential
              address.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MediaAuthViewClient({
  title,
  description,
  mediaCatId,
  slotLimit,
  initialRows,
  addRoute,
  backHref
}: MediaAuthViewClientProps) {
  const router = useRouter();
  const [rows, setRows] = useState<MediaAuthRecord[]>(initialRows);
  const [previewRow, setPreviewRow] = useState<MediaAuthRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAuthRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canAdd = slotLimit === null ? true : rows.length < slotLimit;
  const isAuthenticationPhoto = mediaCatId === mediaCategory.AUTH_PHOTO;
  const isProofOfIdentity = mediaCatId === mediaCategory.PROOF_OF_ID;
  const isProofOfAddress = mediaCatId === mediaCategory.PROOF_OF_ADDRESS;

  const drivingLicenceRuleText = useMemo(() => {
    if (
      mediaCatId === mediaCategory.PROOF_OF_ID ||
      mediaCatId === mediaCategory.PROOF_OF_ADDRESS
    ) {
      return "Driving licence can only be uploaded once, either as proof of ID or proof of address.";
    }

    return null;
  }, [mediaCatId]);

  async function reloadRows(): Promise<void> {
    const latest = await mediaAuthGet(mediaCatId);
    setRows(latest.rows);
  }

  function onDeleteConfirm() {
    if (!deleteTarget) {
      return;
    }

    startTransition(() => {
      void (async () => {
        const result = await mediaAuthDelete(deleteTarget.mediaId, mediaCatId);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setDeleteTarget(null);
        await reloadRows();
      })();
    });
  }

  return (
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button
          type="button"
          variant="outline"
          onClick={() => (backHref ? router.push(backHref) : router.back())}
          className="border-[#c8d6e2] bg-white text-[#1c4966]"
        >
          <FaArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <Card className="border-[#d4dce4] bg-card shadow-sm">
          {isAuthenticationPhoto ? (
            <CardContent className="space-y-5 p-6">
              <AuthenticationPhotoGuide />
            </CardContent>
          ) : isProofOfIdentity ? (
            <CardContent className="space-y-5 p-6">
              <ProofOfIdentityGuide />
            </CardContent>
          ) : isProofOfAddress ? (
            <CardContent className="space-y-5 p-6">
              <ProofOfAddressGuide />
            </CardContent>
          ) : (
            <CardHeader className="space-y-4">
              <CardTitle className="text-2xl text-[#1c4966]">{title}</CardTitle>
              <p className="text-sm text-muted-foreground">{description}</p>
              {drivingLicenceRuleText ? (
                <p className="text-sm text-muted-foreground">{drivingLicenceRuleText}</p>
              ) : null}
            </CardHeader>
          )}

          <CardContent className={isAuthenticationPhoto || isProofOfIdentity || isProofOfAddress ? "space-y-5 px-6 pb-6 pt-0" : "space-y-5"}>
            {rows.length === 0 && isProofOfIdentity ? (
              <div className="rounded-xl border border-dashed border-[#c8d6e2] p-5">
                <h2 className="text-base font-semibold text-[#1c4966]">Your uploaded document</h2>
                <p className="mt-3 text-sm text-muted-foreground">No document uploaded yet</p>
              </div>
            ) : rows.length === 0 && isProofOfAddress ? (
              <div className="rounded-xl border border-dashed border-[#c8d6e2] p-5">
                <h2 className="text-base font-semibold text-[#1c4966]">No document uploaded yet</h2>
                <p className="mt-3 text-sm text-muted-foreground">
                  Click the button below to add your document.
                </p>
              </div>
            ) : rows.length === 0 && !isAuthenticationPhoto ? (
              <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
                No files uploaded for this category.
              </p>
            ) : rows.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rows.map((row) => (
                  <div
                    key={row.mediaId}
                    className="space-y-3 rounded-md border border-[#d4dce4] bg-[#f8fafc] p-3"
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewRow(row)}
                      className="relative block h-44 w-full overflow-hidden rounded border border-[#d4dce4] bg-white"
                    >
                      <img
                        src={row.previewUrl ?? ""}
                        alt={`Media ${row.mediaId}`}
                        className="h-full w-full object-cover"
                      />
                    </button>

                    <div className="text-xs text-muted-foreground">
                      {MEDIA_TYPE_LABELS[row.mediaTypeId] ?? `Type ${row.mediaTypeId}`}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        disabled={isPending || row.verifiedBy !== null}
                      >
                        <FaTrash className="mr-1 h-3 w-3" />
                        Delete
                      </Button>

                      {row.verifiedBy !== null ? (
                        <Badge variant="secondary">
                          <FaCheckCircle className="mr-1 h-3 w-3" />
                          Verified
                        </Badge>
                      ) : null}

                      {row.comment ? <Badge variant="warning">Changes requested</Badge> : null}
                    </div>

                    {row.comment ? (
                      <div className="rounded-md border border-[#e6b25c] bg-[#fff6e2] px-3 py-2">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-[#ad6704]">
                          Review note
                        </p>
                        <p className="whitespace-pre-wrap text-sm text-[#1c4966]">{row.comment}</p>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            {!canAdd ? (
              <p className="text-xs text-muted-foreground">
                Upload limit reached for this media category.
              </p>
            ) : null}

            <div className="flex justify-end">
              <div className="flex w-full flex-col items-center gap-2 sm:w-auto">
                <Button
                  type="button"
                  className="w-full sm:w-auto"
                  onClick={() => router.push(addRoute)}
                  disabled={!canAdd}
                >
                  {isProofOfIdentity || isProofOfAddress ? (
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  Add document
                </Button>
              {isProofOfIdentity ? (
                <p className="text-center text-xs leading-5 text-muted-foreground">
                  Click to upload a passport or driving licence
                </p>
              ) : isProofOfAddress ? (
                <p className="text-center text-xs leading-5 text-muted-foreground">
                  You will be able to review your document before submitting.
                </p>
              ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <Dialog open={previewRow !== null} onOpenChange={(open) => (!open ? setPreviewRow(null) : null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Preview</DialogTitle>
            <DialogDescription>Uploaded media preview</DialogDescription>
          </DialogHeader>
          {previewRow ? (
            <img
              src={previewRow.previewUrl ?? ""}
              alt={`Preview ${previewRow.mediaId}`}
              className="max-h-[70vh] w-full object-contain"
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete media</DialogTitle>
            <DialogDescription>This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={onDeleteConfirm} disabled={isPending}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
