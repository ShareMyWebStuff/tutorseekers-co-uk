"use client";

import { useState, useTransition } from "react";

import { sendTutorMessageForSession } from "@/lib/member/public-tutor-actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
