"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { FormProvider, type FieldPath, type UseFormReturn, useForm } from "react-hook-form";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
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

function withComputedChecks(values: SignupWizardValues): SignupWizardValues {
  return {
    ...values,
    agreedAccountChecks: computeAgreedAccountChecks(values)
  };
}

export function SignUpWizard() {
  const router = useRouter();
  const methods = useForm<SignupWizardValues>({
    resolver: zodResolver(signupBaseSchema),
    defaultValues,
    mode: "onBlur"
  });

  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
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

      methods.reset({ ...defaultValues, ...result.data.values });
      setStep(result.data.step);
    } catch {
      window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
    } finally {
      setHydrated(true);
    }
  }, [methods]);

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

    const callbackURL = `/auth/oauth-complete?signup=${buildOAuthSignupPayload(currentValues)}`;

    startGoogleTransition(async () => {
      const { error: signInError } = await authClient.signIn.social({
        provider: "google",
        callbackURL
      });

      if (signInError) {
        setError(signInError.message || "Unable to continue with Google.");
      }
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
        callbackURL: "/auth/verify-email"
      });

      if (signUpError) {
        setError(signUpError.message || "Unable to create account.");
        return;
      }

      clearDraft();
      router.push("/auth/verify-email");
      router.refresh();
    });
  }

  if (!hydrated) {
    return (
      <Card className="mx-auto w-full max-w-2xl">
        <CardContent className="p-6">Loading signup wizard...</CardContent>
      </Card>
    );
  }

  return (
    <FormProvider {...methods}>
      <Card className="mx-auto w-full max-w-2xl">
        <form
          autoComplete="off"
          data-form-type="other"
          onSubmit={(event) => event.preventDefault()}
        >
          <CardContent className="p-6">
            {step === 1 ? <StepAccountType /> : null}
            {step === 2 ? <StepAccountName /> : null}
            {step === 3 ? <StepAccountAddress /> : null}
            {step === 4 ? <StepAccountChecks /> : null}
            {step === 5 ? (
              <StepCreateAccount
                onGoogleSignup={handleGoogleSignup}
                isGooglePending={isGooglePending}
                isCreatePending={isCreatePending}
              />
            ) : null}

            {error ? (
              <Alert variant="destructive" className="mt-6">
                <AlertTitle>Signup error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}
          </CardContent>

          <CardFooter className="justify-between gap-3 border-t p-6">
            <Button type="button" variant="outline" onClick={handleBack} disabled={step === 1 || isGooglePending || isCreatePending}>
              Back
            </Button>

            {step < 5 ? (
              <Button
                type="button"
                onClick={handleContinue}
                disabled={step === 1 ? !values.accountType : step === 4 ? !canContinueStep4 : false}
              >
                Continue
              </Button>
            ) : (
              <Button type="button" onClick={handleCreateAccount} disabled={isGooglePending || isCreatePending}>
                {isCreatePending ? "Creating Account..." : "Create Account"}
              </Button>
            )}
          </CardFooter>
        </form>
      </Card>
    </FormProvider>
  );
}
