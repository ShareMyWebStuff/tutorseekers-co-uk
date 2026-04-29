"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { FormProvider, type FieldPath, type UseFormReturn, useForm } from "react-hook-form";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import type { PendingGoogleSignup } from "@/lib/auth/google-auth-flow";
import {
  buildGoogleAuthStartRoute,
  buildSignInRoute,
  buildVerifyEmailRoute,
  resolvePostLoginRedirectPath
} from "@/lib/auth-routes";
import {
  computeAgreedAccountChecks,
  signupBaseSchema,
  signupDraftSchema,
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  step5EmailSchema,
  type SignupDraft,
  type SignupWizardValues
} from "@/lib/auth/signup-schema";
import { SIGNUP_DRAFT_KEY, SIGNUP_DRAFT_VERSION } from "@/lib/constants/signup";
import {
  marketingCompactPrimaryCtaClass,
  marketingSecondaryCtaClass
} from "@/lib/marketing/cta-styles";

import { StepAccountAddress } from "./signup-wizard/step-account-address";
import { StepAccountChecks } from "./signup-wizard/step-account-checks";
import { StepAccountName } from "./signup-wizard/step-account-name";
import { StepAccountType } from "./signup-wizard/step-account-type";
import { StepCreateAccount } from "./signup-wizard/step-create-account";

const defaultValues: SignupWizardValues = {
  accountType: undefined,
  title: "0",
  gender: "0",
  preferredName: "",
  firstName: "",
  lastName: "",
  addressLine1: "",
  addressLine2: "",
  town: "",
  county: "",
  postcode: "",
  country: "0",
  safeguardingConfirmed: false,
  over18Confirmed: false,
  rightToWorkConfirmed: false,
  noOtherAccountsConfirmed: false,
  termsConfirmed: false,
  agreedAccountChecks: false,
  email: "",
  password: "",
  repeatPassword: ""
};

const signupStepLabels = ["Account", "Name", "Location", "Checks", "Create"];

type SignUpWizardProps = {
  initialAccountType?: SignupWizardValues["accountType"];
  redirectTo?: string | null;
  pendingGoogleSignup?: PendingGoogleSignup | null;
  googleRegistrationRequired?: boolean;
  googleExpired?: boolean;
};

type SignupErrorState = {
  message: string;
  linkLabel?: string;
};

type OAuthSignupPayload = Pick<
  SignupWizardValues,
  | "accountType"
  | "title"
  | "gender"
  | "preferredName"
  | "firstName"
  | "lastName"
  | "addressLine1"
  | "addressLine2"
  | "town"
  | "county"
  | "postcode"
  | "country"
  | "safeguardingConfirmed"
  | "over18Confirmed"
  | "rightToWorkConfirmed"
  | "noOtherAccountsConfirmed"
  | "termsConfirmed"
  | "agreedAccountChecks"
>;

function buildOAuthSignupPayload(values: SignupWizardValues): string {
  const payload: OAuthSignupPayload = {
    accountType: values.accountType,
    title: values.title,
    gender: values.gender,
    preferredName: values.preferredName,
    firstName: values.firstName,
    lastName: values.lastName,
    addressLine1: values.addressLine1,
    addressLine2: values.addressLine2,
    town: values.town,
    county: values.county,
    postcode: values.postcode,
    country: values.country,
    safeguardingConfirmed: values.safeguardingConfirmed,
    over18Confirmed: values.over18Confirmed,
    rightToWorkConfirmed: values.rightToWorkConfirmed,
    noOtherAccountsConfirmed: values.noOtherAccountsConfirmed,
    termsConfirmed: values.termsConfirmed,
    agreedAccountChecks: values.agreedAccountChecks
  };

  return encodeURIComponent(JSON.stringify(payload));
}

function toFirstErrorPath(path: PropertyKey[]): string {
  const first = path[0];
  if (typeof first === "string" || typeof first === "number") {
    return String(first);
  }
  return "accountType";
}

function applyZodErrors<T extends SignupWizardValues>(
  methods: UseFormReturn<T>,
  issues: Array<{ path: PropertyKey[]; message: string }>
) {
  for (const issue of issues) {
    methods.setError(toFirstErrorPath(issue.path) as FieldPath<T>, {
      type: "manual",
      message: issue.message
    });
  }
}

