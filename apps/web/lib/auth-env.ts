import "server-only";

const SKIP_ENV_VALIDATION =
  process.env.SKIP_ENV_VALIDATION === "1" ||
  process.env.SKIP_ENV_VALIDATION?.toLowerCase() === "true";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    if (SKIP_ENV_VALIDATION) {
      if (name === "BETTER_AUTH_URL") {
        return "http://localhost:3000";
      }
      if (name === "BETTER_AUTH_SECRET") {
        return "build-only-placeholder-secret-1234567890";
      }
      return `__MISSING_${name}__`;
    }
    throw new Error(`[auth] Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string): string | undefined {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    return undefined;
  }
  return value;
}

export function getAuthEnv() {
  const secret = requireEnv("BETTER_AUTH_SECRET");
  if (!SKIP_ENV_VALIDATION && secret.length < 32) {
    throw new Error("[auth] BETTER_AUTH_SECRET must be at least 32 characters.");
  }

  const baseURL = requireEnv("BETTER_AUTH_URL");
  const googleClientId = requireEnv("GOOGLE_CLIENT_ID");
  const googleClientSecret = requireEnv("GOOGLE_CLIENT_SECRET");

  const cookiePrefix = process.env.AUTH_COOKIE_PREFIX?.trim() || "tutorseekers";
  const cookieDomain = optionalEnv("AUTH_COOKIE_DOMAIN");
  const cookieSameSite = (process.env.AUTH_COOKIE_SAME_SITE?.toLowerCase() || "lax") as
    | "lax"
    | "none"
    | "strict";

  if (!SKIP_ENV_VALIDATION && !["lax", "none", "strict"].includes(cookieSameSite)) {
    throw new Error("[auth] AUTH_COOKIE_SAME_SITE must be one of: lax, none, strict.");
  }

  const isProduction = process.env.NODE_ENV === "production";
  const cookieSecure = process.env.AUTH_COOKIE_SECURE
    ? process.env.AUTH_COOKIE_SECURE === "true"
    : isProduction;

  const sessionCookieName = process.env.AUTH_SESSION_COOKIE_NAME?.trim() || "tutorseekers_session";
  const sessionDataCookieName =
    process.env.AUTH_SESSION_DATA_COOKIE_NAME?.trim() || "tutorseekers_session_data";

  return {
    secret,
    baseURL,
    googleClientId,
    googleClientSecret,
    cookiePrefix,
    cookieDomain,
    cookieSameSite,
    cookieSecure,
    sessionCookieName,
    sessionDataCookieName
  };
}
