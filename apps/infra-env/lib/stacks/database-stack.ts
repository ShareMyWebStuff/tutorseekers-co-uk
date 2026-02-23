import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";

import { AuroraMysql } from "../constructs/aurora-mysql";
import type { FoundationStack } from "./foundation-stack";

type DatabaseStackProps = StackProps & {
  appEnv: "dev" | "stg" | "prd";
  foundation: FoundationStack;
};

export class DatabaseStack extends Stack {
  public readonly endpointHostname: string;
  public readonly endpointPort: number;
  public readonly secretArn: string;

  public constructor(scope: Construct, id: string, props: DatabaseStackProps) {
    super(scope, id, props);

    const database = new AuroraMysql(this, "AuroraMysql", {
      appEnv: props.appEnv,
      vpc: props.foundation.vpc,
      dbSecurityGroup: props.foundation.dbSecurityGroup
    });

    const secretArn = database.cluster.secret?.secretArn;
    if (!secretArn) {
      throw new Error("Aurora secret ARN is missing.");
    }

    this.endpointHostname = database.cluster.clusterEndpoint.hostname;
    this.endpointPort = database.cluster.clusterEndpoint.port;
    this.secretArn = secretArn;
  }
}
