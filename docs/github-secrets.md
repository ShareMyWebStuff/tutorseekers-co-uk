# GitHub Secrets

This repo uses GitHub Actions with `workflow_dispatch` and GitHub Environments.

Create three GitHub Environments:

- `dev`
- `stg`
- `prd`

Add the secrets below to each environment.

## Required for all workflows

These are required by:

- `.github/workflows/deploy.yml`
- `.github/workflows/db-migrate.yml`
- `.github/workflows/db-seed.yml`

- `AWS_GITHUB_DEPLOY_ROLE_ARN`

## Required for deploy workflow

These are required by:

- `.github/workflows/deploy.yml`

- `BETTER_AUTH_SECRET` (32+ characters)
- `BETTER_AUTH_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `EMAIL_PROVIDER` (`ses` recommended)
- `EMAIL_FROM`
- `SES_FROM`
- `BEDROCK_PROFILE_MODERATION_ENABLED` (`true` or `false`)
- `BEDROCK_PROFILE_MODERATION_MODEL_ID` (required when Bedrock moderation is enabled)
- `BEDROCK_PROFILE_MODERATION_REGION` (optional; defaults to runtime `AWS_REGION`)

## Recommended values by environment

- `dev`: `BETTER_AUTH_URL=https://dev.tutorseekers.co.uk`
- `stg`: `BETTER_AUTH_URL=https://stg.tutorseekers.co.uk`
- `prd`: `BETTER_AUTH_URL=https://tutorseekers.co.uk`

## Notes

- Do not store AWS access keys in GitHub Secrets. Use OIDC role assumption only.
- DB workflows resolve `AuroraSecretArn` directly from CloudFormation stack output:
  - `tutorseekers-co-uk-<env>-database` -> output key `AuroraSecretArn`
- DB migrate/seed workflows run one-off ECS tasks in the private VPC and inject DB credentials via ECS container secrets.
- DB workflows accept `dbName` as a manual-dispatch input (non-secret).
- `PUBLIC_MEDIA_BASE_URL` is now automated by CDK when CDN images are enabled/deployed with runtime.
- If `EMAIL_PROVIDER=ses`, ensure SES identity is verified for `EMAIL_FROM`/`SES_FROM`.
- If `BEDROCK_PROFILE_MODERATION_ENABLED=true`, ensure the ECS task role can invoke the chosen Bedrock model.
