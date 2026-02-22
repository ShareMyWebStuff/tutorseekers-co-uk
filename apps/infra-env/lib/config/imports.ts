import { aws_ssm as ssm } from "aws-cdk-lib";
import type { Construct } from "constructs";

import type { DeployEnvironment } from "./env";
import {
  BUCKET_PURPOSES,
  INITIAL_CERT_PARAM_PATHS,
  initialBucketArnParamPath,
  initialBucketNameParamPath,
  initialSensitiveKmsArnPath,
  type BucketPurpose
} from "./naming";

type BucketImport = {
  name: string;
  arn: string;
};

export type InitialImports = {
  buckets: Record<BucketPurpose, BucketImport>;
  certs: {
    cloudFrontArn: string;
    regionalArn: string;
  };
  kms: {
    sensitiveArn: string;
  };
};

function readStringParameter(scope: Construct, path: string): string {
  return ssm.StringParameter.valueForStringParameter(scope, path);
}

export function readInitialImports(scope: Construct, environment: DeployEnvironment): InitialImports {
  const buckets = BUCKET_PURPOSES.reduce<Record<BucketPurpose, BucketImport>>((acc, purpose) => {
    acc[purpose] = {
      name: readStringParameter(scope, initialBucketNameParamPath(environment, purpose)),
      arn: readStringParameter(scope, initialBucketArnParamPath(environment, purpose))
    };
    return acc;
  }, {} as Record<BucketPurpose, BucketImport>);

  return {
    buckets,
    certs: {
      cloudFrontArn:
        process.env.INITIAL_CLOUDFRONT_CERT_ARN ??
        readStringParameter(scope, INITIAL_CERT_PARAM_PATHS.cloudFrontArn),
      regionalArn: readStringParameter(scope, INITIAL_CERT_PARAM_PATHS.regionalArn)
    },
    kms: {
      sensitiveArn: readStringParameter(scope, initialSensitiveKmsArnPath(environment))
    }
  };
}
