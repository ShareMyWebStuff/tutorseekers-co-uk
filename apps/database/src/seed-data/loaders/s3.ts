import type { SeedConfig } from "../types.js";

type EnsureS3ObjectOptions = {
  sourceFilePath: string;
  uploadTargetPath: string;
  copyFile: boolean;
  strictExistsOnly: boolean;
};

function trimSlashes(value: string): string {
  return value.replace(/^\/+|\/+$/g, "");
}

function hasAwsCredentialHints(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID ||
      process.env.AWS_PROFILE ||
      process.env.AWS_WEB_IDENTITY_TOKEN_FILE ||
      process.env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI
  );
}

export function ensureS3Config(config: SeedConfig): void {
  if (!config.s3Region || !config.s3BucketName) {
    throw new Error(
      "[database] AWS seed target requires S3_REGION and S3_BUCKET_NAME environment variables."
    );
  }
}

export function buildS3ObjectKey(config: SeedConfig, uploadTargetPath: string): string {
  const prefix = trimSlashes(config.s3Prefix || "");
  const target = trimSlashes(uploadTargetPath);
  if (!prefix) {
    return target;
  }

  return `${prefix}/${target}`;
}

export function buildS3Uri(config: SeedConfig, objectKey: string): string {
  ensureS3Config(config);
  return `s3-${config.s3Region}://${config.s3BucketName}/${trimSlashes(objectKey)}`;
}

export async function ensureS3ObjectAvailable(
  config: SeedConfig,
  options: EnsureS3ObjectOptions
): Promise<string> {
  ensureS3Config(config);
  const objectKey = buildS3ObjectKey(config, options.uploadTargetPath);

  if (options.copyFile) {
    if (!hasAwsCredentialHints()) {
      throw new Error(
        `[database] copyFile=true for AWS target requires AWS credentials. Set AWS_PROFILE or standard AWS credential env vars before uploading "${options.sourceFilePath}" to s3://${config.s3BucketName}/${objectKey}.`
      );
    }

    throw new Error(
      `[database] copyFile=true for AWS target is scaffolded but not implemented. Upload "${options.sourceFilePath}" to s3://${config.s3BucketName}/${objectKey}, then rerun with copyFile=false.`
    );
  }

  if (options.strictExistsOnly) {
    // No AWS SDK dependency yet. Validate config and continue with explicit assumption.
    // The DB engine will fail with a clear error if the object does not exist.
  }

  return objectKey;
}

