FROM node:20-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/core/package.json packages/core/
COPY packages/assets-default/package.json packages/assets-default/
COPY packages/server/package.json packages/server/
COPY apps/server-standalone/package.json apps/server-standalone/

RUN pnpm install --frozen-lockfile

COPY packages/core packages/core
COPY packages/assets-default packages/assets-default
COPY packages/server packages/server
COPY apps/server-standalone apps/server-standalone

RUN pnpm --filter @craftcha/core build \
  && pnpm --filter @craftcha/assets-default build \
  && pnpm --filter @craftcha/server build \
  && pnpm --filter @craftcha/server-standalone build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8787
ENV HOST=0.0.0.0

COPY --from=builder /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/core ./packages/core
COPY --from=builder /app/packages/assets-default ./packages/assets-default
COPY --from=builder /app/packages/server ./packages/server
COPY --from=builder /app/apps/server-standalone ./apps/server-standalone

USER node
EXPOSE 8787
CMD ["node", "apps/server-standalone/dist/index.js"]
