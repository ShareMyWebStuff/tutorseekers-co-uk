import {
  CfnOutput,
  Stack,
  aws_ec2 as ec2,
  aws_route53 as route53,
  aws_route53_targets as route53Targets,
  type StackProps
} from "aws-cdk-lib";
import type { Construct } from "constructs";

import { ROOT_DOMAIN, domainForEnvironment } from "../config/domains";
import type { InitialImports } from "../config/imports";
import { NextJsEcsService } from "../constructs/ecs-nextjs";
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

export class RuntimeStack extends Stack {
  public constructor(scope: Construct, id: string, props: RuntimeStackProps) {
    super(scope, id, props);

    const appDomain = domainForEnvironment(props.appEnv);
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
      publicMediaBaseUrl: props.publicMediaBaseUrl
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

    new CfnOutput(this, "AlbDnsName", {
      value: runtime.service.loadBalancer.loadBalancerDnsName
    });
    new CfnOutput(this, "AppDomain", { value: appDomain });
    new CfnOutput(this, "AppUrl", { value: `https://${appDomain}` });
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
