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
WORKDIR /app
ENV NODE_ENV=production

RUN useradd -m -u 1001 appuser && chown -R appuser:appuser /app
USER appuser

COPY --from=deps /repo/node_modules ./node_modules
COPY --from=builder /repo/apps/database ./apps/database
COPY --from=builder /repo/packages/db ./packages/db

CMD ["node", "apps/database/dist/index.js"]
