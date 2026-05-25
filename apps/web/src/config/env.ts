import "server-only";

const APP_ENV_VALUES = ["local", "dev", "stg", "prd"] as const;
type AppEnvironment = (typeof APP_ENV_VALUES)[number];

const BUCKET_ENV_VALUES = ["dev", "stg", "prd", "lcl"] as const;
type BucketEnvironment = (typeof BUCKET_ENV_VALUES)[number];

const EMAIL_PROVIDER_VALUES = ["ses", "resend"] as const;
type EmailProvider = (typeof EMAIL_PROVIDER_VALUES)[number];

const SKIP_ENV_VALIDATION =
  process.env.SKIP_ENV_VALIDATION === "1" ||
  process.env.SKIP_ENV_VALIDATION?.toLowerCase() === "true";

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    if (SKIP_ENV_VALIDATION) {
      return `__MISSING_${name}__`;
    }
    throw new Error(`[env] Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function optional(name: string): string | undefined {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    return undefined;
  }
  return value.trim();
}

function asNumber(name: string, defaultValue?: number): number {
  const raw = process.env[name];
  if (!raw || raw.trim().length === 0) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`[env] Missing required numeric environment variable: ${name}`);
  }

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) {
    throw new Error(`[env] Invalid numeric environment variable: ${name}`);
  }
  return parsed;
}

function asAppEnv(value: string | undefined): AppEnvironment {
  const normalized = (value?.trim().toLowerCase() || "local") as AppEnvironment;
  if (!APP_ENV_VALUES.includes(normalized)) {
    throw new Error(`[env] APP_ENV must be one of ${APP_ENV_VALUES.join(", ")}`);
  }
  return normalized;
}

function asBucketEnv(value: string | undefined): BucketEnvironment {
  const normalized = (value?.trim().toLowerCase() || "lcl") as BucketEnvironment;
  if (!BUCKET_ENV_VALUES.includes(normalized)) {
    throw new Error(`[env] BUCKET_ENV must be one of ${BUCKET_ENV_VALUES.join(", ")}`);
  }
  return normalized;
}

function asEmailProvider(value: string | undefined): EmailProvider {
  const normalized = (value?.trim().toLowerCase() || "ses") as EmailProvider;
  if (!EMAIL_PROVIDER_VALUES.includes(normalized)) {
    throw new Error(`[env] EMAIL_PROVIDER must be one of ${EMAIL_PROVIDER_VALUES.join(", ")}`);
  }
  return normalized;
}

function defaultBucketName(bucketEnv: BucketEnvironment, purpose: string): string {
  return `tutorseekers-co-uk-${bucketEnv}-${purpose}`;
}

const appEnv = asAppEnv(process.env.APP_ENV);
const isLocal = appEnv === "local";
const bucketEnv = asBucketEnv(process.env.BUCKET_ENV ?? (isLocal ? "lcl" : appEnv));
const emailProvider = asEmailProvider(process.env.EMAIL_PROVIDER);

const dbName =
  process.env.DB_NAME?.trim() ||
  process.env.DB_DATABASE?.trim() ||
  (SKIP_ENV_VALIDATION ? "__MISSING_DB_NAME__" : undefined);
if (!dbName && !SKIP_ENV_VALIDATION) {
  throw new Error("[env] Missing required environment variable: DB_NAME (or DB_DATABASE)");
}

const dbPassword = optional("DB_PASSWORD");
const dbSecretArn = optional("DB_SECRET_ARN");

if (isLocal && !dbPassword && !SKIP_ENV_VALIDATION) {
  throw new Error("[env] DB_PASSWORD is required when APP_ENV=local.");
}

if (!isLocal && !dbSecretArn && !SKIP_ENV_VALIDATION) {
  throw new Error("[env] DB_SECRET_ARN is required when APP_ENV is dev, stg, or prd.");
}

export const env = {
  appEnv,
  isLocal,
  bucketEnv,
  aws: {
    region: process.env.AWS_REGION?.trim() || "eu-west-2"
  },
  buckets: {
    public: process.env.AWS_S3_PUBLIC_BUCKET?.trim() || defaultBucketName(bucketEnv, "public"),
    trainingVideos:
      process.env.AWS_S3_TRAINING_BUCKET?.trim() ||
      defaultBucketName(bucketEnv, "training-videos"),
    sensitive:
      process.env.AWS_S3_SENSITIVE_BUCKET?.trim() ||
      defaultBucketName(bucketEnv, "sensitive"),
    privateDocs:
      process.env.AWS_S3_PRIVATE_DOCS_BUCKET?.trim() ||
      defaultBucketName(bucketEnv, "private-docs"),
    dataImports:
      process.env.AWS_S3_DATA_IMPORTS_BUCKET?.trim() ||
      defaultBucketName(bucketEnv, "data-imports")
  },
  media: {
    publicBaseUrl: process.env.PUBLIC_MEDIA_BASE_URL?.trim() || ""
  },
  db: {
    host: required("DB_HOST"),
    port: asNumber("DB_PORT", 3306),
    name: dbName,
    user: required("DB_USER"),
    password: dbPassword,
    secretArn: dbSecretArn
  },
  integrations: {
    google: {
      clientId: optional("GOOGLE_CLIENT_ID") ?? "",
      clientSecret: optional("GOOGLE_CLIENT_SECRET") ?? ""
    },
    stripe: {
      publicKey: optional("STRIPE_PUBLIC_KEY") ?? "",
      secretKey: optional("STRIPE_SECRET_KEY") ?? ""
    },
    pusher: {
      appId: optional("PUSHER_APP_ID") ?? "",
      key: optional("PUSHER_APP_KEY") ?? optional("PUSHER_KEY") ?? "",
      secret: optional("PUSHER_APP_SECRET") ?? optional("PUSHER_SECRET") ?? "",
      cluster: optional("PUSHER_CLUSTER") ?? "mt1",
      host: optional("PUSHER_HOST") ?? "",
      port: asNumber("PUSHER_PORT", 6001),
      scheme: optional("PUSHER_SCHEME") ?? "http"
    }
  },
  email: {
    provider: emailProvider,
    from:
      process.env.EMAIL_FROM?.trim() ||
      process.env.RESEND_FROM_EMAIL?.trim() ||
      process.env.SES_FROM?.trim() ||
      "support@tutorseekers.co.uk",
    resendApiKey: optional("RESEND_API_KEY"),
    devRecipient: optional("DEV_EMAIL_RECIPIENT")
  },
  uploads: {
    allowDevMockAuth:
      process.env.UPLOAD_MOCK_AUTH === "true" || process.env.UPLOAD_DEV_MOCK_AUTH === "true",
    mockRole: (process.env.UPLOAD_MOCK_ROLE || "tutor").toLowerCase()
  }
} as const;

export { appEnv, isLocal };
