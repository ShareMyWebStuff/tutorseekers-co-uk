import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";

import { domainForEnvironment } from "../config/domains";
import type { InitialImports } from "../config/imports";
import { CloudFrontImages } from "../constructs/cloudfront-images";

type CdnImagesStackProps = StackProps & {
  appEnv: "dev" | "stg" | "prd";
  imports: InitialImports;
};

export class CdnImagesStack extends Stack {
  public constructor(scope: Construct, id: string, props: CdnImagesStackProps) {
    super(scope, id, props);

    new CloudFrontImages(this, "CloudFrontImages", {
      domainName: domainForEnvironment(props.appEnv),
      publicBucketName: props.imports.buckets.public.name,
      cloudFrontCertificateArn: props.imports.certs.cloudFrontArn
    });
  }
}
