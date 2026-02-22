import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";

import { ROOT_DOMAIN } from "../config/domains";
import type { InitialImports } from "../config/imports";
import { SesReceive } from "../constructs/ses-receive";

type EmailStackProps = StackProps & {
  imports: InitialImports;
};

export class EmailStack extends Stack {
  public constructor(scope: Construct, id: string, props: EmailStackProps) {
    super(scope, id, props);

    new SesReceive(this, "SesReceive", {
      rootDomain: ROOT_DOMAIN,
      logsBucketName: props.imports.buckets.logs.name
    });
  }
}
