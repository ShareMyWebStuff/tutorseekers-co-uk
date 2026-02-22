import { CfnOutput, Stack, type StackProps, aws_ssm as ssm } from "aws-cdk-lib";
import type { Construct } from "constructs";

import { CERT_PARAM_PATHS } from "../config/naming";

type InitialGlobalStackProps = StackProps & {
  cloudFrontCertificateArn: string;
  regionalCertificateArn: string;
};

export class InitialGlobalStack extends Stack {
  public constructor(scope: Construct, id: string, props: InitialGlobalStackProps) {
    super(scope, id, props);

    new ssm.StringParameter(this, "CloudFrontCertificateArnParam", {
      parameterName: CERT_PARAM_PATHS.cloudFrontArn,
      stringValue: props.cloudFrontCertificateArn
    });

    new ssm.StringParameter(this, "RegionalCertificateArnParam", {
      parameterName: CERT_PARAM_PATHS.regionalArn,
      stringValue: props.regionalCertificateArn
    });

    new CfnOutput(this, "CloudFrontCertificateArn", {
      value: props.cloudFrontCertificateArn
    });

    new CfnOutput(this, "RegionalCertificateArn", {
      value: props.regionalCertificateArn
    });
  }
}
