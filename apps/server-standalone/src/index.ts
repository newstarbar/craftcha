import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getConnInfo } from '@hono/node-server/conninfo';
import { serve } from '@hono/node-server';
import {
  DefaultPackProvider,
  loadMinecraftZipResourcePack,
  type ResourcePackProvider,
} from '@craftcha/assets-default';
import {
  CraftchaService,
  MemoryRateLimitInterceptor,
  createCraftchaRoutes,
} from '@craftcha/server';
import { securityConfig } from './security-config.js';

const PORT = Number(process.env.PORT ?? 8787);
const config = securityConfig(process.env);
const { host: HOST, mode: MODE } = config;
const DEFAULT_LOCAL_PACK_PATH = fileURLToPath(new URL('../../../.cache/mc-pack.zip', import.meta.url));
const RESOURCE_PACK_PATH =
  process.env.CRAFTCHA_RESOURCE_PACK_PATH ?? (existsSync(DEFAULT_LOCAL_PACK_PATH) ? DEFAULT_LOCAL_PACK_PATH : undefined);

let resourcePack: ResourcePackProvider = new DefaultPackProvider();
if (RESOURCE_PACK_PATH && existsSync(RESOURCE_PACK_PATH)) {
  const bytes = new Uint8Array(readFileSync(RESOURCE_PACK_PATH));
  const loaded = loadMinecraftZipResourcePack(bytes, RESOURCE_PACK_PATH);
  resourcePack = loaded.provider;
  console.log(
    `[craftcha] Loaded custom resource pack "${RESOURCE_PACK_PATH}" (${loaded.loadedTextures} textures indexed)`
  );
}

const service = new CraftchaService({
  secret: config.secret,
  challengeKey: config.challengeKey,
  allowClientTuning: !config.production,
  difficulty: config.difficulty,
  hintMode: config.hintMode,
  challengeTtlMs: config.challengeTtlMs,
  passTokenTtlMs: config.passTokenTtlMs,
  tileSize: config.tileSize,
  mode: MODE,
  debug: config.debug,
  resourcePack,
  interceptors: [
    new MemoryRateLimitInterceptor({
      windowMs: 60_000,
      maxRequests: config.maxRequests,
    }),
  ],
});

const app = createCraftchaRoutes(service, {
  enableCors: config.corsOrigin.length > 0,
  corsOrigin: config.corsOrigin,
  peerAddress: (c) => config.peer(getConnInfo(c).remote.address, c.req.header('x-forwarded-for')),
});

console.log(
  `[craftcha] Starting standalone server on http://${HOST}:${PORT} (mode=${MODE}, difficulty=${config.difficulty}, hintMode=${config.hintMode})`
);

const server = serve({
  fetch: app.fetch,
  port: PORT,
  hostname: HOST,
});

function shutdown(signal: string): void {
  console.log(`[craftcha] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
