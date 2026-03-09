This is a monorepo.

Structure:
- apps/web → Next.js 16 frontend
- apps/database → migration scripts and database tooling
- packages/ui → shared shadcn UI components
- packages/db → database utilities and queries

Tech stack:
- Next.js 16
- TypeScript
- shadcn/ui
- Zod
- AWS
- AWS CDK
- PostgreSQL

Rules:
- Shared logic goes into packages
- App-specific logic stays in apps
- Database migrations live in apps/database/src/migration