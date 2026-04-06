import "server-only";

import { env } from "@/src/config/env";

type StripeApiOptions = {
  method?: "GET" | "POST";
  body?: URLSearchParams;
};

type StripeApiErrorResponse = {
  error?: {
    message?: unknown;
  };
};

type StripeConnectAccountResponse = {
  id?: unknown;
  details_submitted?: unknown;
  charges_enabled?: unknown;
  payouts_enabled?: unknown;
};

type StripeConnectAccountLinkResponse = {
  url?: unknown;
};

type StripeCheckoutSessionResponse = {
  id?: unknown;
  payment_status?: unknown;
  payment_intent?: unknown;
};

type StripeEnvironmentMode = "test" | "live";

function getStripeSecretKey(): string {
  return env.integrations.stripe.secretKey.trim();
}

function getStripePublicKey(): string {
  return env.integrations.stripe.publicKey.trim();
}

export function isStripeConfigured(): boolean {
  return getStripeSecretKey().length > 0;
}

function getSecretKeyMode(value: string): StripeEnvironmentMode | null {
  if (value.startsWith("sk_test_") || value.startsWith("rk_test_")) {
    return "test";
  }

  if (value.startsWith("sk_live_") || value.startsWith("rk_live_")) {
    return "live";
  }

  return null;
}

function getPublicKeyMode(value: string): StripeEnvironmentMode | null {
  if (value.startsWith("pk_test_")) {
    return "test";
  }

  if (value.startsWith("pk_live_")) {
    return "live";
  }

  return null;
}

export function getStripeConfigurationSummary(): {
  publicKeyConfigured: boolean;
  secretKeyConfigured: boolean;
  publicKeyMode: StripeEnvironmentMode | null;
  secretKeyMode: StripeEnvironmentMode | null;
  effectiveMode: StripeEnvironmentMode | null;
  onboardingAvailable: boolean;
  issueMessage: string | null;
  issueTone: "default" | "destructive" | null;
} {
  const publicKey = getStripePublicKey();
  const secretKey = getStripeSecretKey();
  const publicKeyConfigured = publicKey.length > 0;
  const secretKeyConfigured = secretKey.length > 0;
  const publicKeyMode = publicKeyConfigured ? getPublicKeyMode(publicKey) : null;
  const secretKeyMode = secretKeyConfigured ? getSecretKeyMode(secretKey) : null;

  let issueMessage: string | null = null;
  let issueTone: "default" | "destructive" | null = null;

  if (!secretKeyConfigured) {
    issueMessage = "Stripe setup is not available on this site until the Stripe secret key is added.";
    issueTone = "destructive";
  } else if (secretKeyMode === null) {
    issueMessage =
      "The Stripe secret key on this site does not look valid yet. Please ask an administrator to check it.";
    issueTone = "destructive";
  } else if (publicKeyConfigured && publicKeyMode === null) {
    issueMessage =
      "The Stripe publishable key on this site does not look valid yet. Please ask an administrator to check it.";
    issueTone = "destructive";
  } else if (publicKeyMode && secretKeyMode && publicKeyMode !== secretKeyMode) {
    issueMessage =
      "The Stripe publishable and secret keys are using different modes on this site. Please ask an administrator to align them before continuing.";
    issueTone = "destructive";
  } else if (!publicKeyConfigured) {
    issueMessage =
      "The Stripe publishable key has not been added to this site yet. Tutor onboarding can continue, but the Stripe configuration still needs finishing.";
    issueTone = "default";
  }

  return {
    publicKeyConfigured,
    secretKeyConfigured,
    publicKeyMode,
    secretKeyMode,
    effectiveMode: secretKeyMode ?? publicKeyMode,
    onboardingAvailable:
      secretKeyMode !== null &&
      (!publicKeyConfigured || (publicKeyMode !== null && publicKeyMode === secretKeyMode)),
    issueMessage,
    issueTone
  };
}

