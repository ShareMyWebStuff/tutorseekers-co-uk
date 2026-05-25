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

## Local realtime development with soketi

Local realtime uses soketi in Docker with Pusher-compatible environment variables. The Next.js app still runs on the host machine.

Prerequisites:

- Docker Desktop running
- `apps/web/.env.local` created from `apps/web/.env.local.example`

```bash
cp apps/web/.env.local.example apps/web/.env.local
npm run dev
```

`npm run dev` starts the `soketi` Docker Compose service first, then starts the existing Next.js dev command through `npm run dev:next`.

Useful commands:

```bash
npm run dev:next
npm run docker:soketi:logs
npm run docker:soketi:down
```

Default local soketi endpoints:

- WebSocket/API: `http://127.0.0.1:6001`
- Metrics port: `9601` is exposed for soketi metrics/usage output when enabled by the image configuration.

Troubleshooting:

- If Docker is not running, start Docker Desktop and run `npm run dev` again.
- If port `6001` or `9601` is already in use, set `PUSHER_PORT` or `SOKETI_METRICS_SERVER_PORT` before starting Compose.
- If the client connects but events are not received, confirm `NEXT_PUBLIC_PUSHER_APP_KEY`, `NEXT_PUBLIC_PUSHER_HOST`, `NEXT_PUBLIC_PUSHER_PORT`, and `NEXT_PUBLIC_PUSHER_SCHEME` match the local soketi settings.
- `PUSHER_APP_SECRET` is server-only and must not be exposed with a `NEXT_PUBLIC_` prefix.
- The included realtime helper uses public local `lesson-{lessonId}` channels. Private/presence channel auth should be wired to lesson permissions before using private or presence channels in production features.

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
