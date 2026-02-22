import { App } from "aws-cdk-lib";

import { DOMAIN_ALIASES, ROOT_DOMAIN } from "./config/domains";
import { stackName } from "./config/naming";
import { InitialBucketsStack } from "./stacks/initial-buckets-stack";
import { InitialGithubOidcStack } from "./stacks/initial-github-oidc-stack";
import { InitialGlobalStack } from "./stacks/initial-global-stack";
import { InitialRegionalCertStack } from "./stacks/initial-regional-cert-stack";
import { InitialUsEast1CertStack } from "./stacks/initial-us-east-1-cert-stack";

function getRequiredAccount(): string {
  const account = process.env.CDK_DEFAULT_ACCOUNT;
  if (!account) {
    throw new Error("CDK_DEFAULT_ACCOUNT is required.");
  }
  return account;
}

export function synthInfraInitialApp(): App {
  const app = new App();

  const account = getRequiredAccount();
  const region = app.node.tryGetContext("region") ?? "eu-west-2";
  const enableGithubOidc =
    (app.node.tryGetContext("enableGithubOidc") ?? "true").toString() !== "false";
  const githubRepository = app.node.tryGetContext("githubRepository") ?? "CHANGE_ME_ORG/CHANGE_ME_REPO";
  const githubOidcProviderArn =
    process.env.GITHUB_OIDC_PROVIDER_ARN ??
    app.node.tryGetContext("githubOidcProviderArn") ??
    "arn:aws:iam::216211142709:oidc-provider/token.actions.githubusercontent.com";

  const cloudFrontCertStack = new InitialUsEast1CertStack(
    app,
    stackName("initial", "us-east-1-cert"),
    {
      env: { account, region: "us-east-1" },
      crossRegionReferences: true,
      rootDomain: ROOT_DOMAIN,
      subjectAlternativeNames: DOMAIN_ALIASES.filter((name) => name !== ROOT_DOMAIN)
    }
  );

  const regionalCertStack = new InitialRegionalCertStack(
    app,
    stackName("initial", "regional-cert"),
    {
      env: { account, region },
      crossRegionReferences: true,
      rootDomain: ROOT_DOMAIN,
      subjectAlternativeNames: DOMAIN_ALIASES.filter((name) => name !== ROOT_DOMAIN)
    }
  );

  new InitialBucketsStack(app, stackName("initial", "buckets"), {
    env: { account, region }
  });

  new InitialGlobalStack(app, stackName("initial", "global"), {
    env: { account, region },
    crossRegionReferences: true,
    cloudFrontCertificateArn: cloudFrontCertStack.certificateArn,
    regionalCertificateArn: regionalCertStack.certificateArn
  });

  if (enableGithubOidc) {
    new InitialGithubOidcStack(app, stackName("initial", "github-oidc"), {
      env: { account, region },
      repository: githubRepository,
      providerArn: githubOidcProviderArn
    });
  }

  return app;
}
