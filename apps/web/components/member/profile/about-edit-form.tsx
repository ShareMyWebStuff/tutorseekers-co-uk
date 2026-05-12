"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  Lightbulb,
  Quote,
  ShieldCheck,
  Sparkles,
  UserRound
} from "lucide-react";

import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  discardAboutChanges,
  saveAboutValues,
  submitAboutForAdminReview,
  suggestAboutRewrite
} from "@/lib/member/about-actions";
import {
  ABOUT_YOU_MAX,
  EXPERIENCE_MAX,
  METHODS_MAX,
  aboutFormSchema,
  type AboutFormError,
  type AboutFormErrors,
  type AboutFormRejection,
  type AboutFormValues
} from "@/lib/member/about-schema";
import { memberProfileRoute } from "@/lib/member/profile-routes";

type AboutEditFormProps = {
  userId: number;
  initialValues: AboutFormValues;
  adminErrors: AboutFormValues;
  showAdminErrors: boolean;
  showTeachingSections?: boolean;
  aboutYouPlaceholder?: string;
  backHref?: string;
  parentStudentLayout?: boolean;
  tutorLayout?: boolean;
  onBackButtonStateChange?: (state: { onClick: () => void; disabled: boolean }) => void;
};

type TutorFieldConfig = {
  id: string;
  field: keyof AboutFormValues;
  label: string;
  badge: string;
  badgeClassName: string;
  description: string;
  placeholder: string;
  recommendation: string;
};

type RewriteSuggestions = Partial<Record<keyof AboutFormValues, string>>;

type RewriteMessages = Partial<Record<keyof AboutFormValues, string>>;

const tutorFieldConfigs: TutorFieldConfig[] = [
  {
    id: "about-about-you",
    field: "aboutYou",
    label: "About me",
    badge: "Recommended",
    badgeClassName: "bg-[#DFF7EF] text-[#0F766E]",
    description: "Introduce yourself, the subjects you teach and the type of students you help.",
    placeholder:
      "Example: I'm a friendly Maths tutor based in Woking. I help GCSE students build confidence, understand tricky topics and prepare for exams.",
    recommendation: "We recommend at least 100 characters (3-5 sentences)."
  },
  {
    id: "about-teaching-experience",
    field: "experience",
    label: "My teaching experience",
    badge: "Optional",
    badgeClassName: "bg-[#EEF4FA] text-[#52677A]",
    description: "Share your tutoring, teaching, mentoring or subject experience.",
    placeholder:
      "Example: I have 5 years' experience supporting KS3 and GCSE students. I've helped students improve their confidence, prepare for exams and strengthen core skills.",
    recommendation: "We recommend at least 100 characters (3-5 sentences)."
  },
  {
    id: "about-teaching-methods",
    field: "methods",
    label: "How I teach",
    badge: "Recommended",
    badgeClassName: "bg-[#DFF7EF] text-[#0F766E]",
    description: "Explain what lessons with you are like and how you support students.",
    placeholder:
      "Example: My lessons are structured, calm and focused on progress. I use clear explanations, worked examples and practice questions, then adapt each lesson to the student's needs.",
    recommendation: "We recommend at least 100 characters (3-5 sentences)."
  }
];

function getAboutFieldMax(fieldName: keyof AboutFormValues): number {
  if (fieldName === "experience") {
    return EXPERIENCE_MAX;
  }

  if (fieldName === "methods") {
    return METHODS_MAX;
  }

  return ABOUT_YOU_MAX;
}

const tutorWritingTips = [
  "Write in the first person",
  "Be friendly and professional",
  "Mention the subjects and levels you teach",
  "Explain how you help students improve",
  "Use short paragraphs",
  "Check spelling before saving"
];

function toValidationErrorsFromResult(errors: AboutFormErrors | undefined): AboutFormErrors {
  if (!errors) {
    return {};
  }

  return {
    aboutYou: errors.aboutYou,
    experience: errors.experience,
    methods: errors.methods
  };
}

