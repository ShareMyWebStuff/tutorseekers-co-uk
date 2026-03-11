"use client";

import { useState, useTransition } from "react";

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
  referenceTitleOptions
} from "@/lib/member/reference-schema";
import { EmptyState } from "@/components/member/profile/empty-state";
import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { VerificationStatusBadge } from "@/components/member/verification/verification-status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
};

function getEmptyFormValues(): ReferenceFormValues {
  return {
    title: referenceTitleOptions[0],
    firstName: "",
    lastName: "",
    email: ""
  };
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
        : "The request has been sent and is waiting for a reply."
    };
  }

  return {
    label: "Draft",
    tone: "secondary",
    note: "Save the details, then send the request when you are ready."
  };
}

export function ReferenceRequestsClient({ initialProgress }: ReferenceRequestsClientProps) {
  const [progress, setProgress] = useState(initialProgress);
  const [values, setValues] = useState<ReferenceFormValues>(getEmptyFormValues());
  const [editingReferenceId, setEditingReferenceId] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ReferenceRequestFieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<"default" | "success" | "destructive">("default");
  const [isPending, startTransition] = useTransition();

  const canCreateNewRequest =
    editingReferenceId !== null || progress.requests.length < MAX_REFERENCE_REQUESTS;

  function resetForm() {
    setValues(getEmptyFormValues());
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
    if (!window.confirm("Delete this referee request?")) {
      return;
    }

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

        if (editingReferenceId === referenceId) {
          resetForm();
        }
      })();
    });
  }

  function onEditClick(request: MemberReferenceRequest) {
    setEditingReferenceId(request.referenceId);
    setValues({
      title: request.title || referenceTitleOptions[0],
      firstName: request.firstName,
      lastName: request.lastName,
      email: request.email
    });
    setFieldErrors({});
    setMessage(null);
  }

  return (
    <div className="space-y-6">
      <Alert
        variant={progress.hasEnoughResponses ? "success" : undefined}
        className={
          progress.hasEnoughResponses
            ? undefined
            : "border-[#d4dce4] bg-[#f8fafc] text-[#1c4966] [&>svg]:text-[#1c4966]"
        }
      >
        <AlertTitle>
          {progress.completedCount} of {MIN_REFERENCE_RESPONSES} references received
        </AlertTitle>
        <AlertDescription>
          {progress.hasEnoughResponses
            ? "Your required references are complete."
            : progress.hasEnoughSubmittedResponses
              ? "We have received the required references and the team will review them next."
              : "Add at least two referees and send them a request so they can respond securely online."}
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,360px)]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#1c4966]">Current referee requests</h2>
            <p className="text-sm text-muted-foreground">
              {progress.requests.length} of {MAX_REFERENCE_REQUESTS} used
            </p>
          </div>

          {progress.requests.length === 0 ? (
            <EmptyState message="No referee requests have been added yet." />
          ) : (
            <div className="grid gap-4">
              {progress.requests.map((request) => {
                const status = getStatusPresentation(request);

                return (
                  <div
                    key={request.referenceId}
                    className="rounded-lg border border-[#d4dce4] bg-[#f8fafc] p-4"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-[#1c4966]">
                            {request.title} {request.fullName}
                          </h3>
                          <VerificationStatusBadge label={status.label} tone={status.tone} />
                        </div>
                        <p className="text-sm text-muted-foreground">{request.email}</p>
                        <p className="text-sm text-[#1c4966]">{status.note}</p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {!request.hasResponse ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onEditClick(request)}
                              disabled={isPending}
                            >
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onSendClick(request.referenceId)}
                              disabled={isPending}
                            >
                              {request.sentCount > 0 ? "Resend" : "Send"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => onDeleteClick(request.referenceId)}
                              disabled={isPending}
                            >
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
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-[#d4dce4] bg-white p-5 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#1c4966]">
              {editingReferenceId ? "Edit referee" : "Add a referee"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Ask for professional or trusted references who know your tutoring, reliability, or safeguarding approach.
            </p>
          </div>

          <div className="mt-5 space-y-4">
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

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                onClick={onSaveClick}
                disabled={isPending || !canCreateNewRequest}
                className="sm:flex-1"
              >
                {editingReferenceId ? "Save changes" : "Save referee"}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
                disabled={isPending}
                className="sm:w-auto"
              >
                {editingReferenceId ? "Cancel" : "Clear"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
