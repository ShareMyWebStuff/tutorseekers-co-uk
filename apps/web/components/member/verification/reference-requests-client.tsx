"use client";

import { useState, useTransition } from "react";
import {
  Calendar,
  Check,
  HelpCircle,
  Info,
  Lock,
  Mail,
  PlusCircle,
  Send,
  ShieldCheck
} from "lucide-react";

import {
  deleteReferenceRequestForSession,
  saveReferenceRequestForSession,
  sendReferenceRequestForSession
} from "@/lib/member/reference-actions";
import type {
  MemberReferenceRequest,
  ReferenceProgress,
  ReferenceRequestFieldErrors,
  ReferenceRequestMutationResult
} from "@/lib/member/reference-models";
import {
  MAX_REFERENCE_REQUESTS,
  MIN_REFERENCE_RESPONSES,
  referenceRequestRelationshipOptions,
  referenceTitleOptions
} from "@/lib/member/reference-schema";
import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

type ReferenceRequestsClientProps = {
  initialProgress: ReferenceProgress;
};

type ReferenceFormValues = {
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  relationship: string;
};

const RESEND_COOLDOWN_MS = 24 * 60 * 60 * 1000;

function getEmptyFormValues(): ReferenceFormValues {
  return {
    title: referenceTitleOptions[0],
    firstName: "",
    lastName: "",
    email: "",
    relationship: ""
  };
}

function areReferenceFormValuesEqual(first: ReferenceFormValues, second: ReferenceFormValues): boolean {
  return (
    first.title === second.title &&
    first.firstName === second.firstName &&
    first.lastName === second.lastName &&
    first.email === second.email &&
    first.relationship === second.relationship
  );
}

function getInitials(request: MemberReferenceRequest): string {
  const first = request.firstName.charAt(0);
  const last = request.lastName.charAt(0);
  return `${first}${last}`.toUpperCase();
}

function getStatusPresentation(
  request: MemberReferenceRequest
): { label: string; tone: "success" | "secondary" | "destructive"; note: string } {
  if (request.state === "completed") {
    return {
      label: request.isVerified ? "Verified" : "Received",
      tone: request.isVerified ? "success" : "secondary",
      note: request.isVerified
        ? "This reference has been reviewed and accepted."
        : "This referee has completed the reference form and it is waiting for review."
    };
  }

  if (request.state === "rejected") {
    return {
      label: "Needs attention",
      tone: "destructive",
      note: request.rejectReason ?? "Please review this request and send it again."
    };
  }

  if (request.state === "sent") {
    return {
      label: "Awaiting response",
      tone: "secondary",
      note: request.lastSent
        ? `Last sent on ${request.lastSent}.`
        : request.sentCount > 0
          ? "The details have changed since the last email. Resend the request when you are ready."
        : "The request has been sent and is waiting for a reply."
    };
  }

  return {
    label: "Draft",
    tone: "secondary",
    note: "Save the details, then send the request when you are ready."
  };
}

function getResendCooldownMessage(request: MemberReferenceRequest): string | null {
  if (request.sentCount <= 0 || !request.lastSentAt) {
    return null;
  }

  const lastSentTime = new Date(request.lastSentAt).getTime();
  if (Number.isNaN(lastSentTime)) {
    return null;
  }

  const availableAt = lastSentTime + RESEND_COOLDOWN_MS;
  if (Date.now() >= availableAt) {
    return null;
  }

  const availableLabel = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date(availableAt));

  return `You can resend after ${availableLabel}.`;
}

function getReferenceSentLabel(request: MemberReferenceRequest): string {
  if (request.lastSent) {
    return `Last sent ${request.lastSent}`;
  }

  return request.sentCount > 0 ? "Ready to resend" : "Not yet sent";
}

