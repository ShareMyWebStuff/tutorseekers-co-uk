"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  MessageCircle,
  Monitor,
  Pencil,
  Quote,
  Trash2,
  UserRound,
  XCircle
} from "lucide-react";

import {
  acceptBookingRequestForSession,
  cancelBookingRequestForSession,
  deleteBookingRequestForSession,
  sendBookingRequestMessageForSession,
  updateBookingRequestProposalForSession
} from "@/lib/member/booking-request-actions";
import type { BookingRequestLessonLocation } from "@/lib/member/booking-request-shared";
import { formatBookingRequestLessonLocationLabel } from "@/lib/member/booking-request-shared";
import type { BookingRequestDetail } from "@/lib/member/booking-request-service";
import { memberBookingRoute, memberRequestsRoute } from "@/lib/member/profile-routes";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

type MemberBookingRequestDetailProps = {
  request: BookingRequestDetail;
};

type ChangeRequestStep = "schedule" | "location" | "message";

const CHANGE_REQUEST_LOCATION_OPTIONS: Array<{
  value: BookingRequestLessonLocation;
  title: string;
  description: string;
}> = [
  {
    value: "tutorOffice",
    title: "Tutors Office",
    description: "The lessons will take place at the tutor's office."
  },
  {
    value: "studentHome",
    title: "Students Home",
    description: "The tutor will travel to the student's home for the lessons."
  },
  {
    value: "online",
    title: "Online",
    description: "The lessons will be held online."
  }
];

function getStatusVariant(request: BookingRequestDetail): "success" | "secondary" {
  if (request.status === "accepted") {
    return "success";
  }

  if (request.status === "cancelled") {
    return "secondary";
  }

  return "secondary";
}

function getLatestBookingRequestMessage(request: BookingRequestDetail): string {
  for (let index = request.messages.length - 1; index >= 0; index -= 1) {
    const item = request.messages[index];
    const isBookingRequestSender =
      request.currentUserRole === "tutor" ? !item.sentByCurrentUser : item.sentByCurrentUser;

    if (isBookingRequestSender) {
      return item.messageBody;
    }
  }

  return request.note ?? "No booking request message has been sent yet.";
}

function getPendingBookingRequestMessage(request: BookingRequestDetail): string | null {
  const sentByLastRequester = !request.actionRequiredByCurrentUser;

  for (let index = request.messages.length - 1; index >= 0; index -= 1) {
    const item = request.messages[index];
    if (item.sentByCurrentUser === sentByLastRequester) {
      return item.messageBody;
    }
  }

  return request.note;
}

function getDeleteCopy(): {
  title: string;
  description: string;
} {
  return {
    title: "Archive cancelled request?",
    description: "This removes the cancelled request from your request list."
  };
}

