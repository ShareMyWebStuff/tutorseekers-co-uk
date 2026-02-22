import type { DeployEnvironment } from "./env";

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

export function stackName(environment: DeployEnvironment, name: string): string {
  // CloudFormation stack names cannot contain underscores.
  return `tutorseekers-co-uk-${environment}-${name}`;
}

export function initialBucketNameParamPath(
  environment: DeployEnvironment,
  purpose: BucketPurpose
): string {
  return `/tutorseekers/initial/buckets/${environment}/${purpose}/name`;
}

export function initialBucketArnParamPath(
  environment: DeployEnvironment,
  purpose: BucketPurpose
): string {
  return `/tutorseekers/initial/buckets/${environment}/${purpose}/arn`;
}

export function initialSensitiveKmsArnPath(environment: DeployEnvironment): string {
  return `/tutorseekers/initial/kms/${environment}/sensitive/arn`;
}

export const INITIAL_CERT_PARAM_PATHS = {
  cloudFrontArn: "/tutorseekers/initial/certs/cloudfront/arn",
  regionalArn: "/tutorseekers/initial/certs/regional/arn"
} as const;
