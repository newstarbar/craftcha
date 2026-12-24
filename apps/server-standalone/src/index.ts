import { readFileSync, existsSync } from 'node:fs';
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

import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? '0.0.0.0';
const SECRET = process.env.CRAFTCHA_SECRET ?? 'dev_secret_change_me_in_production';
const MODE = process.env.CRAFTCHA_MODE === 'stateless' ? 'stateless' : 'stateful';
const DEBUG = process.env.CRAFTCHA_DEBUG === 'true';
const RATE_LIMIT_MAX = Number(process.env.CRAFTCHA_RATE_LIMIT_MAX ?? 60);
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
  secret: SECRET,
  mode: MODE,
  debug: DEBUG,
  resourcePack,
  interceptors: [
    new MemoryRateLimitInterceptor({
      windowMs: 60_000,
      maxRequests: RATE_LIMIT_MAX,
    }),
  ],
});

const app = createCraftchaRoutes(service, {
  enableCors: true,
  corsOrigin: process.env.CRAFTCHA_CORS_ORIGIN ?? '*',
});

console.log(`[craftcha] Starting standalone server on http://${HOST}:${PORT} (mode=${MODE})`);

serve({
  fetch: app.fetch,
  port: PORT,
  hostname: HOST,
});
