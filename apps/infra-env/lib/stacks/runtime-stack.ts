import { CfnOutput, Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";

import type { InitialImports } from "../config/imports";
import { NextJsEcsService } from "../constructs/ecs-nextjs";
import type { FoundationStack } from "./foundation-stack";

type RuntimeStackProps = StackProps & {
  appEnv: "dev" | "stg" | "prd";
  imageTag: string;
  foundation: FoundationStack;
  imports: InitialImports;
};

export class RuntimeStack extends Stack {
  public constructor(scope: Construct, id: string, props: RuntimeStackProps) {
    super(scope, id, props);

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
      sensitiveKmsArn: props.imports.kms.sensitiveArn
    });

    new CfnOutput(this, "AlbDnsName", {
      value: runtime.service.loadBalancer.loadBalancerDnsName
    });
    new CfnOutput(this, "EcsServiceName", {
      value: runtime.service.service.serviceName
    });
    new CfnOutput(this, "TaskDefinitionArn", {
      value: runtime.service.taskDefinition.taskDefinitionArn
    });
  }
}