export function MemberBookingRequestDetail({
  request
}: MemberBookingRequestDetailProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [proposalStartDate, setProposalStartDate] = useState(request.proposal.preferredStartDate);
  const [proposalEndDate, setProposalEndDate] = useState(request.proposal.preferredEndDate ?? "");
  const [proposalNoEndDate, setProposalNoEndDate] = useState(request.proposal.noEndDate);
  const [proposalStartTime, setProposalStartTime] = useState(request.proposal.preferredStartTimeLocal);
  const [proposalEndTime, setProposalEndTime] = useState(request.proposal.preferredEndTimeLocal);
  const [proposalRepeatEnabled, setProposalRepeatEnabled] = useState(request.proposal.repeatUnit !== null);
  const [proposalRepeatEveryWeeks, setProposalRepeatEveryWeeks] = useState(
    String(request.proposal.repeatEveryWeeks)
  );
  const [proposalRepeatUnit, setProposalRepeatUnit] = useState<"days" | "weeks">(
    request.proposal.repeatUnit ?? "weeks"
  );
  const [proposalLessonLocation, setProposalLessonLocation] = useState<BookingRequestLessonLocation | null>(
    request.proposal.lessonLocation
  );
  const [proposalMessage, setProposalMessage] = useState("");
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [changeRequestOpen, setChangeRequestOpen] = useState(false);
  const [changeRequestStep, setChangeRequestStep] = useState<ChangeRequestStep>("schedule");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const latestBookingRequestMessage = getLatestBookingRequestMessage(request);
  const pendingBookingRequestMessage = getPendingBookingRequestMessage(request);
  const deleteCopy = getDeleteCopy();
  const isPendingRequest = request.status === "pending";
  const requestDirectionLabel = request.actionRequiredByCurrentUser
    ? "Booking request from"
    : "Booking request sent to";
  const responseStatusLabel = request.actionRequiredByCurrentUser ? "Awaiting your response" : "Awaiting reply";
  const counterpartRoleLabel = request.currentUserRole === "tutor" ? "Parent / student" : "Tutor";
  const counterpartMessageLabel = request.currentUserRole === "tutor" ? "parent / student" : "tutor";
  const messageSectionLabel = request.actionRequiredByCurrentUser
    ? `Last message from ${counterpartMessageLabel}`
    : "Last message sent";
  const wasCancelledByRequester =
    request.status === "cancelled" &&
    request.currentUserRole === "tutor" &&
    request.cancelledByUserId === request.requesterUserId;

  function handleServerResult(
    runner: () => Promise<{ ok: boolean; message: string }>,
    onSuccess?: () => void
  ) {
    setErrorMessage(null);
    setFeedback(null);

    startTransition(() => {
      void (async () => {
        const result = await runner();
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setFeedback(result.message);
        onSuccess?.();
        router.refresh();
      })();
    });
  }

  return (
    <div className="space-y-5">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {feedback ? (
        <Alert variant="success">
          <AlertDescription>{feedback}</AlertDescription>
        </Alert>
      ) : null}

      {isPendingRequest ? (
        <section className="space-y-6 rounded-3xl border border-[#d4dce4] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">{requestDirectionLabel}</p>
              <h2 className="text-3xl font-semibold text-[#0b2f4a]">{request.counterpartName}</h2>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <Clock3 className="h-4 w-4 text-[#009688]" aria-hidden="true" />
                  Requested {request.createdAtLabel}
                </span>
              </p>
            </div>

            <Badge className="border border-[#B7E3DC] bg-[#DFF6EF] px-4 py-2 text-sm font-semibold text-[#0F7F72] hover:bg-[#DFF6EF]">
              {responseStatusLabel}
            </Badge>
          </div>

          <div className="grid gap-5 border-b border-[#d4dce4] pb-5 md:grid-cols-3">
            <div className="flex gap-4">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                <UserRound className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0b2f4a]">{counterpartRoleLabel}</p>
                <p className="mt-2 text-sm font-semibold text-[#0b2f4a]">{request.counterpartName}</p>
                <p className="mt-1 text-sm text-muted-foreground">{request.levelName ?? "Level not specified"}</p>
              </div>
            </div>

            <div className="flex gap-4 border-[#d4dce4] md:border-l md:pl-5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0b2f4a]">Subject</p>
                <p className="mt-2 text-sm font-semibold text-[#0b2f4a]">
                  {request.subjectName ?? "Subject not specified"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {request.levelName ? `Level: ${request.levelName}` : "Level not specified"}
                </p>
              </div>
            </div>

            <div className="flex gap-4 border-[#d4dce4] md:border-l md:pl-5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                <GraduationCap className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0b2f4a]">Lesson type</p>
                <p className="mt-2 text-sm font-semibold text-[#0b2f4a]">{request.repeatLabel}</p>
                <p className="mt-1 text-sm text-muted-foreground">{request.locationLabel}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex gap-4">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                <CalendarDays className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0b2f4a]">Requested time</p>
                <p className="mt-3 text-base font-semibold text-[#0b2f4a]">{request.startDateLabel}</p>
                <p className="mt-1 text-sm font-semibold text-[#0b2f4a]">
                  {request.timeRangeLabel} ({formatBookingRequestLessonLocationLabel(request.proposal.lessonLocation)})
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Time zone: {request.timeZoneLabel}</p>
              </div>
            </div>

            <div className="flex gap-4 border-[#d4dce4] md:border-l md:pl-5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0b2f4a]">Availability check</p>
                <p className="mt-3 text-sm font-semibold text-[#009688]">
                  {request.actionRequiredByCurrentUser
                    ? "Review this request before accepting."
                    : `Waiting for ${request.counterpartName} to respond.`}
                </p>
                {!request.actionRequiredByCurrentUser ? (
                  <p className="mt-2 text-sm font-medium text-[#0b2f4a]">
                    This request is not confirmed yet.
                  </p>
                ) : null}
                <p className="mt-2 text-sm text-muted-foreground">
                  {request.actionRequiredByCurrentUser
                    ? "Check your diary and suggest a change if this time no longer works."
                    : "You can cancel, message, or change this request while it is still pending."}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fbff] p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0b2f4a]">{messageSectionLabel}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
                  {pendingBookingRequestMessage ?? "No message was included with this booking request."}
                </p>
              </div>
            </div>
          </div>

          {request.actionRequiredByCurrentUser ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Button
                type="button"
                variant="outline"
                className="h-auto justify-start gap-3 border-error bg-white px-5 py-4 text-left text-error"
                onClick={() => setCancelOpen(true)}
                disabled={isPending || !request.canCancel}
              >
                <XCircle className="h-6 w-6 flex-shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Decline</span>
                  <span className="block text-xs font-normal text-error/80">Decline this request</span>
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-auto justify-start gap-3 border-[#c8d6e2] bg-white px-5 py-4 text-left text-[#1c4966]"
                onClick={() => setMessagesOpen(true)}
                disabled={isPending}
              >
                <MessageCircle className="h-6 w-6 flex-shrink-0 text-[#009688]" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Messages</span>
                  <span className="block text-xs font-normal text-muted-foreground">Send a message</span>
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-auto justify-start gap-3 border-[#c8d6e2] bg-white px-5 py-4 text-left text-[#1c4966]"
                onClick={() => {
                  setChangeRequestStep("schedule");
                  setChangeRequestOpen(true);
                }}
                disabled={isPending || !request.canUpdateProposal}
              >
                <CalendarDays className="h-6 w-6 flex-shrink-0 text-[#009688]" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Suggest a change</span>
                  <span className="block text-xs font-normal text-muted-foreground">Propose a different time</span>
                </span>
              </Button>

              <Button
                type="button"
                className="h-auto justify-start gap-3 bg-[#ff5722] px-5 py-4 text-left text-white shadow-sm hover:bg-[#e64a19]"
                onClick={() => setConfirmOpen(true)}
                disabled={isPending || !request.canAccept}
              >
                <CheckCircle2 className="h-6 w-6 flex-shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Accept booking</span>
                  <span className="block text-xs font-normal text-white/85">Add to your schedule</span>
                </span>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              <Button
                type="button"
                variant="outline"
                className="h-auto justify-start gap-3 border-error bg-white px-5 py-4 text-left text-error"
                onClick={() => setCancelOpen(true)}
                disabled={isPending || !request.canCancel}
              >
                <Trash2 className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Cancel</span>
                  <span className="block text-xs font-normal text-error/80">Cancel this request</span>
                </span>
              </Button>

              <Button
                type="button"
                className="h-auto justify-start gap-3 bg-[#006d77] px-5 py-4 text-left text-white shadow-sm hover:bg-[#005a62]"
                onClick={() => setMessagesOpen(true)}
                disabled={isPending}
              >
                <MessageCircle className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Messages</span>
                  <span className="block text-xs font-normal text-white/85">Send a message</span>
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-auto justify-start gap-3 border-[#087f8c] bg-white px-5 py-4 text-left text-[#006d77]"
                onClick={() => {
                  setChangeRequestStep("schedule");
                  setChangeRequestOpen(true);
                }}
                disabled={isPending || !request.canUpdateProposal}
              >
                <Pencil className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">Change request</span>
                  <span className="block text-xs font-normal text-muted-foreground">Update the proposal</span>
                </span>
              </Button>
            </div>
          )}
        </section>
      ) : wasCancelledByRequester ? (
        <section className="space-y-7 rounded-3xl border border-[#d4dce4] bg-white p-6 shadow-sm">
          <div className="flex gap-4 rounded-3xl border border-[#f3c7c7] bg-[#fff7f7] p-5 text-[#8f1f1f]">
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-[#fff0f0] text-[#d33a3a]">
              <XCircle className="h-8 w-8" aria-hidden="true" />
            </span>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">Cancelled by parent</h2>
              <p className="text-sm font-medium">
                This booking request was cancelled before you responded.
              </p>
              <p className="text-sm font-semibold">No action is needed.</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xl font-semibold text-[#0b2f4a]">Request details</h3>
            <div className="divide-y divide-[#d4dce4]">
              <div className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <span className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                    <UserRound className="h-5 w-5" aria-hidden="true" />
                  </span>
                  Parent
                </span>
                <span className="text-sm font-medium text-[#1c4966] sm:text-right">{request.counterpartName}</span>
              </div>

              <div className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <span className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                    <CalendarDays className="h-5 w-5" aria-hidden="true" />
                  </span>
                  Date
                </span>
                <span className="text-sm font-medium text-[#1c4966] sm:text-right">{request.startDateLabel}</span>
              </div>

              <div className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <span className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                    <Clock3 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  Time
                </span>
                <span className="text-sm font-medium text-[#1c4966] sm:text-right">{request.timeRangeLabel}</span>
              </div>

              <div className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <span className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </span>
                  Lesson type
                </span>
                <span className="text-sm font-medium text-[#1c4966] sm:text-right">{request.repeatLabel}</span>
              </div>

              <div className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <span className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#ecfbfa] text-[#009688]">
                    <Monitor className="h-5 w-5" aria-hidden="true" />
                  </span>
                  Location
                </span>
                <span className="text-sm font-medium text-[#1c4966] sm:text-right">{request.locationLabel}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[#0b2f4a]">Cancellation reason</h3>
            <div className="flex items-start gap-4 rounded-2xl border border-[#d4dce4] bg-[#f8fbff] p-5 text-[#1c4966]">
              <Quote className="mt-1 h-5 w-5 flex-shrink-0 text-[#6b7f91]" aria-hidden="true" />
              <p className="text-sm leading-6">
                {request.cancellationReason ?? "No cancellation reason was provided."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d4dce4] pt-5">
            <Button
              type="button"
              variant="outline"
              className="ml-auto gap-2 border-error bg-white text-error"
              onClick={() => setDeleteOpen(true)}
              disabled={isPending || !request.canDelete}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Archive request
            </Button>
          </div>
        </section>
      ) : (
        <section className="space-y-5 rounded-3xl border border-[#d4dce4] bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Booking request with</p>
              <h2 className="text-2xl font-semibold text-[#1c4966]">{request.counterpartName}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Created {request.createdAtLabel} and last updated {request.lastMessageAtLabel}.
              </p>
            </div>

            <Badge variant={getStatusVariant(request)}>{request.statusLabel}</Badge>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Date range
              </p>
              <p className="mt-2 text-sm font-medium text-[#1c4966]">{request.dateRangeLabel}</p>
            </div>
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Repeat
              </p>
              <p className="mt-2 text-sm font-medium text-[#1c4966]">{request.repeatLabel}</p>
            </div>
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Time
              </p>
              <p className="mt-2 text-sm font-medium text-[#1c4966]">{request.timeRangeLabel}</p>
            </div>
            <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Location
              </p>
              <p className="mt-2 text-sm font-medium text-[#1c4966]">{request.locationLabel}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Latest booking request
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
              {latestBookingRequestMessage}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {request.status === "accepted" ? (
              <Button asChild type="button" variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
                <Link
                  href={memberBookingRoute(request.blockBookingRequestId, {
                    returnTo: memberRequestsRoute()
                  })}
                >
                  Open Booking
                </Link>
              </Button>
            ) : null}

            {request.canCancel ? (
              <Button
                type="button"
                variant="outline"
                className="border-error bg-white text-error"
                onClick={() => setCancelOpen(true)}
                disabled={isPending}
              >
                Reject
              </Button>
            ) : null}

            {request.canDelete ? (
              <Button
                type="button"
                variant="outline"
                className="border-error bg-white text-error"
                onClick={() => setDeleteOpen(true)}
                disabled={isPending}
              >
                Delete
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => setMessagesOpen(true)}
              disabled={isPending}
            >
              Messages
            </Button>

            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => {
                setChangeRequestStep("schedule");
                setChangeRequestOpen(true);
              }}
              disabled={isPending || !request.canUpdateProposal}
            >
              Change Request
            </Button>

            <Button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={isPending || !request.canAccept}
            >
              Confirm
            </Button>
          </div>
        </section>
      )}

      <Dialog open={messagesOpen} onOpenChange={setMessagesOpen}>
        <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Messages</DialogTitle>
            <DialogDescription>
              Keep the schedule moving forward here until both sides are happy.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {request.messages.map((item) => (
                <div
                  key={item.blockBookingRequestMessageId}
                  className={
                    item.sentByCurrentUser
                      ? "ml-auto max-w-2xl rounded-2xl bg-[#1c4966] px-4 py-3 text-sm text-white"
                      : "max-w-2xl rounded-2xl border border-[#d4dce4] bg-[#f8fafc] px-4 py-3 text-sm text-[#1c4966]"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={item.sentByCurrentUser ? "text-white/80" : "text-muted-foreground"}>
                      {item.senderName}
                    </span>
                    <span className={item.sentByCurrentUser ? "text-white/80" : "text-muted-foreground"}>
                      {item.createdAtLabel}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap">{item.messageBody}</p>
                </div>
              ))}
            </div>

            {request.canSendMessage ? (
              <div className="space-y-3 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                <Label htmlFor="booking-request-message">Reply</Label>
                <Textarea
                  id="booking-request-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Send a quick reply about timings, changes, or next steps."
                  rows={4}
                  disabled={isPending}
                />
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => setMessagesOpen(false)}
              disabled={isPending}
            >
              Close
            </Button>

            {request.canSendMessage ? (
              <Button
                type="button"
                disabled={isPending}
                onClick={() =>
                  handleServerResult(
                    () =>
                      sendBookingRequestMessageForSession(request.blockBookingRequestId, { message }),
                    () => {
                      setMessage("");
                      setMessagesOpen(false);
                    }
                  )
                }
              >
                {isPending ? "Sending..." : "Send message"}
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={changeRequestOpen}
        onOpenChange={(nextOpen) => {
          setChangeRequestOpen(nextOpen);
          if (!nextOpen) {
            setChangeRequestStep("schedule");
          }
        }}
      >
        <DialogContent className="max-w-3xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Change Request</DialogTitle>
            <DialogDescription>
              {changeRequestStep === "schedule"
                ? request.currentUserRole === "tutor"
                  ? "Suggest different dates or times for the booking."
                  : "Edit the requested lesson pattern before sending the update back."
                : changeRequestStep === "location"
                  ? "Choose where the lessons should be held."
                  : "Add the message that will be sent with the updated proposal."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {changeRequestStep === "schedule" ? (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="proposal-start-date">Start date</Label>
                    <Input
                      id="proposal-start-date"
                      type="date"
                      value={proposalStartDate}
                      onChange={(event) => setProposalStartDate(event.target.value)}
                      disabled={isPending}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="proposal-end-date">End date</Label>
                    <Input
                      id="proposal-end-date"
                      type="date"
                      value={proposalEndDate}
                      onChange={(event) => setProposalEndDate(event.target.value)}
                      disabled={isPending || (proposalRepeatEnabled && proposalNoEndDate)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="proposal-start-time">Start time</Label>
                    <Input
                      id="proposal-start-time"
                      type="time"
                      value={proposalStartTime}
                      onChange={(event) => setProposalStartTime(event.target.value)}
                      disabled={isPending}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="proposal-end-time">End time</Label>
                    <Input
                      id="proposal-end-time"
                      type="time"
                      value={proposalEndTime}
                      onChange={(event) => setProposalEndTime(event.target.value)}
                      disabled={isPending}
                    />
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
                  <label className="flex items-center gap-2 text-sm font-medium text-[#1c4966]">
                    <input
                      type="checkbox"
                      checked={proposalRepeatEnabled}
                      onChange={(event) => {
                        const nextValue = event.target.checked;
                        setProposalRepeatEnabled(nextValue);
                        if (!nextValue) {
                          setProposalNoEndDate(false);
                          setProposalEndDate("");
                        }
                      }}
                      disabled={isPending}
                    />
                    Repeat lesson
                  </label>

                  {proposalRepeatEnabled ? (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="proposal-repeat-every">Repeat every</Label>
                        <Input
                          id="proposal-repeat-every"
                          type="number"
                          min={1}
                          max={52}
                          value={proposalRepeatEveryWeeks}
                          onChange={(event) => setProposalRepeatEveryWeeks(event.target.value)}
                          disabled={isPending}
                        />
                      </div>

                      <RadioGroup
                        value={proposalRepeatUnit}
                        onValueChange={(value) => setProposalRepeatUnit(value as "days" | "weeks")}
                        className="grid gap-3 sm:grid-cols-2"
                      >
                        <label className="flex items-center gap-3 rounded-2xl border border-[#d4dce4] bg-white px-4 py-3 text-sm text-[#1c4966]">
                          <RadioGroupItem value="days" />
                          <span>Every n days</span>
                        </label>
                        <label className="flex items-center gap-3 rounded-2xl border border-[#d4dce4] bg-white px-4 py-3 text-sm text-[#1c4966]">
                          <RadioGroupItem value="weeks" />
                          <span>Every n weeks</span>
                        </label>
                      </RadioGroup>

                      <label className="flex items-center gap-2 pb-2 text-sm text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={proposalNoEndDate}
                          onChange={(event) => {
                            setProposalNoEndDate(event.target.checked);
                            if (event.target.checked) {
                              setProposalEndDate("");
                            }
                          }}
                          disabled={isPending}
                        />
                        No end date
                      </label>
                    </div>
                  ) : null}
                </div>
              </>
            ) : null}

            {changeRequestStep === "location" ? (
              <div className="grid gap-3 sm:grid-cols-3">
                {CHANGE_REQUEST_LOCATION_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={
                      proposalLessonLocation === option.value
                        ? "rounded-2xl border border-[#1c4966] bg-[#eef5fb] px-4 py-4 text-left shadow-sm transition"
                        : "rounded-2xl border border-[#c8d6e2] bg-white px-4 py-4 text-left transition hover:border-[#1c4966] hover:bg-[#f8fafc]"
                    }
                    onClick={() => {
                      setProposalLessonLocation(option.value);
                      setErrorMessage(null);
                    }}
                    disabled={isPending}
                  >
                    <p className="text-sm font-semibold text-[#1c4966]">{option.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{option.description}</p>
                  </button>
                ))}
              </div>
            ) : null}

            {changeRequestStep === "message" ? (
              <>
                <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-[#1c4966]">
                  <p className="font-semibold">Updated proposal summary</p>
                  <div className="mt-3 space-y-2 text-muted-foreground">
                    <p>
                      <span className="font-medium text-[#1c4966]">Start date:</span> {proposalStartDate || "Not set"}
                    </p>
                    <p>
                      <span className="font-medium text-[#1c4966]">End date:</span>{" "}
                      {proposalRepeatEnabled
                        ? proposalNoEndDate
                          ? "Open ended"
                          : (proposalEndDate || "Not set")
                        : (proposalEndDate || "One-off lesson")}
                    </p>
                    <p>
                      <span className="font-medium text-[#1c4966]">Time:</span>{" "}
                      {proposalStartTime && proposalEndTime
                        ? `${proposalStartTime} - ${proposalEndTime}`
                        : "Not set"}
                    </p>
                    <p>
                      <span className="font-medium text-[#1c4966]">Location:</span>{" "}
                      {formatBookingRequestLessonLocationLabel(proposalLessonLocation)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="proposal-message">Message for the other person</Label>
                  <Textarea
                    id="proposal-message"
                    value={proposalMessage}
                    onChange={(event) => setProposalMessage(event.target.value)}
                    placeholder="Explain what changed about the proposed lesson schedule."
                    rows={4}
                    disabled={isPending}
                  />
                </div>
              </>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => {
                if (changeRequestStep === "schedule") {
                  setChangeRequestOpen(false);
                  return;
                }

                if (changeRequestStep === "location") {
                  setChangeRequestStep("schedule");
                  return;
                }

                setChangeRequestStep("location");
              }}
              disabled={isPending}
            >
              {changeRequestStep === "schedule" ? "Close" : "Back"}
            </Button>

            {changeRequestStep === "schedule" ? (
              <Button
                type="button"
                disabled={isPending || !request.canUpdateProposal}
                onClick={() => {
                  if (proposalStartDate.trim().length === 0) {
                    setErrorMessage("Choose a start date before continuing.");
                    return;
                  }

                  if (proposalStartTime.trim().length === 0 || proposalEndTime.trim().length === 0) {
                    setErrorMessage("Choose the lesson start and end time before continuing.");
                    return;
                  }

                  if (proposalRepeatEnabled && !proposalNoEndDate && proposalEndDate.trim().length === 0) {
                    setErrorMessage("Choose an end date or select no end date.");
                    return;
                  }

                  setErrorMessage(null);
                  setChangeRequestStep("location");
                }}
              >
                Continue
              </Button>
            ) : null}

            {changeRequestStep === "location" ? (
              <Button
                type="button"
                disabled={isPending || !request.canUpdateProposal}
                onClick={() => {
                  if (!proposalLessonLocation) {
                    setErrorMessage("Choose where the lesson should be held.");
                    return;
                  }

                  setErrorMessage(null);
                  setChangeRequestStep("message");
                }}
              >
                Continue
              </Button>
            ) : null}

            {changeRequestStep === "message" ? (
              <Button
                type="button"
                disabled={isPending || !request.canUpdateProposal}
                onClick={() =>
                  handleServerResult(
                    () =>
                      updateBookingRequestProposalForSession(request.blockBookingRequestId, {
                        preferredStartDate: proposalStartDate,
                        preferredEndDate: proposalEndDate,
                        noEndDate: proposalNoEndDate,
                        preferredStartTimeLocal: proposalStartTime,
                        preferredEndTimeLocal: proposalEndTime,
                        repeatEnabled: proposalRepeatEnabled,
                        repeatEveryWeeks: proposalRepeatEveryWeeks,
                        repeatUnit: proposalRepeatEnabled ? proposalRepeatUnit : null,
                        lessonLocation: proposalLessonLocation,
                        message: proposalMessage
                      }),
                    () => {
                      setProposalMessage("");
                      setChangeRequestStep("schedule");
                      setChangeRequestOpen(false);
                    }
                  )
                }
              >
                {isPending ? "Saving..." : "Send updated proposal"}
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={cancelOpen}
        onOpenChange={(nextOpen) => {
          setCancelOpen(nextOpen);
          if (!nextOpen) {
            setCancelReason("");
            setCancelError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Reject this booking request?</DialogTitle>
            <DialogDescription>
              Rejecting is final. The other person will be told the request was rejected and will see the reason you enter.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="rounded-2xl border border-[#f3c7c7] bg-[#fff5f5] p-4 text-sm text-error">
              Once rejected, this request cannot be confirmed or changed again.
            </div>

            {cancelError ? (
              <Alert variant="destructive">
                <AlertDescription>{cancelError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="booking-request-cancel-reason">Reason for rejecting</Label>
              <Textarea
                id="booking-request-cancel-reason"
                value={cancelReason}
                onChange={(event) => {
                  setCancelReason(event.target.value);
                  setCancelError(null);
                }}
                placeholder="Explain why this request cannot go ahead."
                rows={4}
                disabled={isPending}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => setCancelOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-error bg-white text-error"
              disabled={isPending}
              onClick={() => {
                if (cancelReason.trim().length < 2) {
                  setCancelError("Enter a reason for rejecting this request.");
                  return;
                }

                handleServerResult(
                  () => cancelBookingRequestForSession(request.blockBookingRequestId, { message: cancelReason }),
                  () => {
                    setCancelReason("");
                    setCancelError(null);
                    setCancelOpen(false);
                  }
                );
              }}
            >
              {isPending ? "Rejecting..." : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">{deleteCopy.title}</DialogTitle>
            <DialogDescription>{deleteCopy.description}</DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => setDeleteOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-error bg-white text-error"
              disabled={isPending}
              onClick={() =>
                handleServerResult(
                  () => deleteBookingRequestForSession(request.blockBookingRequestId),
                  () => setDeleteOpen(false)
                )
              }
            >
              {isPending ? "Archiving..." : "Archive"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Confirming Booking Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to confirm as this will create all the lessons in your diary.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="border-[#c8d6e2] bg-white text-[#1c4966]"
              onClick={() => setConfirmOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isPending || !request.canAccept}
              onClick={() =>
                handleServerResult(
                  () => acceptBookingRequestForSession(request.blockBookingRequestId),
                  () => setConfirmOpen(false)
                )
              }
            >
              {isPending ? "Confirming..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
