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
- `DB_SECRET_ARN`
- `DB_DATABASE` or `DB_NAME` (at least one)
- `DB_PORT` (optional, defaults to `3306`)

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
- `PUBLIC_MEDIA_BASE_URL`

## Recommended values by environment

- `dev`: `BETTER_AUTH_URL=https://dev.tutorseekers.co.uk`
- `stg`: `BETTER_AUTH_URL=https://stg.tutorseekers.co.uk`
- `prd`: `BETTER_AUTH_URL=https://tutorseekers.co.uk`

## Notes

- Do not store AWS access keys in GitHub Secrets. Use OIDC role assumption only.
- `DB_SECRET_ARN` should point to the Aurora secret for the matching environment.
- `DB_DATABASE` should match the schema your app expects.
- If `EMAIL_PROVIDER=ses`, ensure SES identity is verified for `EMAIL_FROM`/`SES_FROM`.
