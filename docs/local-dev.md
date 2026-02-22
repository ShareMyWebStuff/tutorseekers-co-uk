# Local Development

## Overview

Local development runs:

- Next.js app (`apps/web`) on your machine
- Local MySQL 8 (spatial support enabled)
- AWS SES via real AWS credentials (no hardcoded keys)
- Optional LocalStack for S3-style workflows

## Environment setup

Copy and edit:

```bash
cp apps/web/.env.example apps/web/.env
```

Key local values:

- `APP_ENV=local`
- `BUCKET_ENV=lcl` (safe default)
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- `AWS_REGION=eu-west-2`
- `AWS_ENDPOINT_URL=http://localhost:4566` (if LocalStack S3 is used)
- `EMAIL_PROVIDER=ses`
- `SES_FROM=support@tutorseekers.co.uk`

## AWS auth for SES from local

Use standard AWS SDK auth chain:

1. `AWS_PROFILE=<profile>`
2. SSO session
3. Assume-role credentials

No AWS keys should be committed to the repo.

## Suggested commands

```bash
npm install
npm run local:up
npm run local:bootstrap
npm run dev
```

Alternative:

```bash
npm run --workspace web dev
```

## Upload route local auth mocking

For local-only upload testing:

- `UPLOAD_MOCK_AUTH=true`
- `UPLOAD_MOCK_ROLE=tutor|admin`

This bypasses real auth checks only when `APP_ENV=local`.
