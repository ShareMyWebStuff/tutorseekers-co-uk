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

## Realtime with soketi

The runtime stack includes a separate one-task ECS Fargate service for soketi,
routed through the existing public ALB.

External endpoint:

```text
wss://realtime.<environment-domain>
```

Examples:

- `dev`: `wss://realtime.dev.tutorseekers.co.uk`
- `stg`: `wss://realtime.stg.tutorseekers.co.uk`
- `prd`: `wss://realtime.tutorseekers.co.uk`

The ALB terminates HTTPS/WSS and forwards HTTP traffic to the soketi container on
port `6001`. The soketi ECS security group only allows inbound traffic from the
ALB security group.

### Secrets and config

By default, CDK creates a Secrets Manager secret for the soketi app secret and
wires the same app id/key/secret into both soketi and the Next.js task.

Optional overrides:

```bash
SOKETI_APP_ID=<app-id>
SOKETI_APP_KEY=<public-app-key>
SOKETI_APP_SECRET_ARN=<secrets-manager-json-secret-arn>
SOKETI_IMAGE=quay.io/soketi/soketi:1.6-16-alpine
```

If `SOKETI_APP_SECRET_ARN` is supplied, the secret must be a JSON secret with an
`appSecret` field.

The Next.js task receives:

- `PUSHER_APP_ID`
- `PUSHER_APP_KEY`
- `PUSHER_APP_SECRET`
- `PUSHER_HOST`
- `PUSHER_PORT`
- `PUSHER_SCHEME`
- `NEXT_PUBLIC_PUSHER_APP_KEY`
- `NEXT_PUBLIC_PUSHER_HOST`
- `NEXT_PUBLIC_PUSHER_PORT`
- `NEXT_PUBLIC_PUSHER_SCHEME`

`PUSHER_APP_SECRET` is injected from Secrets Manager and is not exposed as a
`NEXT_PUBLIC_` variable.

### Subnets and image pulling

This VPC has no NAT gateway. The default soketi image is pulled from `quay.io`,
so the soketi task defaults to public subnets with a public IP, while still
blocking direct inbound access through its security group.

If you mirror the soketi image into ECR and have the required VPC endpoints
enabled, you can run the task in isolated private subnets:

```bash
SOKETI_IMAGE=<account>.dkr.ecr.eu-west-2.amazonaws.com/<repo>:<tag>
SOKETI_USE_PRIVATE_SUBNETS=true
```

### Certificate and DNS

`infra-initial` adds the realtime hostnames to the regional ACM certificate SANs.
Deploy or update the initial regional certificate stack before deploying the
runtime stack if the certificate does not already cover the realtime hostname.

Route 53 alias records are created in the runtime stack and point
`realtime.<environment-domain>` at the existing ALB.

### Verification

After deployment:

1. Confirm the runtime stack outputs `RealtimeUrl`.
2. Confirm the soketi ECS service has one healthy task.
3. Confirm the ALB target group for soketi reports a healthy target.
4. Confirm the browser client connects to `wss://realtime.<environment-domain>`.
5. Send a test message or booking request and confirm the recipient header
   notification updates in real time.

## Aurora engine version override

If Aurora deployment fails due an unavailable engine version in-region, override with:

```bash
AURORA_MYSQL_ENGINE_VERSION=8.0.mysql_aurora.3.08.0 AURORA_MYSQL_MAJOR_VERSION=8.0 ENV=dev npm --workspace infra-env run deploy
```

## Notes

- NAT Gateway is intentionally not created by default.
- Add interface endpoints only when required because they introduce hourly cost.
