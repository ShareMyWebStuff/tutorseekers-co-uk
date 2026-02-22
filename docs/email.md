# Email on AWS

## Sending

The web app uses a server-side email service module:

- `apps/web/src/lib/email/emailService.ts`

Provider selection:

- `EMAIL_PROVIDER=ses` (recommended default)
- `EMAIL_PROVIDER=resend` (fallback)

SES sending uses AWS SDK v3 and standard AWS credential resolution.

## Inbound email / receiving

SES receiving is configured in infra email stack to store inbound messages in S3:

- Bucket: env logs bucket
- Prefix: `inbound-email/`

This enables programmatic inspection/auditing.

## Important note

SES is not a mailbox UI. If users need a traditional inbox UI, use:

- Amazon WorkMail, or
- Google Workspace / similar mailbox provider

## Local behavior

Local development can still send via real SES using developer AWS credentials (`AWS_PROFILE` or assumed role).