function toValidationErrorsFromZod(
  parseResult: ReturnType<typeof aboutFormSchema.safeParse>
): AboutFormErrors {
  if (parseResult.success) {
    return {};
  }

  const validationErrors: AboutFormErrors = {};
  for (const issue of parseResult.error.issues) {
    const fieldName = issue.path[0];
    if (
      (fieldName === "aboutYou" ||
        fieldName === "experience" ||
        fieldName === "methods") &&
      !validationErrors[fieldName]
    ) {
      validationErrors[fieldName] = issue.message;
    }
  }

  return validationErrors;
}

function isAboutFormRejection(value: AboutFormError | undefined): value is AboutFormRejection {
  return typeof value === "object" && value !== null && "message" in value && "highlights" in value;
}

function AboutFieldFeedback({
  feedback,
  rewriteSuggestion,
  rewriteError,
  isRewriting = false,
  isSubmittingForAdminReview = false,
  onSuggestRewrite,
  onUseRewrite,
  onDiscardRewrite,
  onSubmitForAdminReview
}: {
  feedback: AboutFormError | undefined;
  rewriteSuggestion?: string;
  rewriteError?: string;
  isRewriting?: boolean;
  isSubmittingForAdminReview?: boolean;
  onSuggestRewrite?: (feedback: AboutFormRejection) => void;
  onUseRewrite?: () => void;
  onDiscardRewrite?: () => void;
  onSubmitForAdminReview?: () => void;
}) {
  if (!feedback) {
    return rewriteSuggestion ? (
      <RewriteSuggestionCard
        suggestion={rewriteSuggestion}
        onUseRewrite={onUseRewrite}
        onDiscardRewrite={onDiscardRewrite}
      />
    ) : null;
  }

  if (!isAboutFormRejection(feedback)) {
    return (
      <>
        <FieldErrorText message={feedback} />
        {rewriteSuggestion ? (
          <RewriteSuggestionCard
            suggestion={rewriteSuggestion}
            onUseRewrite={onUseRewrite}
            onDiscardRewrite={onDiscardRewrite}
          />
        ) : null}
      </>
    );
  }

  return (
    <div className="space-y-3">
      <div
        role="alert"
        className="rounded-lg border border-[#F4C98B] bg-[#FFF8EA] p-4 text-sm text-[#7A4A05]"
      >
        <p className="font-semibold">{feedback.message}</p>
        {feedback.highlights.length > 0 ? (
          <div className="mt-3 space-y-3">
            <p className="font-semibold">Areas to review:</p>
            {feedback.highlights.map((highlight, index) => (
              <div key={`${highlight.quote}-${index}`} className="rounded-md bg-white/70 p-3">
                <p className="font-medium text-[#102F45]">&ldquo;{highlight.quote}&rdquo;</p>
                <p className="mt-1">{highlight.reason}</p>
                {highlight.suggestion ? (
                  <p className="mt-1 font-medium">Suggestion: {highlight.suggestion}</p>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
        {onSuggestRewrite || onSubmitForAdminReview ? (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            {onSuggestRewrite ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => onSuggestRewrite(feedback)}
                disabled={isRewriting || isSubmittingForAdminReview}
                className="h-10 border-[#0F9F8F] bg-white text-[#0F766E] hover:bg-[#E6F4F1]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isRewriting ? "Writing suggestion..." : "Suggest rewrite"}
              </Button>
            ) : null}
            {onSubmitForAdminReview ? (
              <Button
                type="button"
                variant="outline"
                onClick={onSubmitForAdminReview}
                disabled={isRewriting || isSubmittingForAdminReview}
                className="h-10 border-[#C8D6E2] bg-white text-[#102F45] hover:bg-[#F8FAFC]"
              >
                {isSubmittingForAdminReview ? "Sending..." : "Send to admin review"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {rewriteError ? <FieldErrorText message={rewriteError} /> : null}
      {rewriteSuggestion ? (
        <RewriteSuggestionCard
          suggestion={rewriteSuggestion}
          onUseRewrite={onUseRewrite}
          onDiscardRewrite={onDiscardRewrite}
        />
      ) : null}
    </div>
  );
}

function RewriteSuggestionCard({
  suggestion,
  onUseRewrite,
  onDiscardRewrite
}: {
  suggestion: string;
  onUseRewrite?: () => void;
  onDiscardRewrite?: () => void;
}) {
  return (
    <div className="rounded-lg border border-[#B7E3DC] bg-[#E6F4F1] p-4 text-sm text-[#1C4966]">
      <div className="flex items-start gap-3">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[#102F45]">Suggested rewrite</p>
          <p className="mt-2 whitespace-pre-wrap leading-6">{suggestion}</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button type="button" onClick={onUseRewrite} className="h-10">
              Use this rewrite
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onDiscardRewrite}
              className="h-10 border-[#C8D6E2] bg-white text-[#102F45]"
            >
              Ignore suggestion
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutEditForm({
  userId,
  initialValues,
  adminErrors,
  showAdminErrors,
  showTeachingSections = true,
  aboutYouPlaceholder,
  backHref,
  parentStudentLayout = false,
  tutorLayout = false,
  onBackButtonStateChange
}: AboutEditFormProps) {
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();

  const [values, setValues] = useState<AboutFormValues>(initialValues);
  const [initialSnapshot, setInitialSnapshot] = useState<AboutFormValues>(initialValues);
  const [validationErrors, setValidationErrors] = useState<AboutFormErrors>({});
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);
  const [rewriteSuggestions, setRewriteSuggestions] = useState<RewriteSuggestions>({});
  const [rewriteErrors, setRewriteErrors] = useState<RewriteMessages>({});
  const [rewritingField, setRewritingField] = useState<keyof AboutFormValues | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [hasFailedSaveAttempt, setHasFailedSaveAttempt] = useState(false);
  const [isRewritePending, startRewriteTransition] = useTransition();
  const [isSubmittingForAdminReview, startAdminReviewTransition] = useTransition();

  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const backRoute = backHref ?? profileRoute;

  const normalizedValues = showTeachingSections
    ? values
    : { ...values, experience: "", methods: "" };
  const normalizedInitialSnapshot = showTeachingSections
    ? initialSnapshot
    : { ...initialSnapshot, experience: "", methods: "" };

  const isDirty =
    normalizedValues.aboutYou !== normalizedInitialSnapshot.aboutYou ||
    normalizedValues.experience !== normalizedInitialSnapshot.experience ||
    normalizedValues.methods !== normalizedInitialSnapshot.methods;

  function updateField(fieldName: keyof AboutFormValues, value: string) {
    setValidationErrors((previous) => {
      if (!previous[fieldName]) {
        return previous;
      }

      return {
        ...previous,
        [fieldName]: undefined
      };
    });
    setSubmissionError(null);
    setSubmissionSuccess(null);
    setRewriteErrors((previous) => ({
      ...previous,
      [fieldName]: undefined
    }));
    setRewriteSuggestions((previous) => ({
      ...previous,
      [fieldName]: undefined
    }));
    setHasFailedSaveAttempt(false);
    setValues((previous) => ({
      ...previous,
      [fieldName]: value
    }));
  }

  async function persistChanges(redirectAfterSave: boolean) {
    setSubmissionError(null);
    setSubmissionSuccess(null);

    const clientValidation = aboutFormSchema.safeParse(normalizedValues);
    if (!clientValidation.success) {
      setValidationErrors(toValidationErrorsFromZod(clientValidation));
      setHasFailedSaveAttempt(true);
      return;
    }

    setValidationErrors({});

    const result = await saveAboutValues(clientValidation.data);
    if (!result.ok) {
      setValidationErrors(toValidationErrorsFromResult(result.fieldErrors));
      setSubmissionError(result.message);
      setHasFailedSaveAttempt(true);
      return;
    }

    setValues(result.values);
    setInitialSnapshot(result.values);
    setValidationErrors({});
    setSubmissionError(null);
    setSubmissionSuccess(null);
    setHasFailedSaveAttempt(false);
    setShowUnsavedDialog(false);

    if (redirectAfterSave) {
      router.push(backRoute);
      return;
    }
  }

  function onSaveClick() {
    startTransition(() => {
      void persistChanges(true);
    });
  }

  function onSuggestRewrite(fieldName: keyof AboutFormValues, feedback: AboutFormRejection) {
    const text = normalizedValues[fieldName]?.trim() ?? "";
    if (text.length === 0) {
      setRewriteErrors((previous) => ({
        ...previous,
        [fieldName]: "Enter some text before requesting a rewrite."
      }));
      return;
    }

    setRewriteErrors((previous) => ({
      ...previous,
      [fieldName]: undefined
    }));
    setRewritingField(fieldName);

    startRewriteTransition(() => {
      void (async () => {
        const result = await suggestAboutRewrite({
          field: fieldName,
          text,
          feedback: {
            message: feedback.message,
            highlights: feedback.highlights
          }
        });

        if (!result.ok) {
          setRewriteErrors((previous) => ({
            ...previous,
            [fieldName]: result.message
          }));
          setRewritingField(null);
          return;
        }

        setRewriteSuggestions((previous) => ({
          ...previous,
          [fieldName]: result.rewrittenText
        }));
        setRewriteErrors((previous) => ({
          ...previous,
          [fieldName]: undefined
        }));
        setRewritingField(null);
      })();
    });
  }

  function onUseRewrite(fieldName: keyof AboutFormValues) {
    const suggestion = rewriteSuggestions[fieldName];
    if (!suggestion) {
      return;
    }

    updateField(fieldName, suggestion);
  }

  function onDiscardRewrite(fieldName: keyof AboutFormValues) {
    setRewriteSuggestions((previous) => ({
      ...previous,
      [fieldName]: undefined
    }));
  }

  function onSubmitForAdminReview() {
    setSubmissionError(null);
    setSubmissionSuccess(null);

    const clientValidation = aboutFormSchema.safeParse(normalizedValues);
    if (!clientValidation.success) {
      setValidationErrors(toValidationErrorsFromZod(clientValidation));
      setHasFailedSaveAttempt(true);
      return;
    }

    startAdminReviewTransition(() => {
      void (async () => {
        const result = await submitAboutForAdminReview(clientValidation.data);
        if (!result.ok) {
          setValidationErrors(toValidationErrorsFromResult(result.fieldErrors));
          setSubmissionError(result.message);
          setHasFailedSaveAttempt(true);
          return;
        }

        setValues(result.values);
        setInitialSnapshot(result.values);
        setValidationErrors({});
        setRewriteSuggestions({});
        setRewriteErrors({});
        setSubmissionError(null);
        setSubmissionSuccess("Your changes have been sent to the TutorSeekers team for admin review.");
        setHasFailedSaveAttempt(false);
      })();
    });
  }

  const onBackClick = useCallback(() => {
    if (!isDirty) {
      router.push(backRoute);
      return;
    }

    setShowUnsavedDialog(true);
  }, [backRoute, isDirty, router]);

  function onDiscardChanges() {
    startTransition(() => {
      void (async () => {
        setSubmissionError(null);
        const discardResult = await discardAboutChanges();
        if (!discardResult.ok) {
          setSubmissionError(discardResult.message);
          return;
        }

        setShowUnsavedDialog(false);
        router.push(backRoute);
      })();
    });
  }

  function onSaveFromDialog() {
    setShowUnsavedDialog(false);
    startTransition(() => {
      void persistChanges(true);
    });
  }

  useEffect(() => {
    onBackButtonStateChange?.({
      onClick: onBackClick,
      disabled: isSaving || isRewritePending || isSubmittingForAdminReview
    });
  }, [isSaving, isRewritePending, isSubmittingForAdminReview, onBackButtonStateChange, onBackClick]);

  if (tutorLayout) {
    return (
      <>
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm md:p-8">
            <header className="space-y-3">
              <h1 className="text-3xl font-semibold text-[#102F45]">About You</h1>
              <p className="text-sm text-[#31536A]">
                Tell students and parents what makes you a great tutor. These sections will appear on your public profile.
              </p>
              <div className="flex items-center gap-3 rounded-lg border border-[#B9D4F3] bg-[#F1F7FF] p-4 text-sm font-medium text-[#31536A]">
                <Info className="h-5 w-5 shrink-0 text-[#2F80ED]" aria-hidden="true" />
                You can complete one or more sections now and return later to edit.
              </div>
            </header>

            <div className="mt-7 space-y-7">
              {tutorFieldConfigs.map((config) => {
                const currentValue = values[config.field] ?? "";
                const validationMessage = validationErrors[config.field];
                const adminMessage = adminErrors[config.field];
                const fieldMax = getAboutFieldMax(config.field);

                return (
                  <div key={config.field} className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <Label htmlFor={config.id} className="text-base font-semibold text-[#102F45]">
                        {config.label}
                      </Label>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${config.badgeClassName}`}>
                        {config.badge}
                      </span>
                    </div>
                    <p className="text-sm text-[#31536A]">{config.description}</p>
                    <Textarea
                      id={config.id}
                      value={currentValue}
                      onChange={(event) => updateField(config.field, event.target.value)}
                      maxLength={fieldMax}
                      className="min-h-[132px] resize-y border-[#C8D6E2] text-base leading-7 text-[#102F45]"
                      placeholder={config.placeholder}
                    />
                    <AboutFieldFeedback
                      feedback={validationMessage}
                      rewriteSuggestion={rewriteSuggestions[config.field]}
                      rewriteError={rewriteErrors[config.field]}
                      isRewriting={rewritingField === config.field}
                      isSubmittingForAdminReview={isSubmittingForAdminReview}
                      onSuggestRewrite={(feedback) => onSuggestRewrite(config.field, feedback)}
                      onUseRewrite={() => onUseRewrite(config.field)}
                      onDiscardRewrite={() => onDiscardRewrite(config.field)}
                      onSubmitForAdminReview={onSubmitForAdminReview}
                    />
                    {showAdminErrors && adminMessage ? (
                      <FieldErrorText message={adminMessage} variant="rejection" />
                    ) : null}
                    <div className="flex flex-col gap-1 text-xs font-medium text-[#52677A] sm:flex-row sm:items-center sm:justify-between">
                      <p>{config.recommendation}</p>
                      <p className="sm:text-right">
                        {Math.min(currentValue.length, fieldMax).toLocaleString()} /{" "}
                        {fieldMax.toLocaleString()} characters
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {submissionError ? (
              <Alert variant="destructive" className="mt-6">
                <AlertDescription>{submissionError}</AlertDescription>
              </Alert>
            ) : null}
            {submissionSuccess ? (
              <Alert className="mt-6 border-[#B7E3DC] bg-[#E6F4F1] text-[#1C4966]">
                <AlertDescription>{submissionSuccess}</AlertDescription>
              </Alert>
            ) : null}
          </div>

          <aside className="space-y-5">
            <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DFF7EF] text-[#0F9F8F]">
                  <Lightbulb className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="text-xl font-semibold text-[#102F45]">Writing tips</h2>
              </div>
              <ul className="mt-5 space-y-3">
                {tutorWritingTips.map((tip) => (
                  <li key={tip} className="flex items-start gap-3 text-sm font-semibold text-[#102F45]">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 fill-[#159A63] text-white" aria-hidden="true" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-[#102F45]">Profile preview</h2>
              <p className="mt-2 text-sm text-[#31536A]">
                This is how students and parents will see your information.
              </p>

              <div className="mt-5 overflow-hidden rounded-lg border border-[#D9E2EC] bg-white">
                <div className="flex items-center gap-4 border-b border-[#E3E8EE] bg-[#F8FAFC] p-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E3E8EE] text-[#8AA0B4]">
                    <UserRound className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <div className="flex-1 space-y-2">
                    <span className="block h-3 w-28 rounded-full bg-[#D5DDE6]" />
                    <span className="block h-3 w-44 rounded-full bg-[#E3E8EE]" />
                  </div>
                </div>
                <div className="space-y-5 p-4">
                  {["About me", "My teaching experience", "How I teach"].map((section) => (
                    <div key={section} className="space-y-2">
                      <p className="text-sm font-semibold text-[#102F45]">{section}</p>
                      <span className="block h-2.5 rounded-full bg-[#D5DDE6]" />
                      <span className="block h-2.5 w-11/12 rounded-full bg-[#E3E8EE]" />
                      <span className="block h-2.5 w-4/5 rounded-full bg-[#E3E8EE]" />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => router.push(`/members/${userId}?returnTo=${encodeURIComponent(backRoute)}`)}
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#2F80ED]"
              >
                View full profile example
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>

        <div className="mt-5 flex flex-col gap-4 rounded-xl border border-[#D9E2EC] bg-white p-4 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-1 items-center gap-3 rounded-lg bg-[#F1F7FF] p-4 text-sm font-medium text-[#31536A]">
            <ShieldCheck className="h-6 w-6 shrink-0 text-[#1C4966]" aria-hidden="true" />
            A complete profile builds trust and helps students and parents choose you.
          </div>
          <div className="flex flex-col gap-3 sm:flex-row md:ml-auto">
            <Button
              type="button"
              onClick={onSaveClick}
              disabled={isSaving || isRewritePending || isSubmittingForAdminReview || !isDirty}
              className="h-12 min-w-40"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </div>

        <UnsavedChangesDialog
          open={showUnsavedDialog}
          isSaving={isSaving}
          onCancel={() => setShowUnsavedDialog(false)}
          onDiscard={onDiscardChanges}
          onSave={onSaveFromDialog}
          description={
            hasFailedSaveAttempt
              ? "Choose whether to discard your edits or stay on this page."
              : undefined
          }
          showSaveAction={!hasFailedSaveAttempt}
        />
      </>
    );
  }

  if (parentStudentLayout) {
    return (
      <>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
            <div className="space-y-2">
              <Label htmlFor="about-about-you" className="text-lg font-semibold text-[#102F45]">
                Tell tutors more about what you're looking for
              </Label>
              <p className="text-sm text-[#31536A]">
                Include any key details like topics, challenges, preferred days/times or anything else tutors should know.
              </p>
              <div className="relative">
                <Textarea
                  id="about-about-you"
                  value={values.aboutYou}
                  onChange={(event) => updateField("aboutYou", event.target.value)}
                  maxLength={ABOUT_YOU_MAX}
                  className="min-h-[210px] resize-y border-[#C8D6E2] pr-12 text-base leading-7 text-[#102F45]"
                  placeholder={aboutYouPlaceholder}
                />
                <CheckCircle2 className="absolute bottom-4 right-4 h-6 w-6 rounded-full bg-[#0F9F8F] text-white" aria-hidden="true" />
              </div>
              <AboutFieldFeedback feedback={validationErrors.aboutYou} />
              {showAdminErrors && adminErrors.aboutYou ? (
                <FieldErrorText message={adminErrors.aboutYou} variant="rejection" />
              ) : null}
              <p className="text-right text-sm text-[#52677A]">
                {Math.min(values.aboutYou.length, ABOUT_YOU_MAX).toLocaleString()} /{" "}
                {ABOUT_YOU_MAX.toLocaleString()} characters
              </p>
            </div>

            <div className="mt-6 flex items-center gap-3 rounded-lg border border-[#B7E3DC] bg-[#E6F4F1] p-4 text-sm font-medium text-[#31536A]">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
              Profiles with clear, detailed descriptions get more responses from tutors.
            </div>

            {submissionError ? (
              <Alert variant="destructive" className="mt-5">
                <AlertDescription>{submissionError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="mt-6 flex justify-end">
              <Button type="button" onClick={onSaveClick} disabled={isSaving || !isDirty}>
                {isSaving ? "Saving..." : "Save and improve my matches"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <Quote className="h-6 w-6 text-[#0F9F8F]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#102F45]">Example of a good description</h2>
              </div>
              <div className="mt-5 rounded-lg bg-[#DFF7EF] p-5 text-sm leading-7 text-[#1C4966]">
                Looking for a GCSE Maths tutor for Year 10. My daughter needs help with algebra and exam technique.
                She would like to build confidence and improve her grades. Prefer online lessons on weekday evenings or weekends.
              </div>
              <button
                type="button"
                className="mt-5 text-sm font-semibold text-[#0F766E] underline underline-offset-4"
                onClick={() =>
                  updateField(
                    "aboutYou",
                    "Looking for a GCSE Maths tutor for Year 10. My daughter needs help with algebra and exam technique. She would like to build confidence and improve her grades. Prefer online lessons on weekday evenings or weekends."
                  )
                }
              >
                Use this as inspiration
              </button>
            </div>
          </aside>
        </div>

        <UnsavedChangesDialog
          open={showUnsavedDialog}
          isSaving={isSaving}
          onCancel={() => setShowUnsavedDialog(false)}
          onDiscard={onDiscardChanges}
          onSave={onSaveFromDialog}
          description={
            hasFailedSaveAttempt
              ? "Choose whether to discard your edits or stay on this page."
              : undefined
          }
          showSaveAction={!hasFailedSaveAttempt}
        />
      </>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="about-about-you">About You</Label>
          <Textarea
            id="about-about-you"
            value={values.aboutYou}
            onChange={(event) => updateField("aboutYou", event.target.value)}
            maxLength={ABOUT_YOU_MAX}
            className="min-h-[180px]"
            placeholder={aboutYouPlaceholder}
          />
          <p className="text-right text-xs font-medium text-[#52677A]">
            {Math.min(values.aboutYou.length, ABOUT_YOU_MAX).toLocaleString()} /{" "}
            {ABOUT_YOU_MAX.toLocaleString()} characters
          </p>
          <AboutFieldFeedback feedback={validationErrors.aboutYou} />
          {showAdminErrors && adminErrors.aboutYou ? (
            <FieldErrorText message={adminErrors.aboutYou} variant="rejection" />
          ) : null}
        </div>

        {showTeachingSections ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="about-teaching-experience">Teaching Experience</Label>
              <Textarea
                id="about-teaching-experience"
                value={values.experience}
                onChange={(event) => updateField("experience", event.target.value)}
                maxLength={EXPERIENCE_MAX}
                className="min-h-[180px]"
              />
              <p className="text-right text-xs font-medium text-[#52677A]">
                {Math.min(values.experience.length, EXPERIENCE_MAX).toLocaleString()} /{" "}
                {EXPERIENCE_MAX.toLocaleString()} characters
              </p>
              <AboutFieldFeedback feedback={validationErrors.experience} />
              {showAdminErrors && adminErrors.experience ? (
                <FieldErrorText message={adminErrors.experience} variant="rejection" />
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="about-teaching-methods">Teaching Methods</Label>
              <Textarea
                id="about-teaching-methods"
                value={values.methods}
                onChange={(event) => updateField("methods", event.target.value)}
                maxLength={METHODS_MAX}
                className="min-h-[180px]"
              />
              <p className="text-right text-xs font-medium text-[#52677A]">
                {Math.min(values.methods.length, METHODS_MAX).toLocaleString()} /{" "}
                {METHODS_MAX.toLocaleString()} characters
              </p>
              <AboutFieldFeedback feedback={validationErrors.methods} />
              {showAdminErrors && adminErrors.methods ? (
                <FieldErrorText message={adminErrors.methods} variant="rejection" />
              ) : null}
            </div>
          </>
        ) : null}

        {submissionError ? (
          <Alert variant="destructive">
            <AlertDescription>{submissionError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" onClick={onSaveClick} disabled={isSaving || !isDirty}>
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        isSaving={isSaving}
        onCancel={() => setShowUnsavedDialog(false)}
        onDiscard={onDiscardChanges}
        onSave={onSaveFromDialog}
        description={
          hasFailedSaveAttempt
            ? "Choose whether to discard your edits or stay on this page."
            : undefined
        }
        showSaveAction={!hasFailedSaveAttempt}
      />
    </>
  );
}
