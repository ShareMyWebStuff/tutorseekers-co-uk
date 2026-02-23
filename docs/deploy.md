# Deploy Guide

## GitHub secrets

See `docs/github-secrets.md` for the full environment secret checklist used by:

- `.github/workflows/deploy.yml`
- `.github/workflows/db-migrate.yml`
- `.github/workflows/db-seed.yml`

## Order of deployment

1. Deploy initial shared infrastructure:
   - `npm run infra:initial:deploy`
2. Deploy environment foundation:
   - `ENV=dev npm run infra:env:deploy` with `STACKS=tutorseekers-co-uk-dev-foundation`
3. Build and push web image, then deploy runtime:
   - GitHub Actions workflow (`.github/workflows/deploy.yml`) does this automatically.
   - Manual: set `IMAGE_TAG=<tag>` and deploy runtime stack.
   - When runtime is selected, `cdn-images` is auto-included (unless explicitly disabled with `ENABLE_CDN_IMAGES=false`).
   - `PUBLIC_MEDIA_BASE_URL` is injected from the CDN stack output automatically.
4. Deploy optional stacks as needed:
   - `cdn-images`
   - `database`
   - `email`

## DB migration and seed workflows

- `DB Migrate` and `DB Seed` GitHub workflows now run as one-off ECS Fargate tasks inside the app VPC.
- This avoids GitHub-hosted runner connectivity issues to private Aurora endpoints.
- Prerequisites before running these workflows:
  - `foundation` deployed
  - `runtime` deployed
  - `database` deployed

## Certificate regions

- CloudFront viewer certificate: `us-east-1`
- ALB certificate: regional (`eu-west-2`)

## Environment and stack selection

- `ENV` must be one of: `dev`, `stg`, `prd`.
- Optional stack targeting uses comma-separated stack names:
  - `STACKS=tutorseekers-co-uk-dev-runtime,tutorseekers-co-uk-dev-cdn-images`
- Optional image tag:
  - `IMAGE_TAG=<git-sha-or-release-tag>`

## Runtime deploy examples

```bash
# Deploy all default-enabled stacks for dev
ENV=dev npm run infra:env:deploy

# Deploy only runtime stack with specific image tag
ENV=dev IMAGE_TAG=abc123 STACKS=tutorseekers-co-uk-dev-runtime npm run infra:env:deploy
```

## GitHub OIDC trust policy example

Use this pattern for the deploy role trust relationship:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<account-id>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
        },
        "StringLike": {
          "token.actions.githubusercontent.com:sub": [
            "repo:<org>/<repo>:ref:refs/heads/main",
            "repo:<org>/<repo>:environment:*"
          ]
        }
      }
    }
  ]
}
```

## IMAGE_TAG mechanism

`apps/infra-env` reads `IMAGE_TAG` from environment first, then falls back to CDK context `imageTag`, then `latest`.
