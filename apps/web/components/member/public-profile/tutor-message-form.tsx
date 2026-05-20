"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, LockKeyhole, MessageCircle, Send } from "lucide-react";

import { sendTutorMessageForSession } from "@/lib/member/public-tutor-actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type TutorMessageFormProps = {
  tutorUserId: number;
  preferredName: string;
  showIntroPanel?: boolean;
};

export function TutorMessageForm({
  tutorUserId,
  preferredName,
  showIntroPanel = true
}: TutorMessageFormProps) {
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit() {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await sendTutorMessageForSession(tutorUserId, { message });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setMessage("");
        setSuccessMessage(result.message);
      })();
    });
  }

  if (!showIntroPanel) {
    const messageMaxLength = 1000;
    const helpItems = ["year group", "subject", "goals", "availability"];

    return (
      <div className="space-y-5">
        <div className="flex items-start gap-5 pr-8">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F9F8F] text-white shadow-sm">
            <MessageCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-2xl font-semibold text-[#102F45]">
              Message {preferredName}
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm leading-5 text-[#52677A]">
              Tell {preferredName} who needs help, what level they&apos;re studying, and what you&apos;d like support with.
            </DialogDescription>
          </div>
        </div>

        <div className="rounded-xl border border-[#C7E5E1] bg-[#EAF7F5] p-4">
          <p className="text-sm font-semibold text-[#1C4966]">Helpful to include:</p>
          <div className="mt-3 flex flex-wrap gap-x-7 gap-y-2">
            {helpItems.map((item) => (
              <span key={item} className="inline-flex items-center gap-2 text-sm font-semibold text-[#31536A]">
                <CheckCircle2 className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        {successMessage ? (
          <Alert variant="success">
            <AlertDescription>{successMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="tutor-message-body" className="font-semibold text-[#1C4966]">
            Message
          </Label>
          <Textarea
            id="tutor-message-body"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={`Hi ${preferredName}, I'm looking for Maths support for my daughter in Year 9. She needs help building confidence with algebra and preparing for end-of-year tests. We're usually free Mondays or Wednesdays after school.`}
            rows={6}
            maxLength={messageMaxLength}
            disabled={isPending}
            className="min-h-32 resize-y rounded-lg border-[#C8D6E2] text-[#102F45] placeholder:text-[#8A9BAA]"
          />
          <p className="text-xs text-[#52677A]">
            {message.length} / {messageMaxLength} characters
          </p>
          <p className="flex items-center gap-2 text-sm text-[#52677A]">
            <LockKeyhole className="h-4 w-4 text-[#31536A]" aria-hidden="true" />
            Your message will be sent through TutorSeekers.
          </p>
        </div>

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-end">
          <DialogClose asChild>
            <Button type="button" variant="ghost" className="text-[#102F45] hover:bg-[#EEF4FA]">
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={onSubmit}
            disabled={isPending || message.trim().length === 0}
            className="gap-2 rounded-xl bg-[#F15A24] px-7 py-6 text-white shadow-[0_10px_24px_rgba(241,90,36,0.24)] hover:bg-[#D94B1D]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {isPending ? "Sending..." : "Send enquiry"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showIntroPanel ? (
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <h2 className="text-lg font-semibold text-[#1c4966]">Send a message</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Introduce yourself and tell {preferredName} what you need help with.
          </p>
        </div>
      ) : null}

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="tutor-message-body">Message</Label>
        <Textarea
          id="tutor-message-body"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Tell the tutor about the student, subject, level, and what you want help with."
          rows={8}
          disabled={isPending}
        />
      </div>

      <div className="flex justify-end">
        <Button type="button" onClick={onSubmit} disabled={isPending || message.trim().length === 0}>
          {isPending ? "Sending..." : "Send message"}
        </Button>
      </div>
    </div>
  );
}