async function requestStripe<T>(path: string, options?: StripeApiOptions): Promise<T> {
  const secretKey = getStripeSecretKey();
  if (secretKey.length === 0) {
    throw new Error("Stripe is not configured for this environment.");
  }

  const response = await fetch(`https://api.stripe.com${path}`, {
    method: options?.method ?? "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: options?.body,
    cache: "no-store"
  });

  const payload = (await response.json()) as T | StripeApiErrorResponse;
  if (!response.ok) {
    const rawMessage = (payload as StripeApiErrorResponse).error?.message;
    const message = typeof rawMessage === "string" ? rawMessage : "Stripe request failed.";
    throw new Error(message);
  }

  return payload as T;
}

function asBoolean(value: unknown): boolean {
  return value === true || value === 1 || value === "true";
}

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function createStripeConnectAccount(input: {
  email: string | null;
  tutorUserId: number;
}): Promise<{ accountId: string }> {
  const body = new URLSearchParams({
    type: "express",
    country: "GB",
    "capabilities[card_payments][requested]": "true",
    "capabilities[transfers][requested]": "true",
    "metadata[tutorUserId]": String(input.tutorUserId)
  });

  if (input.email) {
    body.set("email", input.email);
  }

  const response = await requestStripe<StripeConnectAccountResponse>("/v1/accounts", {
    body
  });

  const accountId = asText(response.id);
  if (!accountId) {
    throw new Error("Stripe did not return an account id.");
  }

  return { accountId };
}

export async function createStripeConnectAccountLink(input: {
  accountId: string;
  refreshUrl: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  const response = await requestStripe<StripeConnectAccountLinkResponse>("/v1/account_links", {
    body: new URLSearchParams({
      account: input.accountId,
      refresh_url: input.refreshUrl,
      return_url: input.returnUrl,
      type: "account_onboarding"
    })
  });

  const url = asText(response.url);
  if (!url) {
    throw new Error("Stripe did not return an onboarding link.");
  }

  return { url };
}

export async function fetchStripeConnectAccount(input: {
  accountId: string;
}): Promise<{
  detailsSubmitted: boolean;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
}> {
  const response = await requestStripe<StripeConnectAccountResponse>(`/v1/accounts/${encodeURIComponent(input.accountId)}`, {
    method: "GET"
  });

  return {
    detailsSubmitted: asBoolean(response.details_submitted),
    chargesEnabled: asBoolean(response.charges_enabled),
    payoutsEnabled: asBoolean(response.payouts_enabled)
  };
}

export async function createStripeCheckoutSession(input: {
  title: string;
  description: string | null;
  grossAmountPence: number;
  applicationFeePence: number;
  destinationAccountId: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
}): Promise<{ checkoutSessionId: string; url: string }> {
  const body = new URLSearchParams({
    mode: "payment",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "gbp",
    "line_items[0][price_data][unit_amount]": String(input.grossAmountPence),
    "line_items[0][price_data][product_data][name]": input.title,
    "payment_intent_data[application_fee_amount]": String(input.applicationFeePence),
    "payment_intent_data[transfer_data][destination]": input.destinationAccountId
  });

  if (input.description) {
    body.set("line_items[0][price_data][product_data][description]", input.description);
  }

  for (const [key, value] of Object.entries(input.metadata)) {
    body.set(`metadata[${key}]`, value);
  }

  const response = await requestStripe<StripeCheckoutSessionResponse & { url?: unknown }>("/v1/checkout/sessions", {
    body
  });

  const checkoutSessionId = asText(response.id);
  const url = asText((response as { url?: unknown }).url);
  if (!checkoutSessionId || !url) {
    throw new Error("Stripe did not return a checkout session.");
  }

  return { checkoutSessionId, url };
}

export async function fetchStripeCheckoutSession(input: {
  checkoutSessionId: string;
}): Promise<{
  paymentStatus: string | null;
  paymentIntentId: string | null;
}> {
  const response = await requestStripe<StripeCheckoutSessionResponse>(
    `/v1/checkout/sessions/${encodeURIComponent(input.checkoutSessionId)}`,
    {
      method: "GET"
    }
  );

  return {
    paymentStatus: asText(response.payment_status),
    paymentIntentId: asText(response.payment_intent)
  };
}
