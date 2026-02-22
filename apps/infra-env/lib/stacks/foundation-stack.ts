import {
  CfnOutput,
  RemovalPolicy,
  Stack,
  type StackProps,
  aws_ec2 as ec2,
  aws_ecr as ecr,
  aws_logs as logs
} from "aws-cdk-lib";
import type { Construct } from "constructs";

import { AppVpc } from "../constructs/vpc";

type FoundationStackProps = StackProps & {
  appEnv: "dev" | "stg" | "prd";
  enableInterfaceEndpoints: boolean;
};

export class FoundationStack extends Stack {
  public readonly vpc: ec2.IVpc;
  public readonly albSecurityGroup: ec2.SecurityGroup;
  public readonly ecsSecurityGroup: ec2.SecurityGroup;
  public readonly dbSecurityGroup: ec2.SecurityGroup;
  public readonly ecrRepository: ecr.Repository;
  public readonly ecsLogGroup: logs.LogGroup;

  public constructor(scope: Construct, id: string, props: FoundationStackProps) {
    super(scope, id, props);

    const appVpc = new AppVpc(this, "AppVpc", {
      enableInterfaceEndpoints: props.enableInterfaceEndpoints
    });
    this.vpc = appVpc.vpc;

    this.albSecurityGroup = new ec2.SecurityGroup(this, "AlbSecurityGroup", {
      vpc: this.vpc,
      description: "ALB ingress security group",
      allowAllOutbound: true
    });
    this.albSecurityGroup.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(443), "HTTPS ingress");
    this.albSecurityGroup.addIngressRule(ec2.Peer.anyIpv4(), ec2.Port.tcp(80), "HTTP redirect ingress");

    this.ecsSecurityGroup = new ec2.SecurityGroup(this, "EcsSecurityGroup", {
      vpc: this.vpc,
      description: "ECS tasks security group",
      allowAllOutbound: true
    });
    this.ecsSecurityGroup.addIngressRule(
      this.albSecurityGroup,
      ec2.Port.tcp(3000),
      "Allow ALB to reach Next.js container"
    );

    this.dbSecurityGroup = new ec2.SecurityGroup(this, "DbSecurityGroup", {
      vpc: this.vpc,
      description: "Database security group",
      allowAllOutbound: true
    });
    this.dbSecurityGroup.addIngressRule(
      this.ecsSecurityGroup,
      ec2.Port.tcp(3306),
      "Allow ECS tasks to connect to MySQL"
    );

    this.ecrRepository = new ecr.Repository(this, "WebRepository", {
      repositoryName: `tutorseekers-co-uk-web-${props.appEnv}`,
      imageScanOnPush: true,
      imageTagMutability: ecr.TagMutability.MUTABLE,
      removalPolicy: props.appEnv === "prd" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY
    });

    this.ecsLogGroup = new logs.LogGroup(this, "WebLogGroup", {
      logGroupName: `/ecs/tutorseekers/${props.appEnv}/web`,
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: props.appEnv === "prd" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY
    });

    new CfnOutput(this, "VpcId", { value: this.vpc.vpcId });
    new CfnOutput(this, "PublicSubnetIds", {
      value: this.vpc.publicSubnets.map((subnet) => subnet.subnetId).join(",")
    });
    new CfnOutput(this, "PrivateSubnetIds", {
      value: this.vpc.isolatedSubnets.map((subnet) => subnet.subnetId).join(",")
    });
    new CfnOutput(this, "AlbSecurityGroupId", { value: this.albSecurityGroup.securityGroupId });
    new CfnOutput(this, "EcsSecurityGroupId", { value: this.ecsSecurityGroup.securityGroupId });
    new CfnOutput(this, "DbSecurityGroupId", { value: this.dbSecurityGroup.securityGroupId });
    new CfnOutput(this, "EcrRepositoryUri", { value: this.ecrRepository.repositoryUri });
    new CfnOutput(this, "WebLogGroupName", { value: this.ecsLogGroup.logGroupName });
  }
}
