# syntax=docker/dockerfile:1
FROM node:20-bookworm-slim AS base
WORKDIR /repo
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages packages
RUN npm ci

FROM base AS builder
COPY --from=deps /repo/node_modules ./node_modules
COPY . .
ENV SKIP_ENV_VALIDATION=1 \
    APP_ENV=local \
    BUCKET_ENV=lcl \
    EMAIL_PROVIDER=ses \
    AWS_REGION=eu-west-2 \
    AWS_ENDPOINT_URL=http://localhost:4566 \
    DB_HOST=127.0.0.1 \
    DB_PORT=3306 \
    DB_NAME=build \
    DB_DATABASE=build \
    DB_USER=build \
    DB_PASSWORD=build \
    DB_SECRET_ARN=arn:aws:secretsmanager:eu-west-2:000000000000:secret:build \
    BETTER_AUTH_SECRET=build-only-placeholder-secret-12345678901234567890 \
    BETTER_AUTH_URL=http://localhost:3000 \
    GOOGLE_CLIENT_ID=build-google-client-id \
    GOOGLE_CLIENT_SECRET=build-google-client-secret \
    EMAIL_FROM=support@tutorseekers.co.uk \
    SES_FROM=support@tutorseekers.co.uk \
    RESEND_API_KEY=build-resend-api-key \
    RESEND_FROM_EMAIL=support@tutorseekers.co.uk \
    APP_BASE_URL=http://localhost:3000 \
    STRIPE_PUBLIC_KEY=build-stripe-public \
    STRIPE_SECRET_KEY=build-stripe-secret \
    PUSHER_APP_ID=build-pusher-app-id \
    PUSHER_KEY=build-pusher-key \
    PUSHER_SECRET=build-pusher-secret \
    PUSHER_CLUSTER=eu
RUN npm run -w @acme/db build
RUN npm run -w web build

FROM node:20-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN useradd -m -u 1001 nextjs && mkdir -p /app && chown -R nextjs:nextjs /app
USER nextjs

COPY --from=builder /repo/apps/web/public ./apps/web/public
COPY --from=builder /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /repo/apps/web/.next/standalone ./

EXPOSE 3000
CMD ["node", "apps/web/server.js"]
