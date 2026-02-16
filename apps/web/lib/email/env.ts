import "server-only";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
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