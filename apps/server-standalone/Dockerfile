FROM node:20-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/core/package.json packages/core/
COPY packages/assets-default/package.json packages/assets-default/
COPY packages/server/package.json packages/server/
COPY apps/server-standalone/package.json apps/server-standalone/

RUN pnpm install --frozen-lockfile --filter @craftcha/server-standalone...

COPY packages/core packages/core
COPY packages/assets-default packages/assets-default
COPY packages/server packages/server
COPY apps/server-standalone apps/server-standalone

RUN pnpm --filter @craftcha/core build \
  && pnpm --filter @craftcha/assets-default build \
  && pnpm --filter @craftcha/server build \
  && pnpm --filter @craftcha/server-standalone build

RUN CI=true pnpm install --prod --frozen-lockfile --filter @craftcha/server-standalone... --ignore-scripts

FROM node:20-alpine AS runner
LABEL org.opencontainers.image.title="Craftcha Verification Server" \
      org.opencontainers.image.description="Open-source Minecraft-style multi-step crafting table CAPTCHA server" \
      org.opencontainers.image.source="https://github.com/newstarbar/craftcha" \
      org.opencontainers.image.licenses="MIT"

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8787
ENV HOST=0.0.0.0

COPY --from=builder /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/core/package.json ./packages/core/package.json
COPY --from=builder /app/packages/core/dist ./packages/core/dist
COPY --from=builder /app/packages/assets-default/package.json ./packages/assets-default/package.json
COPY --from=builder /app/packages/assets-default/dist ./packages/assets-default/dist
COPY --from=builder /app/packages/assets-default/node_modules ./packages/assets-default/node_modules
COPY --from=builder /app/packages/server/package.json ./packages/server/package.json
COPY --from=builder /app/packages/server/dist ./packages/server/dist
COPY --from=builder /app/packages/server/node_modules ./packages/server/node_modules
COPY --from=builder /app/apps/server-standalone/package.json ./apps/server-standalone/package.json
COPY --from=builder /app/apps/server-standalone/dist ./apps/server-standalone/dist
COPY --from=builder /app/apps/server-standalone/node_modules ./apps/server-standalone/node_modules

USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8787) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "apps/server-standalone/dist/index.js"]
