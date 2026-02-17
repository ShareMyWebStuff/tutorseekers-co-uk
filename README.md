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
