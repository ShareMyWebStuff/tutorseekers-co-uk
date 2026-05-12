"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ComponentType
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Car,
  Check,
  GraduationCap,
  Globe2,
  Home,
  Info,
  Lightbulb,
  Monitor,
  Mail,
  MapPin,
  Phone,
  School,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  X
} from "lucide-react";

import { FieldErrorText } from "@/components/member/profile/field-error-text";
import { UnsavedChangesDialog } from "@/components/member/profile/unsaved-changes-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Separator } from "@/components/ui/separator";
import {
  discardProfileOverviewChanges,
  saveProfileOverviewValues,
  submitProfileTitleForAdminReview,
  suggestProfileTitleRewrite,
  type ProfileTitleFeedback
} from "@/lib/member/profile-overview-actions";
import type { ProfileOverviewCountryOption } from "@/lib/member/profile-overview-data";
import {
  PROFILE_TITLE_MAX,
  MOBILE_MAX,
  PHONE_MAX,
  TUTORING_YES_NO_OPTIONS,
  TUTOR_TRAVEL_OPTIONS,
  profileOverviewFormSchema,
  profileOverviewParentStudentFormSchema,
  type ProfileOverviewFormErrors,
  type ProfileOverviewParentStudentFormValues,
  type ProfileOverviewFormValues
} from "@/lib/member/profile-overview-schema";
import {
  memberProfileRoute
} from "@/lib/member/profile-routes";

type ProfileOverviewFormProps = {
  userId: number;
  initialValues: ProfileOverviewFormValues;
  profileTitleError: string | null;
  countryOptions: ProfileOverviewCountryOption[];
  showParentStudentFieldsOnly?: boolean;
  parentStudentLayout?: boolean;
  onBackButtonStateChange?: (state: { onClick: () => void; disabled: boolean }) => void;
};

const tutorOverviewInputClassName = "h-11 rounded-lg border-[#c8d6e2] bg-white text-[#102F45]";
const tutorOverviewSelectTriggerClassName = "h-11 rounded-lg border-[#c8d6e2] bg-white text-[#102F45]";
const tutorProfileTitleErrorInputClassName =
  "h-11 rounded-lg border-[#ef4444] bg-white text-[#102F45] focus-visible:ring-[#ef4444]";

function toValidationErrorsFromResult(errors: ProfileOverviewFormErrors | undefined): ProfileOverviewFormErrors {
  if (!errors) {
    return {};
  }

  return {
    profileTitle: errors.profileTitle,
    preferredName: errors.preferredName,
    title: errors.title,
    firstName: errors.firstName,
    lastName: errors.lastName,
    phone: errors.phone,
    mobile: errors.mobile,
    address1: errors.address1,
    address2: errors.address2,
    town: errors.town,
    county: errors.county,
    postcode: errors.postcode,
    countryId: errors.countryId,
    tutorsHome: errors.tutorsHome,
    tutorTravels: errors.tutorTravels,
    tutorOnline: errors.tutorOnline,
    teacher: errors.teacher,
    student: errors.student,
    degree: errors.degree
  };
}

function toValidationErrorsFromZod(issues: { path: ReadonlyArray<PropertyKey>; message: string }[]): ProfileOverviewFormErrors {
  const fieldErrors: ProfileOverviewFormErrors = {};
  for (const issue of issues) {
    const fieldName = issue.path[0];
    if (typeof fieldName !== "string" || fieldErrors[fieldName as keyof ProfileOverviewFormErrors]) {
      continue;
    }

    if (
      fieldName === "profileTitle" ||
      fieldName === "preferredName" ||
      fieldName === "title" ||
      fieldName === "firstName" ||
      fieldName === "lastName" ||
      fieldName === "phone" ||
      fieldName === "mobile" ||
      fieldName === "address1" ||
      fieldName === "address2" ||
      fieldName === "town" ||
      fieldName === "county" ||
      fieldName === "postcode" ||
      fieldName === "countryId" ||
      fieldName === "tutorsHome" ||
      fieldName === "tutorTravels" ||
      fieldName === "tutorOnline" ||
      fieldName === "teacher" ||
      fieldName === "student" ||
      fieldName === "degree"
    ) {
      fieldErrors[fieldName] = issue.message;
    }
  }

  return fieldErrors;
}

