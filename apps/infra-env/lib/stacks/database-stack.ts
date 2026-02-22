import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";

import { AuroraMysql } from "../constructs/aurora-mysql";
import type { FoundationStack } from "./foundation-stack";

type DatabaseStackProps = StackProps & {
  appEnv: "dev" | "stg" | "prd";
  foundation: FoundationStack;
};

export class DatabaseStack extends Stack {
  public constructor(scope: Construct, id: string, props: DatabaseStackProps) {
    super(scope, id, props);

    new AuroraMysql(this, "AuroraMysql", {
      appEnv: props.appEnv,
      vpc: props.foundation.vpc,
      dbSecurityGroup: props.foundation.dbSecurityGroup
    });
  }
}
