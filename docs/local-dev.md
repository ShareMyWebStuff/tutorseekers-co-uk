# Local Development

## Overview

Local development runs:

- Next.js app (`apps/web`) on your machine
- Local MySQL 8 (spatial support enabled)
- AWS SES via real AWS credentials (no hardcoded keys)
- Real AWS S3 buckets (no LocalStack endpoint)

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
- `EMAIL_PROVIDER=ses`
- `SES_FROM=support@tutorseekers.co.uk`
- `BEDROCK_PROFILE_MODERATION_ENABLED=false` unless you want real AI moderation locally
- `BEDROCK_PROFILE_MODERATION_REGION` (optional; defaults to `AWS_REGION`)
- `BEDROCK_PROFILE_MODERATION_MODEL_ID` (required only when Bedrock moderation is enabled)

## AWS auth for SES from local

Use standard AWS SDK auth chain:

1. `AWS_PROFILE=<profile>`
2. SSO session
3. Assume-role credentials

No AWS keys should be committed to the repo.

## AWS auth for Bedrock from local

Tutor profile AI moderation uses the same standard AWS SDK credential chain as SES/S3.

To test it locally:

1. Set `BEDROCK_PROFILE_MODERATION_ENABLED=true`
2. Set `BEDROCK_PROFILE_MODERATION_MODEL_ID` to a model your AWS account can use in Bedrock
3. Optionally set `BEDROCK_PROFILE_MODERATION_REGION` if it differs from `AWS_REGION`
4. Use an AWS profile / SSO session / assumed role with Bedrock runtime access

If Bedrock moderation is not configured, tutor profile edits fall back to the existing manual review flow.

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
