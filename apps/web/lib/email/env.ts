import "server-only";

const SKIP_ENV_VALIDATION =
  process.env.SKIP_ENV_VALIDATION === "1" ||
  process.env.SKIP_ENV_VALIDATION?.toLowerCase() === "true";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    if (SKIP_ENV_VALIDATION) {
      return `__MISSING_${name}__`;
    }
    throw new Error(`[email] Missing required environment variable: ${name}`);
  }
  return value;
}

export function getEmailEnv() {
  return {
    resendApiKey: requireEnv("RESEND_API_KEY"),
    resendFromEmail: requireEnv("RESEND_FROM_EMAIL"),
    appBaseUrl: requireEnv("APP_BASE_URL")
  };
}
