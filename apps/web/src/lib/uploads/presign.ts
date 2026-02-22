import "server-only";

import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { getS3Client } from "@/src/lib/aws/s3Client";

const DEFAULT_EXPIRY_SECONDS = 900;

export async function getPresignedPutUrl(
  bucket: string,
  key: string,
  contentType: string,
  expiresSec = DEFAULT_EXPIRY_SECONDS
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType
  });
  return getSignedUrl(getS3Client(), command, { expiresIn: expiresSec });
}

export async function getPresignedGetUrl(
  bucket: string,
  key: string,
  expiresSec = DEFAULT_EXPIRY_SECONDS
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key
  });
  return getSignedUrl(getS3Client(), command, { expiresIn: expiresSec });
}
