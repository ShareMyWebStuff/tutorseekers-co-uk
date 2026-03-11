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

export function buildSignInRoute(redirectTo?: string | null): string {
  const normalizedRedirect = normalizeRedirectPath(redirectTo);
  if (!normalizedRedirect) {
    return "/auth/sign-in";
  }

  const params = new URLSearchParams({ redirectTo: normalizedRedirect });
  return `/auth/sign-in?${params.toString()}`;
}

export function resolvePostLoginRedirectPath(redirectTo?: string | null): string {
  return normalizeRedirectPath(redirectTo) ?? "/auth/post-login";
}
