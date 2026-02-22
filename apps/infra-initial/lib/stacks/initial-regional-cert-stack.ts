import { CfnOutput, Stack, type StackProps, aws_certificatemanager as acm, aws_route53 as route53 } from "aws-cdk-lib";
import type { Construct } from "constructs";

type InitialRegionalCertStackProps = StackProps & {
  rootDomain: string;
  subjectAlternativeNames: string[];
};

export class InitialRegionalCertStack extends Stack {
  public readonly certificateArn: string;

  public constructor(scope: Construct, id: string, props: InitialRegionalCertStackProps) {
    super(scope, id, props);

    const hostedZone = route53.HostedZone.fromLookup(this, "HostedZone", {
      domainName: props.rootDomain
    });

    const certificate = new acm.Certificate(this, "RegionalAlbCertificate", {
      domainName: props.rootDomain,
      subjectAlternativeNames: props.subjectAlternativeNames,
      validation: acm.CertificateValidation.fromDns(hostedZone)
    });

    this.certificateArn = certificate.certificateArn;

    new CfnOutput(this, "RegionalCertificateArn", {
      value: this.certificateArn
    });
  }
}
