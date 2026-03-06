import {
  CfnOutput,
  Duration,
  Stack,
  type StackProps,
  aws_kms as kms,
  aws_s3 as s3,
  aws_ssm as ssm
} from "aws-cdk-lib";
import type { Construct } from "constructs";

import { BUCKET_ENVS, type BucketEnv } from "../config/envs";
import {
  BUCKET_PURPOSES,
  bucketArnParamPath,
  bucketName,
  bucketNameParamPath,
  sensitiveKmsArnParamPath,
  type BucketPurpose
} from "../config/naming";

type InitialBucketsStackProps = StackProps;
const LOCAL_CORS_ALLOWED_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"];

function shouldEnableVersioning(purpose: BucketPurpose): boolean {
  return purpose === "sensitive" || purpose === "private-docs";
}

export class InitialBucketsStack extends Stack {
  public constructor(scope: Construct, id: string, props: InitialBucketsStackProps) {
    super(scope, id, props);

    for (const environment of BUCKET_ENVS) {
      this.createBucketsForEnvironment(environment);
    }
  }

  private createBucketsForEnvironment(environment: BucketEnv): void {
    const sensitiveKey = new kms.Key(this, `${environment}SensitiveBucketKey`, {
      alias: `alias/tutorseekers-${environment}-sensitive`,
      enableKeyRotation: true,
      description: `KMS key for sensitive bucket (${environment})`
    });

    new ssm.StringParameter(this, `${environment}SensitiveKmsArnParam`, {
      parameterName: sensitiveKmsArnParamPath(environment),
      stringValue: sensitiveKey.keyArn
    });

    new CfnOutput(this, `${environment.toUpperCase()}SensitiveKmsKeyArn`, {
      value: sensitiveKey.keyArn
    });

    for (const purpose of BUCKET_PURPOSES) {
      const name = bucketName(environment, purpose);
      const isSensitive = purpose === "sensitive";
      const bucket = new s3.Bucket(this, `${environment}${this.toPascal(purpose)}Bucket`, {
        bucketName: name,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        encryption: isSensitive ? s3.BucketEncryption.KMS : s3.BucketEncryption.S3_MANAGED,
        encryptionKey: isSensitive ? sensitiveKey : undefined,
        versioned: shouldEnableVersioning(purpose),
        enforceSSL: true
      });

      this.applyLifecycleRules(bucket, purpose);
      this.applyCorsRules(bucket, purpose, environment);

      new ssm.StringParameter(this, `${environment}${this.toPascal(purpose)}NameParam`, {
        parameterName: bucketNameParamPath(environment, purpose),
        stringValue: bucket.bucketName
      });

      new ssm.StringParameter(this, `${environment}${this.toPascal(purpose)}ArnParam`, {
        parameterName: bucketArnParamPath(environment, purpose),
        stringValue: bucket.bucketArn
      });

      new CfnOutput(this, `${environment.toUpperCase()}${this.toPascal(purpose)}BucketName`, {
        value: bucket.bucketName
      });

      new CfnOutput(this, `${environment.toUpperCase()}${this.toPascal(purpose)}BucketArn`, {
        value: bucket.bucketArn
      });
    }
  }

  private applyLifecycleRules(bucket: s3.Bucket, purpose: BucketPurpose): void {
    if (purpose === "public") {
      bucket.addLifecycleRule({
        transitions: [
          {
            storageClass: s3.StorageClass.INTELLIGENT_TIERING,
            transitionAfter: Duration.days(30)
          }
        ]
      });
      return;
    }

    if (purpose === "logs") {
      bucket.addLifecycleRule({
        transitions: [
          {
            storageClass: s3.StorageClass.INFREQUENT_ACCESS,
            transitionAfter: Duration.days(30)
          }
        ],
        expiration: Duration.days(180)
      });
      return;
    }

    if (purpose === "data-imports") {
      bucket.addLifecycleRule({
        expiration: Duration.days(90)
      });
    }
  }

  private applyCorsRules(
    bucket: s3.Bucket,
    purpose: BucketPurpose,
    environment: BucketEnv
  ): void {
    // Keep CORS scoped to local buckets so browsers can upload via presigned URLs in dev.
    if (environment !== "lcl") {
      return;
    }

    if (purpose === "logs") {
      return;
    }

    bucket.addCorsRule({
      allowedOrigins: LOCAL_CORS_ALLOWED_ORIGINS,
      allowedMethods: [
        s3.HttpMethods.GET,
        s3.HttpMethods.HEAD,
        s3.HttpMethods.PUT,
        s3.HttpMethods.POST,
        s3.HttpMethods.DELETE
      ],
      allowedHeaders: ["*"],
      exposedHeaders: ["ETag", "x-amz-request-id", "x-amz-id-2"],
      maxAge: 3000
    });
  }

  private toPascal(value: string): string {
    return value
      .split("-")
      .map((segment) => `${segment.charAt(0).toUpperCase()}${segment.slice(1)}`)
      .join("");
  }
}
