import {
  CfnOutput,
  RemovalPolicy,
  Stack,
  aws_ec2 as ec2,
  aws_route53 as route53,
  aws_route53_targets as route53Targets,
  aws_secretsmanager as secretsmanager,
  type StackProps
} from "aws-cdk-lib";
import type { Construct } from "constructs";

import { ROOT_DOMAIN, domainForEnvironment, realtimeDomainForEnvironment } from "../config/domains";
import type { InitialImports } from "../config/imports";
import { NextJsEcsService } from "../constructs/ecs-nextjs";
import { SoketiEcsService } from "../constructs/ecs-soketi";
import type { FoundationStack } from "./foundation-stack";

type RuntimeStackProps = StackProps & {
  appEnv: "dev" | "stg" | "prd";
  imageTag: string;
  foundation: FoundationStack;
  imports: InitialImports;
  database?: {
    endpointHostname: string;
    endpointPort: number;
    secretArn: string;
  };
  publicMediaBaseUrl?: string;
};

function envFlag(name: string, defaultValue: boolean): boolean {
  const raw = process.env[name];
  if (!raw) {
    return defaultValue;
  }

  return ["1", "true", "yes"].includes(raw.trim().toLowerCase());
}

export class RuntimeStack extends Stack {
  public constructor(scope: Construct, id: string, props: RuntimeStackProps) {
    super(scope, id, props);

    const appDomain = domainForEnvironment(props.appEnv);
    const realtimeDomain = realtimeDomainForEnvironment(props.appEnv);
    const soketiAppId = process.env.SOKETI_APP_ID || process.env.PUSHER_APP_ID || `tutorseekers-${props.appEnv}`;
    const soketiAppKey =
      process.env.SOKETI_APP_KEY || process.env.PUSHER_APP_KEY || `tutorseekers-${props.appEnv}-realtime`;
    const soketiAppSecretArn = process.env.SOKETI_APP_SECRET_ARN || process.env.PUSHER_APP_SECRET_ARN;
    const soketiAppSecret = soketiAppSecretArn
      ? secretsmanager.Secret.fromSecretCompleteArn(this, "SoketiAppSecret", soketiAppSecretArn)
      : new secretsmanager.Secret(this, "GeneratedSoketiAppSecret", {
          description: `TutorSeekers ${props.appEnv} soketi app secret`,
          removalPolicy: props.appEnv === "prd" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
          generateSecretString: {
            excludePunctuation: true,
            passwordLength: 48,
            secretStringTemplate: JSON.stringify({
              appId: soketiAppId,
              appKey: soketiAppKey
            }),
            generateStringKey: "appSecret"
          }
        });
    const hostedZone = route53.HostedZone.fromLookup(this, "HostedZone", {
      domainName: ROOT_DOMAIN
    });

    const runtime = new NextJsEcsService(this, "NextJsRuntime", {
      appEnv: props.appEnv,
      vpc: props.foundation.vpc,
      repository: props.foundation.ecrRepository,
      imageTag: props.imageTag,
      regionalCertificateArn: props.imports.certs.regionalArn,
      logGroup: props.foundation.ecsLogGroup,
      bucketNames: {
        public: props.imports.buckets.public.name,
        trainingVideos: props.imports.buckets["training-videos"].name,
        sensitive: props.imports.buckets.sensitive.name,
        privateDocs: props.imports.buckets["private-docs"].name,
        dataImports: props.imports.buckets["data-imports"].name
      },
      sensitiveKmsArn: props.imports.kms.sensitiveArn,
      database: props.database,
      realtime: {
        appId: soketiAppId,
        appKey: soketiAppKey,
        appSecret: soketiAppSecret,
        host: realtimeDomain,
        port: 443,
        scheme: "https"
      },
      publicMediaBaseUrl: props.publicMediaBaseUrl
    });
    runtime.service.loadBalancer.setAttribute("idle_timeout.timeout_seconds", "3600");

    const loadBalancerSecurityGroup = runtime.service.loadBalancer.connections.securityGroups[0];
    if (!loadBalancerSecurityGroup) {
      throw new Error("Runtime load balancer security group was not created.");
    }

    const soketi = new SoketiEcsService(this, "SoketiRuntime", {
      appEnv: props.appEnv,
      vpc: props.foundation.vpc,
      cluster: runtime.service.cluster,
      listener: runtime.service.listener,
      loadBalancerSecurityGroup,
      realtimeDomain,
      appId: soketiAppId,
      appKey: soketiAppKey,
      appSecret: soketiAppSecret,
      containerImage: process.env.SOKETI_IMAGE,
      usePrivateSubnets: envFlag("SOKETI_USE_PRIVATE_SUBNETS", false)
    });

    // Allow runtime task SG to reach the DB SG on 3306 without cross-stack SG cycles.
    const runtimeServiceSecurityGroup = runtime.service.service.connections.securityGroups[0];
    if (!runtimeServiceSecurityGroup) {
      throw new Error("Runtime service security group was not created.");
    }

    new ec2.CfnSecurityGroupIngress(this, "RuntimeToDatabaseIngress3306", {
      groupId: props.foundation.dbSecurityGroup.securityGroupId,
      ipProtocol: "tcp",
      fromPort: 3306,
      toPort: 3306,
      sourceSecurityGroupId: runtimeServiceSecurityGroup.securityGroupId,
      description: "Allow runtime task security group to connect to MySQL"
    });
    new route53.ARecord(this, "AlbAliasARecord", {
      zone: hostedZone,
      recordName: appDomain,
      target: route53.RecordTarget.fromAlias(
        new route53Targets.LoadBalancerTarget(runtime.service.loadBalancer)
      )
    });

    new route53.AaaaRecord(this, "AlbAliasAaaaRecord", {
      zone: hostedZone,
      recordName: appDomain,
      target: route53.RecordTarget.fromAlias(
        new route53Targets.LoadBalancerTarget(runtime.service.loadBalancer)
      )
    });

    new route53.ARecord(this, "RealtimeAlbAliasARecord", {
      zone: hostedZone,
      recordName: realtimeDomain,
      target: route53.RecordTarget.fromAlias(
        new route53Targets.LoadBalancerTarget(runtime.service.loadBalancer)
      )
    });

    new route53.AaaaRecord(this, "RealtimeAlbAliasAaaaRecord", {
      zone: hostedZone,
      recordName: realtimeDomain,
      target: route53.RecordTarget.fromAlias(
        new route53Targets.LoadBalancerTarget(runtime.service.loadBalancer)
      )
    });

    new CfnOutput(this, "AlbDnsName", {
      value: runtime.service.loadBalancer.loadBalancerDnsName
    });
    new CfnOutput(this, "AppDomain", { value: appDomain });
    new CfnOutput(this, "AppUrl", { value: `https://${appDomain}` });
    new CfnOutput(this, "RealtimeDomain", { value: realtimeDomain });
    new CfnOutput(this, "RealtimeUrl", { value: soketi.endpointUrl });
    new CfnOutput(this, "SoketiServiceName", {
      value: soketi.service.serviceName
    });
    new CfnOutput(this, "SoketiTargetGroupArn", {
      value: soketi.targetGroup.targetGroupArn
    });
    new CfnOutput(this, "SoketiTargetGroupName", {
      value: soketi.targetGroup.targetGroupName
    });
    new CfnOutput(this, "SoketiSecretArn", {
      value: soketiAppSecret.secretArn
    });
    new CfnOutput(this, "EcsServiceName", {
      value: runtime.service.service.serviceName
    });
    new CfnOutput(this, "EcsClusterName", {
      value: runtime.service.cluster.clusterName
    });
    new CfnOutput(this, "TaskDefinitionArn", {
      value: runtime.service.taskDefinition.taskDefinitionArn
    });
  }
}