function validateStep(step: number, values: SignupWizardValues) {
  if (step === 1) return step1Schema.safeParse(values);
  if (step === 2) return step2Schema.safeParse(values);
  if (step === 3) return step3Schema.safeParse(values);
  if (step === 4) return step4Schema.safeParse(values);
  return step5EmailSchema.safeParse(values);
}

function getDisplayName(values: SignupWizardValues): string {
  if (values.accountType === "T") {
    return `${values.firstName} ${values.lastName}`.trim();
  }
  return values.preferredName.trim();
}

function applyPendingGooglePrefill(
  values: SignupWizardValues,
  pendingGoogleSignup?: PendingGoogleSignup | null
): SignupWizardValues {
  if (!pendingGoogleSignup) {
    return values;
  }

  return {
    ...values,
    preferredName:
      values.preferredName.trim().length > 0
        ? values.preferredName
        : pendingGoogleSignup.givenName || pendingGoogleSignup.name || "",
    firstName:
      values.firstName.trim().length > 0
        ? values.firstName
        : pendingGoogleSignup.givenName || "",
    lastName:
      values.lastName.trim().length > 0
        ? values.lastName
        : pendingGoogleSignup.familyName || "",
    email: pendingGoogleSignup.email
  };
}

function withComputedChecks(values: SignupWizardValues): SignupWizardValues {
  return {
    ...values,
    agreedAccountChecks: computeAgreedAccountChecks(values)
  };
}

function getSignupErrorState(message: string | undefined): SignupErrorState {
  const normalized = (message ?? "").trim();
  const lowered = normalized.toLowerCase();

  if (lowered.includes("user already exists")) {
    return {
      message: "An account already exists for this email address. Use a different email or",
      linkLabel: "Sign In."
    };
  }

  return {
    message: normalized || "Unable to create account."
  };
}

