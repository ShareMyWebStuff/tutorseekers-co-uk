import type { BucketEnv } from "./envs";

export type StackEnvName = "initial" | "dev" | "stg" | "prd";

export type BucketPurpose =
  | "public"
  | "training-videos"
  | "sensitive"
  | "private-docs"
  | "data-imports"
  | "logs";

export const BUCKET_PURPOSES: readonly BucketPurpose[] = [
  "public",
  "training-videos",
  "sensitive",
  "private-docs",
  "data-imports",
  "logs"
];

export function stackName(environment: StackEnvName, stack: string): string {
  // CloudFormation stack names cannot contain underscores.
  return `tutorseekers-co-uk-${environment}-${stack}`;
}

export function bucketName(environment: BucketEnv, purpose: BucketPurpose): string {
  return `tutorseekers-co-uk-${environment}-${purpose}`;
}

export function bucketNameParamPath(environment: BucketEnv, purpose: BucketPurpose): string {
  return `/tutorseekers/initial/buckets/${environment}/${purpose}/name`;
}

export function bucketArnParamPath(environment: BucketEnv, purpose: BucketPurpose): string {
  return `/tutorseekers/initial/buckets/${environment}/${purpose}/arn`;
}

export function sensitiveKmsArnParamPath(environment: BucketEnv): string {
  return `/tutorseekers/initial/kms/${environment}/sensitive/arn`;
}

export const CERT_PARAM_PATHS = {
  cloudFrontArn: "/tutorseekers/initial/certs/cloudfront/arn",
  regionalArn: "/tutorseekers/initial/certs/regional/arn"
} as const;
