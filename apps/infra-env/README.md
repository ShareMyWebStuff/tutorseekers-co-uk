# infra-env

Per-environment CDK app for `dev`, `stg`, and `prd`.

## Requirements

- `ENV=dev|stg|prd`
- `infra-initial` deployed first (SSM parameters must exist)

## Stack names

Stacks follow:

`tutorseekers-co-uk-${ENV}-${stackName}`

## Stacks

- `foundation` (always created): VPC, SGs, ECR, log groups, S3 gateway endpoint
- `runtime` (optional): ECS Fargate + ALB + autoscaling
- `cdn-images` (optional): CloudFront + OAC + Lambda@Edge placeholder hook
- `database` (optional): Aurora MySQL v3-compatible cluster
- `email` (optional): SES identity + inbound to S3

## Context flags

- `enableRuntime` (default: `true`)
- `enableCdnImages` (default: `false`)
- `enableDatabase` (default: `false`)
- `enableEmail` (default: `false`)
- `enableInterfaceEndpoints` (default: `false`)
- `imageTag` (fallback `IMAGE_TAG`, then `latest`)
- `region` (default: `eu-west-2`)

## Commands

```bash
ENV=dev npm --workspace infra-env run synth
ENV=dev IMAGE_TAG=<sha> npm --workspace infra-env run deploy
```

## Aurora engine version override

If Aurora deployment fails due an unavailable engine version in-region, override with:

```bash
AURORA_MYSQL_ENGINE_VERSION=8.0.mysql_aurora.3.08.0 AURORA_MYSQL_MAJOR_VERSION=8.0 ENV=dev npm --workspace infra-env run deploy
```

## Notes

- NAT Gateway is intentionally not created by default.
- Add interface endpoints only when required because they introduce hourly cost.
