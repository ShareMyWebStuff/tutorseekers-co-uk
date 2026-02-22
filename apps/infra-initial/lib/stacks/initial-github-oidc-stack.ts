import { CfnOutput, Stack, type StackProps, aws_iam as iam, aws_ssm as ssm } from "aws-cdk-lib";
import type { Construct } from "constructs";

type InitialGithubOidcStackProps = StackProps & {
  repository: string;
  providerArn: string;
};

function splitRepository(repository: string): { owner: string; repo: string } {
  const [owner, repo] = repository.split("/");
  if (!owner || !repo) {
    throw new Error(
      `Invalid githubRepository context value "${repository}". Expected owner/repo.`
    );
  }
  return { owner, repo };
}

export class InitialGithubOidcStack extends Stack {
  public constructor(scope: Construct, id: string, props: InitialGithubOidcStackProps) {
    super(scope, id, props);

    const { owner, repo } = splitRepository(props.repository);

    iam.OpenIdConnectProvider.fromOpenIdConnectProviderArn(
      this,
      "GitHubProvider",
      props.providerArn
    );

    const principal = new iam.WebIdentityPrincipal(props.providerArn, {
      StringEquals: {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
      },
      StringLike: {
        "token.actions.githubusercontent.com:sub": [
          `repo:${owner}/${repo}:ref:refs/heads/main`,
          `repo:${owner}/${repo}:environment:*`
        ]
      }
    });

    const bootstrapRole = new iam.Role(this, "GithubBootstrapDeployRole", {
      roleName: "tutorseekers-bootstrap-deploy-role",
      assumedBy: principal,
      description: "Bootstrap/admin deploy role for infra-initial deployments via GitHub Actions."
    });
    bootstrapRole.addManagedPolicy(
      iam.ManagedPolicy.fromAwsManagedPolicyName("AdministratorAccess")
    );

    const envDeployRole = new iam.Role(this, "GithubEnvDeployRole", {
      roleName: "tutorseekers-env-deploy-role",
      assumedBy: principal,
      description: "Environment deploy role for infra-env deployments via GitHub Actions."
    });
    envDeployRole.addManagedPolicy(
      iam.ManagedPolicy.fromAwsManagedPolicyName("AdministratorAccess")
    );

    new ssm.StringParameter(this, "GithubOidcProviderArnParam", {
      parameterName: "/tutorseekers/initial/github/oidc-provider-arn",
      stringValue: props.providerArn
    });

    new ssm.StringParameter(this, "GithubBootstrapDeployRoleArnParam", {
      parameterName: "/tutorseekers/initial/github/bootstrap-role-arn",
      stringValue: bootstrapRole.roleArn
    });

    new ssm.StringParameter(this, "GithubEnvDeployRoleArnParam", {
      parameterName: "/tutorseekers/initial/github/env-role-arn",
      stringValue: envDeployRole.roleArn
    });

    new CfnOutput(this, "GithubOidcProviderArn", {
      value: props.providerArn
    });
    new CfnOutput(this, "GithubBootstrapDeployRoleArn", {
      value: bootstrapRole.roleArn
    });
    new CfnOutput(this, "GithubEnvDeployRoleArn", {
      value: envDeployRole.roleArn
    });
  }
}
