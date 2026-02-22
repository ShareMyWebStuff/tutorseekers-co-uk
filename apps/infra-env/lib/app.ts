import { App } from "aws-cdk-lib";

import { readBooleanContext, readDeployEnvironment } from "./config/env";
import { readInitialImports } from "./config/imports";
import { stackName } from "./config/naming";
import { CdnImagesStack } from "./stacks/cdn-images-stack";
import { DatabaseStack } from "./stacks/database-stack";
import { EmailStack } from "./stacks/email-stack";
import { FoundationStack } from "./stacks/foundation-stack";
import { RuntimeStack } from "./stacks/runtime-stack";

function getRequiredAccount(): string {
  const account = process.env.CDK_DEFAULT_ACCOUNT;
  if (!account) {
    throw new Error("CDK_DEFAULT_ACCOUNT is required.");
  }
  return account;
}

export function synthInfraEnvApp(): App {
  const app = new App();

  const account = getRequiredAccount();
  const region = app.node.tryGetContext("region") ?? "eu-west-2";
  const appEnv = readDeployEnvironment(app);
  const imageTag =
    process.env.IMAGE_TAG ?? app.node.tryGetContext("imageTag") ?? "latest";

  const enableRuntime = readBooleanContext(app, "enableRuntime", true);
  const enableCdnImages = readBooleanContext(app, "enableCdnImages", false);
  const enableDatabase = readBooleanContext(app, "enableDatabase", false);
  const enableEmail = readBooleanContext(app, "enableEmail", false);
  const enableInterfaceEndpoints = readBooleanContext(
    app,
    "enableInterfaceEndpoints",
    false
  );

  const foundation = new FoundationStack(app, stackName(appEnv, "foundation"), {
    env: { account, region },
    appEnv,
    enableInterfaceEndpoints
  });
  const imports = readInitialImports(foundation, appEnv);

  if (enableRuntime) {
    new RuntimeStack(app, stackName(appEnv, "runtime"), {
      env: { account, region },
      appEnv,
      imageTag,
      foundation,
      imports
    });
  }

  if (enableCdnImages) {
    new CdnImagesStack(app, stackName(appEnv, "cdn-images"), {
      env: { account, region },
      appEnv,
      imports
    });
  }

  if (enableDatabase) {
    new DatabaseStack(app, stackName(appEnv, "database"), {
      env: { account, region },
      appEnv,
      foundation
    });
  }

  if (enableEmail) {
    new EmailStack(app, stackName(appEnv, "email"), {
      env: { account, region },
      imports
    });
  }

  return app;
}