function haveValuesChanged(current: ProfileOverviewFormValues, initial: ProfileOverviewFormValues): boolean {
  return (
    current.profileTitle !== initial.profileTitle ||
    current.preferredName !== initial.preferredName ||
    current.title !== initial.title ||
    current.firstName !== initial.firstName ||
    current.lastName !== initial.lastName ||
    current.phone !== initial.phone ||
    current.mobile !== initial.mobile ||
    current.address1 !== initial.address1 ||
    current.address2 !== initial.address2 ||
    current.town !== initial.town ||
    current.county !== initial.county ||
    current.postcode !== initial.postcode ||
    current.countryId !== initial.countryId ||
    current.tutorsHome !== initial.tutorsHome ||
    current.tutorTravels !== initial.tutorTravels ||
    current.tutorOnline !== initial.tutorOnline ||
    current.teacher !== initial.teacher ||
    current.student !== initial.student ||
    current.degree !== initial.degree
  );
}

function toParentStudentEditableValues(
  values: ProfileOverviewFormValues
): ProfileOverviewParentStudentFormValues {
  return {
    profileTitle: values.profileTitle,
    preferredName: values.preferredName,
    town: values.town,
    postcode: values.postcode,
    countryId: values.countryId
  };
}

function mergeParentStudentEditableValues(
  base: ProfileOverviewFormValues,
  values: ProfileOverviewParentStudentFormValues
): ProfileOverviewFormValues {
  return {
    ...base,
    ...values
  };
}

