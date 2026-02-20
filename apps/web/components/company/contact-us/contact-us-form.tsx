"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ZodError } from "zod";

import { submitContactUs } from "@/app/company/contact-us/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { contactUsSchema, type ContactUsInput } from "@/lib/contact-us-schema";

export function ContactUsForm() {
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const form = useForm<ContactUsInput>({
    resolver: zodResolver(contactUsSchema),
    defaultValues: {
      name: "",
      email: "",
      message: ""
    },
    mode: "onSubmit",
    reValidateMode: "onSubmit"
  });

  async function onSubmit(values: ContactUsInput) {
    setSubmitted(false);
    setSubmissionError(null);
    setIsSending(true);

    try {
      const result = await submitContactUs(values);

      if (!result.ok) {
        setSubmissionError(result.error);
        return;
      }

      setSubmitted(true);
      form.reset(
        {
          name: "",
          email: "",
          message: ""
        },
        {
          keepErrors: false,
          keepDirty: false,
          keepTouched: false,
          keepIsSubmitted: false,
          keepSubmitCount: false
        }
      );
    } finally {
      setIsSending(false);
    }
  }

  function applyZodIssues(error: ZodError) {
    form.clearErrors();

    for (const issue of error.issues) {
      const field = issue.path[0];
      if (field === "name" || field === "email" || field === "message") {
        form.setError(field, { type: "manual", message: issue.message });
      }
    }
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(false);
    setSubmissionError(null);
    form.clearErrors();

    try {
      await form.handleSubmit(onSubmit)(event);
    } catch (error) {
      setIsSending(false);

      if (error instanceof ZodError) {
        applyZodIssues(error);
        return;
      }

      console.error("[contact-us] unexpected submit error", error);
      setSubmissionError("Please check the form fields and try again.");
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleFormSubmit} noValidate>
      <div className="space-y-2">
        <label htmlFor="contact-name" className="text-sm font-medium text-foreground">
          Name
        </label>
        <Input
          id="contact-name"
          maxLength={100}
          autoComplete="name"
          {...form.register("name")}
        />
        {form.formState.errors.name ? (
          <p className="text-sm text-error">{form.formState.errors.name.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-email" className="text-sm font-medium text-foreground">
          Email
        </label>
        <Input
          id="contact-email"
          type="email"
          maxLength={255}
          autoComplete="email"
          {...form.register("email")}
        />
        {form.formState.errors.email ? (
          <p className="text-sm text-error">{form.formState.errors.email.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-message" className="text-sm font-medium text-foreground">
          Message
        </label>
        <Textarea
          id="contact-message"
          rows={8}
          maxLength={2000}
          placeholder="Tell us how we can help..."
          {...form.register("message")}
        />
        <div className="flex items-center justify-between">
          {form.formState.errors.message ? (
            <p className="text-sm text-error">{form.formState.errors.message.message}</p>
          ) : (
            <span />
          )}
          <p className="text-xs text-muted-foreground">
            {(form.watch("message")?.length ?? 0)}/2000
          </p>
        </div>
      </div>

      {submitted ? (
        <Alert variant="success">
          <AlertDescription>Thanks - your message has been sent.</AlertDescription>
        </Alert>
      ) : null}

      {submissionError ? (
        <Alert variant="destructive">
          <AlertDescription>{submissionError}</AlertDescription>
        </Alert>
      ) : null}

      <Button type="submit" disabled={isSending} className="w-full sm:w-auto">
        <Send className="mr-2 h-4 w-4" />
        {isSending ? "Sending..." : "Send message"}
      </Button>
    </form>
  );
}
