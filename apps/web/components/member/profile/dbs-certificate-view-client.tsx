"use client";

import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  Info,
  Lock,
  ShieldCheck,
  Upload,
  UploadCloud
} from "lucide-react";

import type { DbsCertificateRecord } from "@/lib/member/dbs-certificate-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type DbsCertificateViewClientProps = {
  certificates: DbsCertificateRecord[];
  addRoute: string;
  backHref?: string;
};

function formatDate(value: string | null): string {
  if (!value) {
    return "Not set";
  }
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(parsed);
}

function statusLabel(status: DbsCertificateRecord["status"]): string {
  switch (status) {
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    case "expired":
      return "Expired";
    default:
      return "Pending review";
  }
}

function statusClassName(status: DbsCertificateRecord["status"]): string {
  switch (status) {
    case "approved":
      return "bg-[#D7F0EA] text-[#0F766E]";
    case "rejected":
      return "bg-[#FDE8E2] text-[#B54708]";
    case "expired":
      return "bg-[#EEF3F8] text-[#52677A]";
    default:
      return "bg-[#E6F4F1] text-[#0F7990]";
  }
}

function GuidancePanel({
  icon,
  title,
  children,
  className
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  className: string;
}) {
  return (
    <div className={`rounded-xl border p-6 ${className}`}>
      <div className="flex items-center gap-3">
        {icon}
        <h2 className="text-base font-semibold text-[#102F45]">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export function DbsCertificateViewClient({
  certificates,
  addRoute,
  backHref
}: DbsCertificateViewClientProps) {
  const router = useRouter();
  const latest = certificates[0] ?? null;
  const history = certificates.slice(1);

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

        <Card className="border-[#D9E2EC] bg-white shadow-[0_10px_30px_rgba(8,24,35,0.06)]">
          <CardContent className="space-y-6 p-6 md:p-7">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div className="flex gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F9F8F]">
                  <ShieldCheck className="h-9 w-9" aria-hidden="true" />
                </span>
                <div>
                  <h1 className="text-2xl font-semibold text-[#102F45]">
                    DBS (Disclosure and Barring Service)
                  </h1>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-[#52677A]">
                    Help build trust with families by uploading your DBS certificate.
                  </p>
                  <p className="mt-1 max-w-3xl text-sm leading-6 text-[#52677A]">
                    We use this to verify your background and display your DBS status on your profile.
                  </p>
                </div>
              </div>
              <Button type="button" onClick={() => router.push(addRoute)} className="shrink-0">
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                Add new DBS certificate
              </Button>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              <GuidancePanel
                title="What you need to upload"
                className="border-[#B7E3DC] bg-[#F0FAF8]"
                icon={
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#5BCDBB] text-white">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                }
              >
                <ul className="mt-5 space-y-4 text-sm font-medium leading-6 text-[#102F45]">
                  {[
                    "A clear image or PDF of your DBS certificate",
                    "All pages of the certificate (if multiple pages)",
                    "Your DBS number and issue date"
                  ].map((item) => (
                    <li key={item} className="flex gap-3">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-[#1FA7A0]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </GuidancePanel>

              <GuidancePanel
                title="Requirements"
                className="border-[#B7D7F0] bg-[#F4FAFF]"
                icon={
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#5AA9F0] text-white">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </span>
                }
              >
                <ul className="mt-5 space-y-4 text-sm font-medium leading-6 text-[#102F45]">
                  {[
                    "Certificate should be issued within the last 12 months (or registered with the DBS Update Service)",
                    "All text must be clear and readable"
                  ].map((item) => (
                    <li key={item} className="flex gap-3">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-[#2E8AD1]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </GuidancePanel>

              <GuidancePanel
                title="Your data is secure"
                className="border-[#E3D7F5] bg-[#FCF7FF]"
                icon={
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#A879E8] text-white">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </span>
                }
              >
                <div className="mt-5 flex gap-4 text-sm font-medium leading-6 text-[#102F45]">
                  <ShieldCheck className="mt-1 h-16 w-16 shrink-0 text-[#A879E8]" aria-hidden="true" />
                  <div className="space-y-4">
                    <p>Your documents are securely stored and only used for verification.</p>
                    <p>We never share your documents with anyone outside our team.</p>
                  </div>
                </div>
              </GuidancePanel>
            </div>

            {latest ? (
              <div className="rounded-xl border border-[#B7E3DC] bg-[#F7FAFC] p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F9F8F]">
                      Latest DBS certificate
                    </p>
                    <h2 className="mt-2 text-xl font-semibold text-[#1c4966]">
                      DBS number {latest.dbsNumber}
                    </h2>
                    <div className="mt-4 grid gap-3 text-sm text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
                      <span>
                        <strong className="text-[#1c4966]">Valid until:</strong>{" "}
                        {formatDate(latest.expiryDate)}
                      </span>
                      <span>
                        <strong className="text-[#1c4966]">Issue:</strong>{" "}
                        {formatDate(latest.issueDate)}
                      </span>
                      <span>
                        <strong className="text-[#1c4966]">Files:</strong> {latest.fileCount}
                      </span>
                      <span>
                        <strong className="text-[#1c4966]">Uploaded:</strong>{" "}
                        {formatDate(latest.createdAt?.slice(0, 10) ?? null)}
                      </span>
                    </div>
                  </div>
                  <Badge className={statusClassName(latest.status)}>{statusLabel(latest.status)}</Badge>
                </div>

                {latest.rejectionReason ? (
                  <div className="mt-5 rounded-lg border border-[#F3B69C] bg-[#FFF7F3] p-4 text-sm text-[#1c4966]">
                    <strong>Review note:</strong> {latest.rejectionReason}
                  </div>
                ) : null}

                {latest.files.length > 0 ? (
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {latest.files.map((file) => (
                      <a
                        key={file.id}
                        href={file.previewUrl ?? undefined}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-3 rounded-lg border border-[#D9E2EC] bg-white p-3 text-sm text-[#1c4966]"
                      >
                        <FileText className="h-5 w-5 text-[#0F7990]" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate">{file.originalFilename}</span>
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-[#c8d6e2] p-8 text-center">
                <div className="flex items-center justify-center rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-4">
                  <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-[#B7E3DC] bg-[#F0FAF8] text-[#0F9F8F]">
                    <ShieldCheck className="h-10 w-10" aria-hidden="true" />
                  </div>
                  <div className="ml-4 flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-[#0F9F8F] bg-white text-[#0F9F8F]">
                    <Upload className="h-8 w-8" aria-hidden="true" />
                  </div>
                </div>
                <h2 className="mt-6 text-xl font-semibold text-[#102F45]">
                  No DBS certificate uploaded
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-6 text-[#52677A]">
                  Upload your DBS certificate to verify your profile and increase trust with families.
                </p>
                <button
                  type="button"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB]"
                >
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  Why do we ask for this?
                </button>
              </div>
            )}

            {history.length > 0 ? (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-[#1c4966]">DBS history</h2>
                <div className="divide-y divide-[#D9E2EC] rounded-xl border border-[#D9E2EC]">
                  {history.map((certificate) => (
                    <div key={certificate.id} className="grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center">
                      <div className="flex items-start gap-3">
                        <Calendar className="mt-1 h-5 w-5 text-[#0F7990]" aria-hidden="true" />
                        <div>
                          <p className="font-semibold text-[#1c4966]">
                            DBS number {certificate.dbsNumber}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Valid until {formatDate(certificate.expiryDate)} - {certificate.fileCount} file
                            {certificate.fileCount === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>
                      <Badge className={statusClassName(certificate.status)}>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {statusLabel(certificate.status)}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex items-start gap-3 rounded-lg border border-[#F6D48B] bg-[#FFF8E6] p-4 text-sm text-[#102F45]">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#F5A623]" aria-hidden="true" />
              <div>
                <p className="font-semibold">You can upload new DBS certificates at any time.</p>
                <p className="mt-1 text-xs leading-5">
                  Each certificate keeps its own details and attached files, so older certificates
                  remain available as history.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