function ProfileVisibilityBadge({
  children,
  tone = "grey"
}: {
  children: React.ReactNode;
  tone?: "teal" | "grey";
}) {
  const className =
    tone === "teal"
      ? "border-[#B7E3DC] bg-[#E6F4F1] text-[#0F766E]"
      : "border-[#D9E2EC] bg-[#F0F4F7] text-[#31536A]";

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

function TutorOverviewSectionHeader({
  icon: Icon,
  title,
  description
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#0F9F8F]" aria-hidden="true" />
      <h2 className="text-base font-semibold text-[#102F45]">{title}</h2>
      {description ? <p className="text-xs text-[#52677A]">{description}</p> : null}
    </div>
  );
}

function ProfileTitleGuidanceItem({
  children,
  icon: Icon,
  tone = "teal"
}: {
  children: React.ReactNode;
  icon: ComponentType<{ className?: string }>;
  tone?: "teal" | "red";
}) {
  return (
    <li className="flex gap-2">
      <Icon
        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
          tone === "red" ? "text-[#d93b3b]" : "text-[#0F9F8F]"
        }`}
        aria-hidden="true"
      />
      <span>{children}</span>
    </li>
  );
}

type UpdateProfileOverviewField = <K extends keyof ProfileOverviewFormValues>(
  fieldName: K,
  value: ProfileOverviewFormValues[K]
) => void;

const TutorProfileTitleGuidance = memo(function TutorProfileTitleGuidance() {
  return (
    <div className="rounded-xl border border-[#B7E3DC] bg-[#E6F4F1] p-5 text-sm text-[#1C4966]">
      <p className="font-semibold text-[#102F45]">What your profile title is for</p>
      <p className="mt-1">
        Your profile title is the short headline families see first. It should quickly
        explain what you teach, who you teach, and what makes your tutoring helpful.
      </p>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <div className="md:border-r md:border-[#B7E3DC] md:pr-5">
          <p className="font-semibold text-[#102F45]">Good profile titles are:</p>
          <ul className="mt-3 space-y-2">
            <ProfileTitleGuidanceItem icon={Check}>Clear, short, and specific</ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={Check}>
              Written in professional, trustworthy language
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={Check}>
              Focused on your subject, level, or tutoring style
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={Check}>
              Easy for a parent or student to understand at a glance
            </ProfileTitleGuidanceItem>
          </ul>
        </div>
        <div className="md:border-r md:border-[#B7E3DC] md:pr-5">
          <p className="font-semibold text-[#102F45]">Your title may be rejected if it:</p>
          <ul className="mt-3 space-y-2">
            <ProfileTitleGuidanceItem icon={X} tone="red">
              Is too long or reads like a full sentence
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={X} tone="red">
              Contains spelling, grammar, or punctuation mistakes
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={X} tone="red">
              Sounds exaggerated, promotional, or sales-focused
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={X} tone="red">
              Includes contact details, links, prices, discounts, or offers
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={X} tone="red">
              Makes guarantees or claims that cannot be verified
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={X} tone="red">
              Uses misleading, offensive, or inappropriate wording
            </ProfileTitleGuidanceItem>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-[#102F45]">Examples of good titles:</p>
          <ul className="mt-3 space-y-2">
            <ProfileTitleGuidanceItem icon={Star}>Friendly GCSE Maths Tutor</ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={Star}>
              Experienced Algebra Tutor for Secondary Students
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={Star}>
              Patient Maths Tutor Helping Build Confidence
            </ProfileTitleGuidanceItem>
            <ProfileTitleGuidanceItem icon={Star}>
              Primary and Secondary Maths Tutor
            </ProfileTitleGuidanceItem>
          </ul>
        </div>
      </div>
    </div>
  );
});

function ProfileTitleRewriteSuggestionCard({
  suggestion,
  onUseRewrite,
  onDiscardRewrite
}: {
  suggestion: string;
  onUseRewrite: () => void;
  onDiscardRewrite: () => void;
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

function ProfileTitleFeedbackCard({
  feedback,
  rewriteSuggestion,
  rewriteError,
  isRewriting,
  isSubmittingForAdminReview,
  onSuggestRewrite,
  onUseRewrite,
  onDiscardRewrite,
  onSubmitForAdminReview
}: {
  feedback: ProfileTitleFeedback;
  rewriteSuggestion?: string;
  rewriteError?: string;
  isRewriting: boolean;
  isSubmittingForAdminReview: boolean;
  onSuggestRewrite: () => void;
  onUseRewrite: () => void;
  onDiscardRewrite: () => void;
  onSubmitForAdminReview: () => void;
}) {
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
        ) : (
          <p className="mt-2">
            You can edit it yourself, use a rewrite suggestion, or send it to the team for review.
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            onClick={onSuggestRewrite}
            disabled={isRewriting || isSubmittingForAdminReview}
            className="h-10 border-[#0F9F8F] bg-white text-[#0F766E] hover:bg-[#E6F4F1]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isRewriting ? "Writing suggestion..." : "Suggest rewrite"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onSubmitForAdminReview}
            disabled={isRewriting || isSubmittingForAdminReview}
            className="h-10 border-[#C8D6E2] bg-white text-[#102F45] hover:bg-[#F8FAFC]"
          >
            {isSubmittingForAdminReview ? "Sending..." : "Send to admin review"}
          </Button>
        </div>
      </div>
      {rewriteError ? <FieldErrorText message={rewriteError} /> : null}
      {rewriteSuggestion ? (
        <ProfileTitleRewriteSuggestionCard
          suggestion={rewriteSuggestion}
          onUseRewrite={onUseRewrite}
          onDiscardRewrite={onDiscardRewrite}
        />
      ) : null}
    </div>
  );
}

const TutorProfileTitleSection = memo(function TutorProfileTitleSection({
  profileTitle,
  visibleError,
  visibleErrorVariant,
  feedback,
  rewriteSuggestion,
  rewriteError,
  isRewriting,
  isSubmittingForAdminReview,
  onFieldChange,
  onSuggestRewrite,
  onUseRewrite,
  onDiscardRewrite,
  onSubmitForAdminReview
}: {
  profileTitle: string;
  visibleError: string | null | undefined;
  visibleErrorVariant: "validation" | "rejection";
  feedback: ProfileTitleFeedback | null;
  rewriteSuggestion?: string;
  rewriteError?: string;
  isRewriting: boolean;
  isSubmittingForAdminReview: boolean;
  onFieldChange: UpdateProfileOverviewField;
  onSuggestRewrite: () => void;
  onUseRewrite: () => void;
  onDiscardRewrite: () => void;
  onSubmitForAdminReview: () => void;
}) {
  const profileTitleInputClassName = visibleError
    ? tutorProfileTitleErrorInputClassName
    : tutorOverviewInputClassName;

  return (
    <section className="space-y-4">
      <TutorOverviewSectionHeader icon={UserRound} title="1. Basic profile information" />

      <div className="space-y-2">
        <Label htmlFor="profile-title">Profile Title</Label>
        <Input
          id="profile-title"
          name="tutor-profile-title"
          value={profileTitle}
          onChange={(event) => onFieldChange("profileTitle", event.target.value)}
          maxLength={PROFILE_TITLE_MAX}
          placeholder="e.g. Friendly, experienced Maths tutor"
          autoComplete="off"
          data-lpignore="true"
          data-1p-ignore="true"
          className={profileTitleInputClassName}
        />
        {feedback ? (
          <ProfileTitleFeedbackCard
            feedback={feedback}
            rewriteSuggestion={rewriteSuggestion}
            rewriteError={rewriteError}
            isRewriting={isRewriting}
            isSubmittingForAdminReview={isSubmittingForAdminReview}
            onSuggestRewrite={onSuggestRewrite}
            onUseRewrite={onUseRewrite}
            onDiscardRewrite={onDiscardRewrite}
            onSubmitForAdminReview={onSubmitForAdminReview}
          />
        ) : visibleError ? (
          <div className="space-y-1 rounded-lg bg-[#fff7f7] px-3 py-2">
            <p className="flex items-start gap-2 text-sm font-medium text-[#d93b3b]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {visibleError}
            </p>
            {visibleErrorVariant === "rejection" ? (
              <p className="pl-6 text-sm text-[#d93b3b]">
                Avoid full sentences or promotional wording.
              </p>
            ) : null}
          </div>
        ) : null}
        {!feedback && rewriteSuggestion ? (
          <ProfileTitleRewriteSuggestionCard
            suggestion={rewriteSuggestion}
            onUseRewrite={onUseRewrite}
            onDiscardRewrite={onDiscardRewrite}
          />
        ) : null}
        {!feedback && rewriteError ? <FieldErrorText message={rewriteError} /> : null}
        <p className="flex items-start gap-2 text-xs text-[#52677A]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Families will see this as your headline. Keep it short, professional, and focused on
          what you teach.
        </p>
      </div>

      <TutorProfileTitleGuidance />
    </section>
  );
});

const TutorPreferencesSection = memo(function TutorPreferencesSection({
  values,
  errors,
  onFieldChange
}: {
  values: Pick<
    ProfileOverviewFormValues,
    "tutorsHome" | "tutorTravels" | "tutorOnline" | "teacher" | "student" | "degree"
  >;
  errors: Pick<
    ProfileOverviewFormErrors,
    "tutorsHome" | "tutorTravels" | "tutorOnline" | "teacher" | "student" | "degree"
  >;
  onFieldChange: UpdateProfileOverviewField;
}) {
  return (
    <section className="space-y-4">
      <TutorOverviewSectionHeader
        icon={GraduationCap}
        title="2. Tutoring preferences"
        description="Help families know how you prefer to tutor."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="tutors-home" className="flex items-center gap-2">
            <Home className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
            Tutor from home
          </Label>
          <Select value={values.tutorsHome} onValueChange={(value) => onFieldChange("tutorsHome", value)}>
            <SelectTrigger id="tutors-home" className={tutorOverviewSelectTriggerClassName}>
              <SelectValue placeholder="Select option" />
            </SelectTrigger>
            <SelectContent>
              {TUTORING_YES_NO_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.tutorsHome ? <FieldErrorText message={errors.tutorsHome} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="tutor-travels" className="flex items-center gap-2">
            <Car className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
            Travel to students
          </Label>
          <Select value={values.tutorTravels} onValueChange={(value) => onFieldChange("tutorTravels", value)}>
            <SelectTrigger id="tutor-travels" className={tutorOverviewSelectTriggerClassName}>
              <SelectValue placeholder="Select option" />
            </SelectTrigger>
            <SelectContent>
              {TUTOR_TRAVEL_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.tutorTravels ? <FieldErrorText message={errors.tutorTravels} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="tutor-online" className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
            Tutor online
          </Label>
          <Select value={values.tutorOnline} onValueChange={(value) => onFieldChange("tutorOnline", value)}>
            <SelectTrigger id="tutor-online" className={tutorOverviewSelectTriggerClassName}>
              <SelectValue placeholder="Select option" />
            </SelectTrigger>
            <SelectContent>
              {TUTORING_YES_NO_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.tutorOnline ? <FieldErrorText message={errors.tutorOnline} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="teacher" className="flex items-center gap-2">
            <School className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
            Qualified teacher
          </Label>
          <Select value={values.teacher} onValueChange={(value) => onFieldChange("teacher", value)}>
            <SelectTrigger id="teacher" className={tutorOverviewSelectTriggerClassName}>
              <SelectValue placeholder="Select option" />
            </SelectTrigger>
            <SelectContent>
              {TUTORING_YES_NO_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.teacher ? <FieldErrorText message={errors.teacher} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="student" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
            Currently in education
          </Label>
          <Select value={values.student} onValueChange={(value) => onFieldChange("student", value)}>
            <SelectTrigger id="student" className={tutorOverviewSelectTriggerClassName}>
              <SelectValue placeholder="Select option" />
            </SelectTrigger>
            <SelectContent>
              {TUTORING_YES_NO_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.student ? <FieldErrorText message={errors.student} /> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="degree" className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[#0F9F8F]" aria-hidden="true" />
            Has a degree
          </Label>
          <Select value={values.degree} onValueChange={(value) => onFieldChange("degree", value)}>
            <SelectTrigger id="degree" className={tutorOverviewSelectTriggerClassName}>
              <SelectValue placeholder="Select option" />
            </SelectTrigger>
            <SelectContent>
              {TUTORING_YES_NO_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.degree ? <FieldErrorText message={errors.degree} /> : null}
        </div>
      </div>
    </section>
  );
});

export function ProfileOverviewForm({
  userId,
  initialValues,
  profileTitleError,
  countryOptions,
  showParentStudentFieldsOnly = false,
  parentStudentLayout = false,
  onBackButtonStateChange
}: ProfileOverviewFormProps) {
  const router = useRouter();
  const [isSaving, startTransition] = useTransition();
  const [isRewritePending, startRewriteTransition] = useTransition();
  const [isSubmittingForAdminReview, startAdminReviewTransition] = useTransition();

  const [values, setValues] = useState<ProfileOverviewFormValues>(initialValues);
  const [initialSnapshot, setInitialSnapshot] = useState<ProfileOverviewFormValues>(initialValues);
  const [validationErrors, setValidationErrors] = useState<ProfileOverviewFormErrors>({});
  const [profileTitleFeedback, setProfileTitleFeedback] = useState<ProfileTitleFeedback | null>(
    profileTitleError
      ? {
          message: profileTitleError,
          highlights: []
        }
      : null
  );
  const [profileTitleRewriteSuggestion, setProfileTitleRewriteSuggestion] = useState<string | undefined>();
  const [profileTitleRewriteError, setProfileTitleRewriteError] = useState<string | undefined>();
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [hasFailedSaveAttempt, setHasFailedSaveAttempt] = useState(false);

  const profileRoute = useMemo(() => memberProfileRoute(userId), [userId]);
  const normalizedValues = showParentStudentFieldsOnly
    ? mergeParentStudentEditableValues(initialSnapshot, toParentStudentEditableValues(values))
    : values;
  const isDirty = haveValuesChanged(normalizedValues, initialSnapshot);
  const isDirtyRef = useRef(isDirty);
  const visibleProfileTitleError = validationErrors.profileTitle ?? profileTitleError;
  const visibleProfileTitleErrorVariant =
    validationErrors.profileTitle || !profileTitleError ? "validation" : "rejection";

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  const updateField = useCallback<UpdateProfileOverviewField>((fieldName, value) => {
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
    setHasFailedSaveAttempt(false);
    if (fieldName === "profileTitle") {
      setProfileTitleFeedback(null);
      setProfileTitleRewriteSuggestion(undefined);
      setProfileTitleRewriteError(undefined);
    }
    setValues((previous) => ({
      ...previous,
      [fieldName]: value
    }));
  }, []);

  async function persistChanges(redirectAfterSave: boolean) {
    setSubmissionError(null);
    setSubmissionSuccess(null);

    const result = (() => {
      if (showParentStudentFieldsOnly) {
        const parentStudentValidation = profileOverviewParentStudentFormSchema.safeParse(
          toParentStudentEditableValues(values)
        );

        if (!parentStudentValidation.success) {
          setValidationErrors(toValidationErrorsFromZod(parentStudentValidation.error.issues));
          setHasFailedSaveAttempt(true);
          return null;
        }

        setValidationErrors({});

        return saveProfileOverviewValues(
          mergeParentStudentEditableValues(initialSnapshot, parentStudentValidation.data)
        );
      }

      const clientValidation = profileOverviewFormSchema.safeParse(values);
      if (!clientValidation.success) {
        setValidationErrors(toValidationErrorsFromZod(clientValidation.error.issues));
        setHasFailedSaveAttempt(true);
        return null;
      }

      setValidationErrors({});

      return saveProfileOverviewValues(clientValidation.data);
    })();

    if (!result) {
      return;
    }

    const saveResult = await result;
    if (!saveResult.ok) {
      setValidationErrors(toValidationErrorsFromResult(saveResult.fieldErrors));
      setProfileTitleFeedback(saveResult.profileTitleFeedback ?? null);
      setSubmissionError(saveResult.message);
      setHasFailedSaveAttempt(true);
      return;
    }

    setValues(saveResult.values);
    setInitialSnapshot(saveResult.values);
    setValidationErrors({});
    setProfileTitleFeedback(null);
    setProfileTitleRewriteSuggestion(undefined);
    setProfileTitleRewriteError(undefined);
    setSubmissionError(null);
    setSubmissionSuccess("Your profile details have been saved.");
    setHasFailedSaveAttempt(false);
    setShowUnsavedDialog(false);

    if (redirectAfterSave) {
      router.push(profileRoute);
    }
  }

  function onSaveClick() {
    startTransition(() => {
      void persistChanges(true);
    });
  }

  const onBackClick = useCallback(() => {
    if (!isDirtyRef.current) {
      router.push(profileRoute);
      return;
    }

    setShowUnsavedDialog(true);
  }, [profileRoute, router]);

  function onDiscardChanges() {
    startTransition(() => {
      void (async () => {
        setSubmissionError(null);
        const discardResult = await discardProfileOverviewChanges();
        if (!discardResult.ok) {
          setSubmissionError(discardResult.message);
          return;
        }

        setShowUnsavedDialog(false);
        router.push(profileRoute);
      })();
    });
  }

  function onSaveFromDialog() {
    setShowUnsavedDialog(false);
    startTransition(() => {
      void persistChanges(true);
    });
  }

  function onSuggestProfileTitleRewrite() {
    const titleText = values.profileTitle.trim();
    if (titleText.length === 0) {
      setProfileTitleRewriteError("Enter a profile title before requesting a rewrite.");
      return;
    }

    setProfileTitleRewriteError(undefined);
    startRewriteTransition(() => {
      void (async () => {
        const result = await suggestProfileTitleRewrite({
          text: titleText,
          feedback: profileTitleFeedback ?? undefined
        });

        if (!result.ok) {
          setProfileTitleRewriteError(result.message);
          return;
        }

        setProfileTitleRewriteSuggestion(result.rewrittenText);
      })();
    });
  }

  function onUseProfileTitleRewrite() {
    if (!profileTitleRewriteSuggestion) {
      return;
    }

    setValues((previous) => ({
      ...previous,
      profileTitle: profileTitleRewriteSuggestion
    }));
    setValidationErrors((previous) => ({
      ...previous,
      profileTitle: undefined
    }));
    setProfileTitleFeedback(null);
    setProfileTitleRewriteSuggestion(undefined);
    setProfileTitleRewriteError(undefined);
    setSubmissionError(null);
    setSubmissionSuccess(null);
    setHasFailedSaveAttempt(false);
  }

  function onDiscardProfileTitleRewrite() {
    setProfileTitleRewriteSuggestion(undefined);
    setProfileTitleRewriteError(undefined);
  }

  function onSubmitProfileTitleForAdminReview() {
    const titleText = values.profileTitle.trim();
    setSubmissionError(null);
    setSubmissionSuccess(null);
    setProfileTitleRewriteError(undefined);

    startAdminReviewTransition(() => {
      void (async () => {
        const result = await submitProfileTitleForAdminReview({
          profileTitle: titleText
        });

        if (!result.ok) {
          setValidationErrors(toValidationErrorsFromResult(result.fieldErrors));
          setSubmissionError(result.message);
          return;
        }

        setProfileTitleFeedback(null);
        setProfileTitleRewriteSuggestion(undefined);
        setProfileTitleRewriteError(undefined);
        setValidationErrors((previous) => ({
          ...previous,
          profileTitle: undefined
        }));
        setSubmissionSuccess(result.message);
        setShowUnsavedDialog(false);
        setHasFailedSaveAttempt(false);
      })();
    });
  }

  useEffect(() => {
    onBackButtonStateChange?.({
      onClick: onBackClick,
      disabled: isSaving || isRewritePending || isSubmittingForAdminReview
    });
  }, [isSaving, isRewritePending, isSubmittingForAdminReview, onBackButtonStateChange, onBackClick]);

  if (parentStudentLayout) {
    const titleCharacterCount = Math.min(values.profileTitle.length, 80);

    return (
      <>
        <div className="rounded-xl border border-[#D9E2EC] bg-white p-6 shadow-sm">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="profile-title" className="text-base font-semibold text-[#102F45]">
                  Short summary
                </Label>
                <ProfileVisibilityBadge>Shown to tutors</ProfileVisibilityBadge>
              </div>
              <p className="text-sm text-[#31536A]">This is the first thing tutors see when browsing profiles.</p>
              <Input
                id="profile-title"
                name="profile-title"
                value={values.profileTitle}
                onChange={(event) => updateField("profileTitle", event.target.value)}
                maxLength={80}
                placeholder="e.g. Looking for a GCSE Maths tutor in Byfleet"
                autoComplete="off"
                data-lpignore="true"
                data-1p-ignore="true"
              />
              {visibleProfileTitleError ? (
                <FieldErrorText
                  message={visibleProfileTitleError}
                  variant={visibleProfileTitleErrorVariant}
                />
              ) : null}
              <div className="flex flex-col gap-2 text-sm text-[#52677A] sm:flex-row sm:items-center sm:justify-between">
                <p>Keep it short and clear - include the subject, level and what you're looking for.</p>
                <p>{titleCharacterCount} / 80 characters</p>
              </div>
            </div>

            <div className="rounded-lg border border-[#B7E3DC] bg-[#E6F4F1] p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="flex items-center gap-3 text-sm font-semibold text-[#1C4966]">
                  <Lightbulb className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
                  Examples:
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Looking for GCSE Maths tutor in Byfleet",
                    "Need help with A-Level Physics",
                    "Primary English tutor for Year 5"
                  ].map((example) => (
                    <button
                      key={example}
                      type="button"
                      className="rounded-full border border-[#C8D6E2] bg-white px-3 py-1 text-sm font-medium text-[#1C4966]"
                      onClick={() => updateField("profileTitle", example)}
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Label htmlFor="preferred-name" className="text-base font-semibold text-[#102F45]">
                    Display name
                  </Label>
                  <ProfileVisibilityBadge>Shown to tutors</ProfileVisibilityBadge>
                </div>
                <p className="text-sm text-[#31536A]">This is the name tutors will see.</p>
                <div className="relative">
                  <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52677A]" aria-hidden="true" />
                  <Input
                    id="preferred-name"
                    value={values.preferredName}
                    onChange={(event) => updateField("preferredName", event.target.value)}
                    maxLength={50}
                    className="pl-10"
                  />
                </div>
                {validationErrors.preferredName ? (
                  <FieldErrorText message={validationErrors.preferredName} />
                ) : null}
                <p className="text-sm text-[#52677A]">Use a name you're comfortable with tutors seeing.</p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Label htmlFor="town" className="text-base font-semibold text-[#102F45]">
                    Town / City
                  </Label>
                  <ProfileVisibilityBadge>Shown to tutors</ProfileVisibilityBadge>
                </div>
                <p className="text-sm text-[#31536A]">Helps tutors find students near them.</p>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52677A]" aria-hidden="true" />
                  <Input
                    id="town"
                    value={values.town}
                    onChange={(event) => updateField("town", event.target.value)}
                    maxLength={80}
                    className="pl-10"
                  />
                </div>
                {validationErrors.town ? <FieldErrorText message={validationErrors.town} /> : null}
                <p className="text-sm text-[#52677A]">e.g. Byfleet, Guildford</p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Label htmlFor="postcode" className="text-base font-semibold text-[#102F45]">
                    Postcode
                  </Label>
                  <ProfileVisibilityBadge>Used for matching</ProfileVisibilityBadge>
                </div>
                <p className="text-sm text-[#31536A]">Helps us match you with nearby tutors.</p>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52677A]" aria-hidden="true" />
                  <Input
                    id="postcode"
                    value={values.postcode}
                    onChange={(event) => updateField("postcode", event.target.value)}
                    maxLength={11}
                    className="pl-10"
                  />
                </div>
                {validationErrors.postcode ? <FieldErrorText message={validationErrors.postcode} /> : null}
                <p className="text-sm text-[#52677A]">e.g. KT14 7DF</p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Label htmlFor="countryId" className="text-base font-semibold text-[#102F45]">
                    Country
                  </Label>
                  <ProfileVisibilityBadge>Shown to tutors</ProfileVisibilityBadge>
                </div>
                <p className="text-sm text-[#31536A]">Your country is used to match you with local tutors.</p>
                <div className="relative">
                  <Globe2 className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-[#52677A]" aria-hidden="true" />
                  <Select
                    value={values.countryId}
                    onValueChange={(value) => updateField("countryId", value)}
                  >
                    <SelectTrigger id="countryId" className="pl-10">
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Not Selected</SelectItem>
                      {countryOptions.map((country) => (
                        <SelectItem key={country.countryId} value={String(country.countryId)}>
                          {country.country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {validationErrors.countryId ? (
                  <FieldErrorText message={validationErrors.countryId} />
                ) : null}
              </div>
            </div>

            {submissionError ? (
              <Alert variant="destructive">
                <AlertDescription>{submissionError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex justify-end">
              <Button type="button" onClick={onSaveClick} disabled={isSaving || !isDirty}>
                {isSaving ? "Saving..." : "Save changes"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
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

  const tutorPreferenceValues = useMemo(
    () => ({
      tutorsHome: values.tutorsHome,
      tutorTravels: values.tutorTravels,
      tutorOnline: values.tutorOnline,
      teacher: values.teacher,
      student: values.student,
      degree: values.degree
    }),
    [
      values.degree,
      values.student,
      values.teacher,
      values.tutorOnline,
      values.tutorTravels,
      values.tutorsHome
    ]
  );
  const tutorPreferenceErrors = useMemo(
    () => ({
      tutorsHome: validationErrors.tutorsHome,
      tutorTravels: validationErrors.tutorTravels,
      tutorOnline: validationErrors.tutorOnline,
      teacher: validationErrors.teacher,
      student: validationErrors.student,
      degree: validationErrors.degree
    }),
    [
      validationErrors.degree,
      validationErrors.student,
      validationErrors.teacher,
      validationErrors.tutorOnline,
      validationErrors.tutorTravels,
      validationErrors.tutorsHome
    ]
  );

  return (
    <>
      <div className="space-y-7">
        <header className="space-y-2 border-b border-[#dfe7ef] pb-6 text-center">
          <h1 className="text-2xl font-semibold text-[#102F45]">Your Tutor Profile Details</h1>
          <p className="mx-auto max-w-lg text-sm text-[#52677A]">
            These details help families understand who you are and how you tutor.
          </p>
          <p className="flex items-center justify-center gap-2 text-xs text-[#52677A]">
            <ShieldCheck className="h-4 w-4 text-[#6D8798]" aria-hidden="true" />
            Your full address and contact details are not shown publicly.
          </p>
        </header>

        <TutorProfileTitleSection
          profileTitle={values.profileTitle}
          visibleError={visibleProfileTitleError}
          visibleErrorVariant={visibleProfileTitleErrorVariant}
          feedback={profileTitleFeedback}
          rewriteSuggestion={profileTitleRewriteSuggestion}
          rewriteError={profileTitleRewriteError}
          isRewriting={isRewritePending}
          isSubmittingForAdminReview={isSubmittingForAdminReview}
          onFieldChange={updateField}
          onSuggestRewrite={onSuggestProfileTitleRewrite}
          onUseRewrite={onUseProfileTitleRewrite}
          onDiscardRewrite={onDiscardProfileTitleRewrite}
          onSubmitForAdminReview={onSubmitProfileTitleForAdminReview}
        />

        <Separator />

        <TutorPreferencesSection
          values={tutorPreferenceValues}
          errors={tutorPreferenceErrors}
          onFieldChange={updateField}
        />

        {submissionError ? (
          <Alert variant="destructive">
            <AlertDescription>{submissionError}</AlertDescription>
          </Alert>
        ) : null}

        {submissionSuccess ? (
          <Alert variant="success" className="border-[#B7E3DC] bg-[#E6F4F1] text-[#0F766E]">
            <AlertDescription>{submissionSuccess}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex items-center justify-end gap-3 border-t border-[#dfe7ef] pt-5">
          <Button
            type="button"
            onClick={onSaveClick}
            disabled={isSaving || isRewritePending || isSubmittingForAdminReview || !isDirty}
            className="bg-[#ff5722] text-white hover:bg-[#e64a19]"
          >
            {isSaving ? "Saving..." : "Save Profile Details"}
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
