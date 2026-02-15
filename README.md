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