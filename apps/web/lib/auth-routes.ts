function normalizeRedirectPath(redirectTo: string | null | undefined): string | null {
  if (!redirectTo) {
    return null;
  }

  const trimmed = redirectTo.trim();
  if (!trimmed.startsWith("/")) {
    return null;
  }

  if (trimmed.startsWith("//")) {
    return null;
  }

  return trimmed;
}

type SignInRouteOptions = {
  verified?: boolean;
  alreadyVerified?: boolean;
  googleError?: "linking" | "failed";
  resetSuccess?: boolean;
};

export function buildSignInRoute(
  redirectTo?: string | null,
  options: SignInRouteOptions = {}
): string {
  const normalizedRedirect = normalizeRedirectPath(redirectTo);
  const params = new URLSearchParams();

  if (normalizedRedirect) {
    params.set("redirectTo", normalizedRedirect);
  }

  if (options.verified) {
    params.set("verified", "1");
  }

  if (options.alreadyVerified) {
    params.set("alreadyVerified", "1");
  }

  if (options.googleError === "linking" || options.googleError === "failed") {
    params.set("googleError", options.googleError);
  }

  if (options.resetSuccess) {
    params.set("reset", "success");
  }

  const query = params.toString();
  return query.length > 0 ? `/auth/sign-in?${query}` : "/auth/sign-in";
}

type SignUpRouteOptions = {
  accountType?: "P" | "S" | "T" | null;
  redirectTo?: string | null;
  googleRegistrationRequired?: boolean;
  googleExpired?: boolean;
};

type VerifyEmailRouteOptions = {
  email?: string | null;
  token?: string | null;
  error?: string | null;
  source?: "signup" | "signin" | null;
  sent?: boolean;
};

export function buildSignUpRoute(options: SignUpRouteOptions = {}): string {
  const params = new URLSearchParams();

  if (options.accountType === "P" || options.accountType === "S" || options.accountType === "T") {
    params.set("accountType", options.accountType);
  }

  const normalizedRedirect = normalizeRedirectPath(options.redirectTo);
  if (normalizedRedirect) {
    params.set("redirectTo", normalizedRedirect);
  }

  if (options.googleRegistrationRequired) {
    params.set("googleRegistration", "1");
  }

  if (options.googleExpired) {
    params.set("googleExpired", "1");
  }

  const query = params.toString();
  return query.length > 0 ? `/auth/sign-up?${query}` : "/auth/sign-up";
}

type GoogleAuthStartRouteOptions = {
  mode: "signin" | "signup";
  redirectTo?: string | null;
  signup?: string | null;
};

export function buildGoogleAuthStartRoute(options: GoogleAuthStartRouteOptions): string {
  const params = new URLSearchParams();

  params.set("mode", options.mode);

  const normalizedRedirect = normalizeRedirectPath(options.redirectTo);
  if (normalizedRedirect) {
    params.set("redirectTo", normalizedRedirect);
  }

  const normalizedSignup = options.signup?.trim();
  if (normalizedSignup) {
    params.set("signup", normalizedSignup);
  }

  return `/api/auth/google/start?${params.toString()}`;
}

export function buildVerifyEmailRoute(options: VerifyEmailRouteOptions = {}): string {
  const params = new URLSearchParams();

  const normalizedEmail = options.email?.trim();
  if (normalizedEmail) {
    params.set("email", normalizedEmail);
  }

  const normalizedToken = options.token?.trim();
  if (normalizedToken) {
    params.set("token", normalizedToken);
  }

  const normalizedError = options.error?.trim();
  if (normalizedError) {
    params.set("error", normalizedError);
  }

  if (options.source === "signup" || options.source === "signin") {
    params.set("source", options.source);
  }

  if (options.sent) {
    params.set("sent", "1");
  }

  const query = params.toString();
  return query.length > 0 ? `/auth/verify-email?${query}` : "/auth/verify-email";
}

export function resolvePostLoginRedirectPath(redirectTo?: string | null): string {
  return normalizeRedirectPath(redirectTo) ?? "/auth/post-login";
}