export function ReferenceRequestsClient({ initialProgress }: ReferenceRequestsClientProps) {
  const [progress, setProgress] = useState(initialProgress);
  const [values, setValues] = useState<ReferenceFormValues>(getEmptyFormValues());
  const [initialValues, setInitialValues] = useState<ReferenceFormValues>(getEmptyFormValues());
  const [editingReferenceId, setEditingReferenceId] = useState<number | null>(null);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MemberReferenceRequest | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ReferenceRequestFieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"default" | "success" | "destructive">("default");
  const [isPending, startTransition] = useTransition();

  const canCreateNewRequest =
    editingReferenceId !== null || progress.requests.length < MAX_REFERENCE_REQUESTS;
  const isFormDirty = !areReferenceFormValuesEqual(values, initialValues);

  function resetForm() {
    const emptyValues = getEmptyFormValues();
    setValues(emptyValues);
    setInitialValues(emptyValues);
    setEditingReferenceId(null);
    setFieldErrors({});
  }

  function applyMutationResult(result: ReferenceRequestMutationResult) {
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setMessage(result.message);
      setMessageTone("destructive");
      return;
    }

    setProgress(result.progress);
    setMessage(result.message ?? null);
    setMessageTone("success");
    setIsFormDialogOpen(false);
    resetForm();
  }

  function onSaveClick() {
    startTransition(() => {
      void (async () => {
        const result = await saveReferenceRequestForSession({
          referenceId: editingReferenceId ?? undefined,
          ...values
        });
        applyMutationResult(result);
      })();
    });
  }

  function onSendClick(referenceId: number) {
    setFieldErrors({});
    startTransition(() => {
      void (async () => {
        const result = await sendReferenceRequestForSession({ referenceId });
        if (!result.ok) {
          setMessage(result.message);
          setMessageTone("destructive");
          return;
        }

        setProgress(result.progress);
        setMessage(result.message ?? "Reference request sent.");
        setMessageTone("success");
      })();
    });
  }

  function onDeleteClick(referenceId: number) {
    const target = progress.requests.find((request) => request.referenceId === referenceId) ?? null;
    if (!target) {
      return;
    }

    setDeleteTarget(target);
  }

  function onConfirmDeleteClick() {
    if (!deleteTarget) {
      return;
    }

    const referenceId = deleteTarget.referenceId;

    setFieldErrors({});
    startTransition(() => {
      void (async () => {
        const result = await deleteReferenceRequestForSession({ referenceId });
        if (!result.ok) {
          setMessage(result.message);
          setMessageTone("destructive");
          return;
        }

        setProgress(result.progress);
        setMessage(result.message ?? "Reference request deleted.");
        setMessageTone("success");
        setDeleteTarget(null);

        if (editingReferenceId === referenceId) {
          resetForm();
        }
      })();
    });
  }

  function onEditClick(request: MemberReferenceRequest) {
    const requestValues = {
      title: request.title || referenceTitleOptions[0],
      firstName: request.firstName,
      lastName: request.lastName,
      email: request.email,
      relationship: request.relationship
    };

    setEditingReferenceId(request.referenceId);
    setValues(requestValues);
    setInitialValues(requestValues);
    setFieldErrors({});
    setMessage(null);
    setIsFormDialogOpen(true);
  }

  function onAddClick() {
    resetForm();
    setMessage(null);
    setMessageTone("default");
    setIsFormDialogOpen(true);
  }

  function onDialogOpenChange(open: boolean) {
    setIsFormDialogOpen(open);
    if (!open) {
      resetForm();
      setMessage(null);
      setMessageTone("default");
    }
  }

  function onSecondaryFormClick() {
    if (editingReferenceId) {
      onDialogOpenChange(false);
      return;
    }

    resetForm();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold text-[#102F45]">
            Request references to verify your profile
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-[#31536A]">
            Ask 2 or more people who know your tutoring, reliability, or safeguarding approach.
            We'll email them a short form - it takes just a few minutes to complete.
          </p>
        </header>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Why this matters",
              text: "References help us verify your information and build trust with families.",
              color: "bg-[#DFF7EF] text-[#0F9F8F]"
            },
            {
              icon: Mail,
              title: "What happens next?",
              text: "We'll email your referees a secure request. They complete a short form online.",
              color: "bg-[#E7F0FF] text-[#2563EB]"
            },
            {
              icon: Lock,
              title: "Your information is safe",
              text: "Referees won't see your private information and can respond securely online.",
              color: "bg-[#F0E7FF] text-[#7C3AED]"
            }
          ].map(({ icon: Icon, title, text, color }) => (
            <div key={title} className="flex gap-4">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${color}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#102F45]">{title}</h2>
                <p className="mt-1 text-sm leading-5 text-[#52677A]">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#D9E2EC] bg-white p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#D7F0EA] bg-[#F7FAFC] text-base font-semibold text-[#31536A]">
                {progress.completedCount}/{MIN_REFERENCE_RESPONSES}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#102F45]">
                  {progress.completedCount} of {MIN_REFERENCE_RESPONSES} references received
                </h2>
                <p className="mt-1 text-sm text-[#52677A]">
                  You need at least {MIN_REFERENCE_RESPONSES} completed references to be verified.
                </p>
              </div>
            </div>
            <p className="flex items-center gap-2 text-sm text-[#31536A]">
              {progress.requests.length} of {MAX_REFERENCE_REQUESTS} used
              <Info className="h-4 w-4" aria-hidden="true" />
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#B7E3DC] bg-[#ECF9F4] px-4 py-3 text-sm font-medium text-[#24755F]">
          <Check className="mr-2 inline h-4 w-4" aria-hidden="true" />
          Tutors with completed references are more likely to be approved and contacted by families.
        </div>

        {message && !isFormDialogOpen ? (
          <Alert
            variant={
              messageTone === "destructive"
                ? "destructive"
                : messageTone === "success"
                  ? "success"
                  : undefined
            }
          >
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        ) : null}

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-[#102F45]">Current referee requests</h2>

          {progress.requests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#c8d6e2] bg-white p-6 text-sm text-[#52677A]">
              No referee requests have been added yet.
            </div>
          ) : (
            <div className="grid gap-4">
              {progress.requests.map((request) => {
                const status = getStatusPresentation(request);
                const resendCooldownMessage = getResendCooldownMessage(request);

                return (
                  <div key={request.referenceId} className="rounded-xl border border-[#D9E2EC] bg-white p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="flex gap-4">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#DFF7EF] font-semibold text-[#0F9F8F]">
                          {getInitials(request)}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-[#102F45]">
                              {request.title} {request.fullName}
                            </h3>
                            <span className="rounded-full bg-[#EEF3F8] px-3 py-1 text-xs font-medium text-[#52677A]">
                              {status.label}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-[#52677A]">{request.email}</p>
                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#52677A]">
                            <span className="inline-flex items-center gap-2">
                              <Calendar className="h-4 w-4" aria-hidden="true" />
                              {getReferenceSentLabel(request)}
                            </span>
                            <span className="inline-flex items-center gap-2">
                              <Send className="h-4 w-4" aria-hidden="true" />
                              {request.sentCount > 0 ? "Sent" : "Not yet sent"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {!request.hasResponse ? (
                          <>
                            <Button type="button" size="sm" variant="outline" onClick={() => onEditClick(request)} disabled={isPending}>
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onSendClick(request.referenceId)}
                              disabled={isPending || resendCooldownMessage !== null}
                              title={resendCooldownMessage ?? undefined}
                            >
                              {request.sentCount > 0 ? "Resend" : "Send"}
                            </Button>
                            <Button type="button" size="sm" variant="outline" onClick={() => onDeleteClick(request.referenceId)} disabled={isPending} className="text-[#E33B1F]">
                              Delete
                            </Button>
                          </>
                        ) : (
                          <Button type="button" size="sm" disabled>
                            Completed
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-[#52677A]">{status.note}</p>
                    {resendCooldownMessage ? (
                      <p className="mt-2 text-sm text-[#52677A]">{resendCooldownMessage}</p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onAddClick}
            disabled={!canCreateNewRequest || isPending}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#B7E3DC] bg-white px-4 py-4 text-sm font-semibold text-[#0F9F8F] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <PlusCircle className="h-5 w-5" aria-hidden="true" />
            Add another referee
          </button>
        </section>

        <div className="rounded-xl border border-[#B7D7F0] bg-[#F0F8FF] p-5">
          <div className="flex items-center gap-3">
            <HelpCircle className="h-6 w-6 text-[#2E8AD1]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#102F45]">Who can I ask to be a referee?</h2>
          </div>
          <p className="mt-3 text-sm text-[#52677A]">
            We recommend people who can speak to your tutoring, reliability, and safeguarding approach.
          </p>
          <p className="mt-3 text-sm text-[#52677A]">Examples include:</p>
          <div className="mt-4 grid gap-3 text-sm text-[#52677A] sm:grid-cols-2 lg:grid-cols-5">
            {["Former or current employer", "Colleague or line manager", "Teacher, lecturer or tutor", "Parent or client", "Mentor or supervisor"].map((item) => (
              <span key={item} className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <Dialog open={isFormDialogOpen} onOpenChange={onDialogOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto border-[#D9E2EC] bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-[#102F45]">
              {editingReferenceId ? "Edit referee" : "Add a referee"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-5 text-[#52677A]">
              Ask for professional or trusted references who know your tutoring, reliability, or safeguarding approach.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reference-title">Title</Label>
              <Select
                value={values.title}
                onValueChange={(value) => {
                  setValues((current) => ({ ...current, title: value }));
                  setFieldErrors((current) => ({ ...current, title: undefined }));
                }}
              >
                <SelectTrigger id="reference-title">
                  <SelectValue placeholder="Select a title" />
                </SelectTrigger>
                <SelectContent>
                  {referenceTitleOptions.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.title ? <FieldErrorText message={fieldErrors.title} /> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="reference-first-name">First name</Label>
                <Input
                  id="reference-first-name"
                  value={values.firstName}
                  onChange={(event) => {
                    setValues((current) => ({ ...current, firstName: event.target.value }));
                    setFieldErrors((current) => ({ ...current, firstName: undefined }));
                  }}
                />
                {fieldErrors.firstName ? <FieldErrorText message={fieldErrors.firstName} /> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="reference-last-name">Last name</Label>
                <Input
                  id="reference-last-name"
                  value={values.lastName}
                  onChange={(event) => {
                    setValues((current) => ({ ...current, lastName: event.target.value }));
                    setFieldErrors((current) => ({ ...current, lastName: undefined }));
                  }}
                />
                {fieldErrors.lastName ? <FieldErrorText message={fieldErrors.lastName} /> : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reference-email">Email address</Label>
              <Input
                id="reference-email"
                type="email"
                value={values.email}
                onChange={(event) => {
                  setValues((current) => ({ ...current, email: event.target.value }));
                  setFieldErrors((current) => ({ ...current, email: undefined }));
                }}
              />
              {fieldErrors.email ? <FieldErrorText message={fieldErrors.email} /> : null}
              <p className="text-xs text-[#52677A]">We'll send the reference request to this email.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reference-relationship">How do you know this person?</Label>
              <Select
                value={values.relationship}
                onValueChange={(value) => {
                  setValues((current) => ({ ...current, relationship: value }));
                  setFieldErrors((current) => ({ ...current, relationship: undefined }));
                }}
              >
                <SelectTrigger id="reference-relationship">
                  <SelectValue placeholder="Select an option" />
                </SelectTrigger>
                <SelectContent>
                  {referenceRequestRelationshipOptions.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.relationship ? <FieldErrorText message={fieldErrors.relationship} /> : null}
            </div>

            {!canCreateNewRequest ? (
              <p className="text-sm text-muted-foreground">
                You have reached the maximum of {MAX_REFERENCE_REQUESTS} referee requests. Edit an existing request if you need to change it.
              </p>
            ) : null}

            {message ? (
              <Alert
                variant={
                  messageTone === "destructive"
                    ? "destructive"
                    : messageTone === "success"
                      ? "success"
                      : undefined
                }
              >
                <AlertDescription>{message}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-3">
              <Button
                type="button"
                onClick={onSaveClick}
                disabled={isPending || !canCreateNewRequest || !isFormDirty}
                className="w-full"
              >
                {editingReferenceId ? "Save changes" : "Save referee"}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={onSecondaryFormClick}
                disabled={isPending}
                className="w-full"
              >
                {editingReferenceId ? "Cancel" : "Clear"}
              </Button>
            </div>
            <p className="flex items-center justify-center gap-2 text-xs text-[#52677A]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              Your data is secure and never shared.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => (!open ? setDeleteTarget(null) : null)}>
        <DialogContent className="border-[#D9E2EC] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#102F45]">Delete referee request?</DialogTitle>
            <DialogDescription className="text-sm leading-6 text-[#52677A]">
              Are you sure you want to delete the request for{" "}
              {deleteTarget ? `${deleteTarget.title} ${deleteTarget.fullName}` : "this referee"}?
            </DialogDescription>
          </DialogHeader>

          <p className="text-sm leading-6 text-[#52677A]">
            This will remove their saved details and any sent request link. You can add them again
            later if you need to.
          </p>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isPending}
              className="border-[#C8D6E2] bg-white text-[#102F45]"
            >
              Keep request
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={onConfirmDeleteClick}
              disabled={isPending}
            >
              {isPending ? "Deleting..." : "Delete request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
