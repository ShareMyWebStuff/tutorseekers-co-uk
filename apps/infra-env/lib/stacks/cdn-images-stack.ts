import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";

import type { InitialImports } from "../config/imports";
import { CloudFrontImages } from "../constructs/cloudfront-images";

type CdnImagesStackProps = StackProps & {
  imports: InitialImports;
};

export class CdnImagesStack extends Stack {
  public readonly mediaBaseUrl: string;

  public constructor(scope: Construct, id: string, props: CdnImagesStackProps) {
    super(scope, id, props);

    const cloudFront = new CloudFrontImages(this, "CloudFrontImages", {
      publicBucketName: props.imports.buckets.public.name
    });

    this.mediaBaseUrl = `https://${cloudFront.distribution.domainName}`;
  }
}
