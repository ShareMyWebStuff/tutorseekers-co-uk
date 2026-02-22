import "server-only";

import { S3Client } from "@aws-sdk/client-s3";

import { env } from "@/src/config/env";

let s3Client: S3Client | null = null;

export function getS3Client(): S3Client {
  if (s3Client) {
    return s3Client;
  }

  s3Client = new S3Client({
    region: env.aws.region,
    endpoint: env.isLocal ? env.aws.endpointUrl : undefined,
    forcePathStyle: env.isLocal
  });

  return s3Client;
}
