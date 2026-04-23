import "server-only";

const SKIP_ENV_VALIDATION =
  process.env.SKIP_ENV_VALIDATION === "1" ||
  process.env.SKIP_ENV_VALIDATION?.toLowerCase() === "true";

function optionalEnv(name: string): string | undefined {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    return undefined;
  }

  return value.trim();
}

function toBoolean(value: string | undefined): boolean | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "yes") {
    return true;
  }

  if (normalized === "false" || normalized === "0" || normalized === "no") {
    return false;
  }

  return undefined;
}

export type BedrockModerationEnv = {
  enabled: boolean;
  region: string | null;
  modelId: string | null;
};

export function getBedrockModerationEnv(): BedrockModerationEnv {
  const enabledOverride = toBoolean(optionalEnv("BEDROCK_PROFILE_MODERATION_ENABLED"));
  const region =
    optionalEnv("BEDROCK_PROFILE_MODERATION_REGION") ??
    optionalEnv("AWS_REGION") ??
    null;
  const modelId = optionalEnv("BEDROCK_PROFILE_MODERATION_MODEL_ID") ?? null;
  const enabled = enabledOverride ?? modelId !== null;

  if (!enabled) {
    return {
      enabled: false,
      region,
      modelId
    };
  }

  if (!region) {
    if (SKIP_ENV_VALIDATION) {
      return {
        enabled: false,
        region: null,
        modelId
      };
    }

    throw new Error("[moderation] Missing required environment variable: BEDROCK_PROFILE_MODERATION_REGION or AWS_REGION");
  }

  if (!modelId) {
    if (SKIP_ENV_VALIDATION) {
      return {
        enabled: false,
        region,
        modelId: null
      };
    }

    throw new Error("[moderation] Missing required environment variable: BEDROCK_PROFILE_MODERATION_MODEL_ID");
  }

  return {
    enabled: true,
    region,
    modelId
  };
}
