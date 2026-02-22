# npm + Turborepo Monorepo Template

## Requirements

- Node.js 20+
- npm 10+

## Install

```bash
npm install
```

## Commands

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run clean
```

## Infra and Docker

```bash
# Shared/initial AWS resources
npm run infra:initial:synth
npm run infra:initial:deploy

# Per-environment AWS resources (set ENV=dev|stg|prd)
npm run infra:env:synth
npm run infra:env:deploy

# Local container build/run for web
npm run docker:build:web
npm run docker:run:web
```

See:

- `docs/deploy.md`
- `docs/local-dev.md`
- `docs/storage.md`
- `docs/email.md`

## Workspaces

- `apps/web`: Next.js (App Router, TypeScript, ESLint, Tailwind CSS)
- `packages/ui`: Shared React UI package (`@acme/ui`)
- `packages/eslint-config`: Shared ESLint configs (`@acme/eslint-config`)
- `packages/tsconfig`: Shared TypeScript configs (`@acme/tsconfig`)
## BetterAuth Setup (TutorSeekers)

Set values in `apps/web/.env`:

- `BETTER_AUTH_SECRET` (32+ chars)
- `BETTER_AUTH_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL`
- `APP_BASE_URL`

Google OAuth redirect URI:

- `http://localhost:3000/api/auth/callback/google`

Auth routes:

- `/auth/sign-in`
- `/auth/sign-up`
- `/auth/forgot-password`
- `/auth/reset-sent`
- `/auth/reset-password?token=...`
- `/auth/verify-email`