export function SignUpWizard({
  initialAccountType,
  redirectTo = null,
  pendingGoogleSignup = null,
  googleRegistrationRequired = false,
  googleExpired = false
}: SignUpWizardProps) {
  const router = useRouter();
  const postLoginRedirectPath = resolvePostLoginRedirectPath(redirectTo);
  const signInHref = buildSignInRoute(redirectTo);
  const initialValues = useMemo(
    () =>
      applyPendingGooglePrefill(
        {
          ...defaultValues,
          accountType: initialAccountType,
          email: pendingGoogleSignup?.email ?? defaultValues.email
        },
        pendingGoogleSignup
      ),
    [initialAccountType, pendingGoogleSignup]
  );
  const methods = useForm<SignupWizardValues>({
    resolver: zodResolver(signupBaseSchema),
    defaultValues: initialValues,
    mode: "onBlur"
  });

  const [step, setStep] = useState(1);
  const [error, setError] = useState<SignupErrorState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isGooglePending, startGoogleTransition] = useTransition();
  const [isCreatePending, startCreateTransition] = useTransition();

  const values = methods.watch();

  const canContinueStep4 = useMemo(() => computeAgreedAccountChecks(values), [values]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const raw = window.localStorage.getItem(SIGNUP_DRAFT_KEY);
    if (!raw) {
      setHydrated(true);
      return;
    }

    try {
      const parsed = JSON.parse(raw) as SignupDraft;
      const result = signupDraftSchema.safeParse(parsed);
      if (!result.success) {
        window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
        setHydrated(true);
        return;
      }

      if (
        initialAccountType &&
        result.data.values.accountType &&
        result.data.values.accountType !== initialAccountType
      ) {
        window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
        methods.reset(initialValues);
        setStep(1);
        setHydrated(true);
        return;
      }

      methods.reset(
        applyPendingGooglePrefill(
          {
            ...defaultValues,
            ...result.data.values,
            accountType: initialAccountType ?? result.data.values.accountType,
            email: pendingGoogleSignup?.email ?? result.data.values.email ?? defaultValues.email
          },
          pendingGoogleSignup
        )
      );
      setStep(result.data.step);
    } catch {
      window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
    } finally {
      setHydrated(true);
    }
  }, [initialAccountType, initialValues, methods, pendingGoogleSignup]);

  function persistDraft(nextStep: number) {
    if (typeof window === "undefined") return;

    const valuesWithChecks = withComputedChecks(methods.getValues());
    const draft: SignupDraft = {
      version: SIGNUP_DRAFT_VERSION,
      step: nextStep,
      values: valuesWithChecks
    };

    window.localStorage.setItem(SIGNUP_DRAFT_KEY, JSON.stringify(draft));
  }

  function clearDraft() {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
  }

  async function handleContinue() {
    methods.clearErrors();
    setError(null);

    const currentValues = methods.getValues();
    const result = validateStep(step, currentValues);

    if (!result.success) {
      applyZodErrors(methods, result.error.issues);
      return;
    }

    const nextStep = Math.min(5, step + 1);
    persistDraft(nextStep);
    setStep(nextStep);
  }

  function handleBack() {
    const previousStep = Math.max(1, step - 1);
    persistDraft(previousStep);
    setStep(previousStep);
    setError(null);
  }

  async function handleGoogleSignup() {
    methods.clearErrors();
    setError(null);

    const currentValues = withComputedChecks(methods.getValues());

    for (const stepToValidate of [1, 2, 3, 4] as const) {
      const result = validateStep(stepToValidate, currentValues);
      if (!result.success) {
        applyZodErrors(methods, result.error.issues);
        setStep(stepToValidate);
        return;
      }
    }

    persistDraft(5);
    const signupPayload = buildOAuthSignupPayload(currentValues);

    startGoogleTransition(async () => {
      if (pendingGoogleSignup) {
        const response = await fetch("/api/auth/google/finalize-signup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            signup: signupPayload
          })
        });

        const payload = (await response.json().catch(() => null)) as
          | {
              message?: string;
              redirectTo?: string;
            }
          | null;

        if (!response.ok) {
          setError({ message: payload?.message || "Unable to finish creating your account with Google." });
          return;
        }

        clearDraft();
        router.push(payload?.redirectTo || postLoginRedirectPath);
        router.refresh();
        return;
      }

      window.location.assign(
        buildGoogleAuthStartRoute({
          mode: "signup",
          signup: signupPayload,
          redirectTo: postLoginRedirectPath
        })
      );
    });
  }

  async function handleCreateAccount() {
    methods.clearErrors();
    setError(null);

    const currentValues = withComputedChecks(methods.getValues());

    for (const stepToValidate of [1, 2, 3, 4] as const) {
      const result = validateStep(stepToValidate, currentValues);
      if (!result.success) {
        applyZodErrors(methods, result.error.issues);
        setStep(stepToValidate);
        return;
      }
    }

    const finalResult = step5EmailSchema.safeParse(currentValues);
    if (!finalResult.success) {
      applyZodErrors(methods, finalResult.error.issues);
      return;
    }

    persistDraft(5);

    startCreateTransition(async () => {
      const { error: signUpError } = await authClient.signUp.email({
        email: currentValues.email,
        password: currentValues.password,
        name: getDisplayName(currentValues),
        accountType: currentValues.accountType,
        agreedAccountChecks: currentValues.agreedAccountChecks,
        callbackURL: buildSignInRoute(redirectTo, { verified: true })
      });

      if (signUpError) {
        setError(getSignupErrorState(signUpError.message));
        return;
      }

      clearDraft();
      router.push(
        buildVerifyEmailRoute({
          email: currentValues.email,
          source: "signup",
          sent: true
        })
      );
      router.refresh();
    });
  }

  if (!hydrated) {
    return (
      <Card className="mx-auto w-full max-w-lg rounded-2xl border-[#D9E2EC] bg-white shadow-[0_16px_48px_rgba(8,24,35,0.12)]">
        <CardContent className="p-6 text-sm text-muted-foreground">Loading signup wizard...</CardContent>
      </Card>
    );
  }

  return (
    <FormProvider {...methods}>
      <Card className="mx-auto w-full max-w-lg overflow-hidden rounded-2xl border-[#D9E2EC] bg-white shadow-[0_16px_48px_rgba(8,24,35,0.12)]">
        <form
          autoComplete="off"
          data-form-type="other"
          onSubmit={(event) => event.preventDefault()}
        >
          <CardContent className="p-6 sm:p-7">
            <div className="mb-6">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">
                Create account
              </p>
              <h2 className="mt-2 text-3xl font-semibold text-foreground">Sign up</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Step {step} of 5: {signupStepLabels[step - 1]}
              </p>
              <div className="mt-4 grid grid-cols-5 gap-2" aria-hidden="true">
                {signupStepLabels.map((label, index) => (
                  <span
                    key={label}
                    className={`h-1.5 rounded-full ${
                      index + 1 <= step ? "bg-[#1FA7A0]" : "bg-[#D9E2EC]"
                    }`}
                  />
                ))}
              </div>
            </div>

            {googleExpired ? (
              <Alert variant="destructive" className="mb-6">
                <AlertTitle>Google verification expired</AlertTitle>
                <AlertDescription>
                  Your Google verification session has expired. Complete the form, then continue with
                  Google again on the final step.
                </AlertDescription>
              </Alert>
            ) : null}

            {(googleRegistrationRequired || Boolean(pendingGoogleSignup)) && pendingGoogleSignup ? (
              <Alert className="mb-6 border-[#d39a2f] bg-[#f3cd72] text-[#1c4966] [&>svg]:text-[#9a6200]">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                <AlertTitle>Complete registration to continue with Google</AlertTitle>
                <AlertDescription>
                  No TutorSeekers account was found for{" "}
                  <span className="font-medium text-foreground">{pendingGoogleSignup.email}</span>. Fill
                  in the required steps below, then finish registration with Google on the final step.
                </AlertDescription>
              </Alert>
            ) : null}

            {step === 1 ? <StepAccountType /> : null}
            {step === 2 ? <StepAccountName /> : null}
            {step === 3 ? <StepAccountAddress /> : null}
            {step === 4 ? <StepAccountChecks /> : null}
            {step === 5 ? (
              <StepCreateAccount
                onGoogleSignup={handleGoogleSignup}
                isGooglePending={isGooglePending}
                isCreatePending={isCreatePending}
                googleSignupEmail={pendingGoogleSignup?.email ?? null}
                requiresGoogleCompletion={Boolean(pendingGoogleSignup)}
              />
            ) : null}

            {error ? (
              <Alert variant="destructive" className="mt-6">
                <AlertTitle>Signup error</AlertTitle>
                <AlertDescription>
                  {error.message}
                  {error.linkLabel ? (
                    <>
                      {" "}
                      <Link
                        href={signInHref}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {error.linkLabel}
                      </Link>
                    </>
                  ) : null}
                </AlertDescription>
              </Alert>
            ) : null}
          </CardContent>

          <CardFooter className="justify-between gap-3 border-t border-[#D9E2EC] bg-white p-6 sm:p-7">
            <Button
              type="button"
              variant="outline"
              className={marketingSecondaryCtaClass}
              onClick={handleBack}
              disabled={step === 1 || isGooglePending || isCreatePending}
            >
              Back
            </Button>

            {step < 5 ? (
              <Button
                type="button"
                className={marketingCompactPrimaryCtaClass}
                onClick={handleContinue}
                disabled={step === 1 ? !values.accountType : step === 4 ? !canContinueStep4 : false}
              >
                Continue
              </Button>
            ) : pendingGoogleSignup ? null : (
              <Button
                type="button"
                className={marketingCompactPrimaryCtaClass}
                onClick={handleCreateAccount}
                disabled={isGooglePending || isCreatePending}
              >
                {isCreatePending ? "Creating Account..." : "Create Account"}
              </Button>
            )}
          </CardFooter>
        </form>
        <div className="border-t border-[#D9E2EC] px-6 py-4 sm:px-7">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <LockKeyhole className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <span className="font-semibold text-foreground">Secure signup.</span> Your data is protected.
            </span>
          </div>
        </div>
      </Card>
    </FormProvider>
  );
}
