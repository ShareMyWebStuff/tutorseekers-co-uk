import {
  CfnOutput,
  Duration,
  aws_certificatemanager as acm,
  aws_cloudfront as cloudfront,
  aws_cloudfront_origins as origins,
  aws_lambda as lambda,
  aws_s3 as s3
} from "aws-cdk-lib";
import { Construct } from "constructs";

type CloudFrontImagesProps = {
  domainName: string;
  publicBucketName: string;
  cloudFrontCertificateArn: string;
};

export class CloudFrontImages extends Construct {
  public readonly distribution: cloudfront.Distribution;

  public constructor(scope: Construct, id: string, props: CloudFrontImagesProps) {
    super(scope, id);

    const bucket = s3.Bucket.fromBucketName(this, "PublicBucket", props.publicBucketName);
    const certificate = acm.Certificate.fromCertificateArn(
      this,
      "CloudFrontCertificate",
      props.cloudFrontCertificateArn
    );

    const imageEdgeFunction = new cloudfront.experimental.EdgeFunction(this, "ImageEdgeFunction", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(`
exports.handler = async (event) => {
  // Placeholder Lambda@Edge hook for on-demand image resizing flow.
  // Production implementation should use Sharp and route generated variants.
  return event.Records[0].cf.request;
};
      `)
    });

    this.distribution = new cloudfront.Distribution(this, "PublicMediaDistribution", {
      domainNames: [props.domainName],
      certificate,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED
      },
      additionalBehaviors: {
        "images/*": {
          origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          edgeLambdas: [
            {
              eventType: cloudfront.LambdaEdgeEventType.ORIGIN_REQUEST,
              functionVersion: imageEdgeFunction.currentVersion,
              includeBody: false
            }
          ]
        }
      },
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      enableLogging: true,
      comment: "TutorSeekers public media distribution"
    });

    new CfnOutput(this, "CloudFrontDistributionId", {
      value: this.distribution.distributionId
    });

    new CfnOutput(this, "CloudFrontDomainName", {
      value: this.distribution.domainName
    });

    new CfnOutput(this, "CloudFrontImagePathPattern", {
      value: "https://<domain>/images/<key>?w=...&h=..."
    });
  }
}
