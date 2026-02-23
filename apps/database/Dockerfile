# syntax=docker/dockerfile:1
FROM node:20-bookworm-slim AS base
WORKDIR /repo

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/database/package.json apps/database/package.json
COPY packages packages
RUN npm ci

FROM base AS builder
COPY --from=deps /repo/node_modules ./node_modules
COPY . .
RUN npm run -w @acme/db build
RUN npm run -w database build

FROM node:20-bookworm-slim AS runner
WORKDIR /repo
ENV NODE_ENV=production

RUN useradd -m -u 1001 appuser && mkdir -p /repo && chown -R appuser:appuser /repo
USER appuser

# Keep monorepo metadata available at runtime.
# The database CLI resolves REPO_ROOT by scanning for a root package.json
# with workspaces entries.
COPY --from=builder /repo/package.json ./package.json
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=builder /repo/apps/database ./apps/database
COPY --from=builder /repo/packages/db ./packages/db

CMD ["node", "apps/database/dist/index.js"]
