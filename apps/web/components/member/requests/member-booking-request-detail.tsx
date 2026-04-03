"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  acceptBookingRequestForSession,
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

function getStatusVariant(request: BookingRequestDetail): "success" | "warning" | "secondary" {
  if (request.status === "accepted") {
    return "success";
  }

  if (request.status === "cancelled") {
    return "secondary";
  }

  return request.actionRequiredByCurrentUser ? "warning" : "secondary";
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

function getDeleteCopy(request: BookingRequestDetail): {
  title: string;
  description: string;
} {
  if (request.currentUserRole === "tutor" && request.status === "pending") {
    return {
      title: "Delete this booking request?",
      description:
        "This will remove the request from your list and send the student or parent a message saying you are currently not taking on new students at the moment."
    };
  }

  if (request.currentUserRole === "requester" && request.status === "pending") {
    return {
      title: "Delete this booking request?",
      description:
        "This will remove the request from your list and tell the tutor that the booking request has been withdrawn."
    };
  }

  return {
    title: "Delete this booking request?",
    description:
      "This will remove the request from your list. If the other person also deletes it, the request will disappear completely."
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
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const latestBookingRequestMessage = getLatestBookingRequestMessage(request);
  const deleteCopy = getDeleteCopy(request);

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

          <Button
            type="button"
            variant="outline"
            className="border-error bg-white text-error"
            onClick={() => setDeleteOpen(true)}
            disabled={isPending}
          >
            Delete
          </Button>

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
              {isPending ? "Deleting..." : "Delete"}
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
