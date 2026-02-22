# infra-initial

CDK app for one-time/shared TutorSeekers resources.

## What it creates

- Route53 hosted zone lookup usage for `tutorseekers.co.uk`
- ACM cert in `us-east-1` for CloudFront
- ACM cert in regional deployment region (default `eu-west-2`) for ALB
- S3 buckets for all env variants: `dev`, `stg`, `prd`, `lcl`
- Optional GitHub OIDC deploy roles (imports existing OIDC provider ARN)
- SSM parameters for cross-app imports

## Stack names

All stacks follow:

`tutorseekers-co-uk-initial-<stackName>`

## SSM parameter strategy

This app writes deterministic parameters used by `apps/infra-env`, for example:

- `/tutorseekers/initial/buckets/dev/public/name`
- `/tutorseekers/initial/buckets/dev/public/arn`
- `/tutorseekers/initial/certs/cloudfront/arn`
- `/tutorseekers/initial/certs/regional/arn`

## Commands

```bash
npm --workspace infra-initial run synth
npm --workspace infra-initial run deploy
```

## Context

- `region` (default: `eu-west-2`)
- `enableGithubOidc` (`true` by default)
- `githubRepository` (default placeholder `CHANGE_ME_ORG/CHANGE_ME_REPO`)
- `githubOidcProviderArn` (default: `arn:aws:iam::216211142709:oidc-provider/token.actions.githubusercontent.com`)

## Notes

- Hosted zone is looked up and expected to exist.
- All buckets have Block Public Access enabled and remain private.
