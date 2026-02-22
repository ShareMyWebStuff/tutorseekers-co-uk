import {
  CfnOutput,
  aws_route53 as route53,
  aws_s3 as s3,
  aws_ses as ses,
  aws_ses_actions as sesActions
} from "aws-cdk-lib";
import { Construct } from "constructs";

type SesReceiveProps = {
  rootDomain: string;
  logsBucketName: string;
};

export class SesReceive extends Construct {
  public constructor(scope: Construct, id: string, props: SesReceiveProps) {
    super(scope, id);

    const zone = route53.HostedZone.fromLookup(this, "HostedZone", {
      domainName: props.rootDomain
    });

    const identity = new ses.EmailIdentity(this, "DomainIdentity", {
      identity: ses.Identity.publicHostedZone(zone)
    });

    const logsBucket = s3.Bucket.fromBucketName(this, "LogsBucket", props.logsBucketName);

    const ruleSet = new ses.ReceiptRuleSet(this, "InboundRuleSet", {
      receiptRuleSetName: "tutorseekers-inbound"
    });

    ruleSet.addRule("StoreInboundEmails", {
      recipients: [props.rootDomain, `support@${props.rootDomain}`],
      actions: [
        new sesActions.S3({
          bucket: logsBucket,
          objectKeyPrefix: "inbound-email/"
        })
      ],
      enabled: true,
      scanEnabled: true
    });

    new CfnOutput(this, "SesIdentityArn", {
      value: identity.emailIdentityArn
    });
    new CfnOutput(this, "SesInboundS3Prefix", {
      value: `s3://${props.logsBucketName}/inbound-email/`
    });
  }
}
