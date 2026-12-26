# Server SDK Guide (`@craftcha/server`)

`@craftcha/server` provides two distinct entry points so you only pull in what you need:

1. **`@craftcha/server/client`** — Zero-runtime-dependency `siteverify` client for business backends redeeming `craftcha-response` tokens.
2. **`@craftcha/server`** — Full 6-layer verification engine with Hono, Web Fetch, and Node.js/Express HTTP adapters.

---

## 1. Zero-Dependency SiteVerify Client (`@craftcha/server/client`)

```ts
import {
  CraftchaSiteVerifyClient,
  extractCraftchaToken,
  verifyCraftchaToken,
} from '@craftcha/server/client';

// One-off call
const result = await verifyCraftchaToken({
  endpoint: process.env.CRAFTCHA_ENDPOINT!,
  secret: process.env.CRAFTCHA_SECRET!,
  token: extractCraftchaToken(formData),
  remoteIp: clientIp,
  timeoutMs: 8000,
});

// Or reuse a configured client instance
const craftcha = new CraftchaSiteVerifyClient({
  endpoint: process.env.CRAFTCHA_ENDPOINT!,
  secret: process.env.CRAFTCHA_SECRET!,
});

const check = await craftcha.verifyPayload(req.body);
if (!check.success) {
  // Handle check.errorCodes
}
```

`verifyCraftchaToken` never throws on HTTP/network errors; it returns a normalized `SiteVerifyResponse`:

```ts
interface SiteVerifyResponse {
  readonly success: boolean;
  readonly challengeTs?: string;
  readonly riskScore?: number;
  readonly errorCodes: readonly string[];
}
```

---

## 2. Configuring `CraftchaService`

```ts
import { CraftchaService, MemoryRateLimitInterceptor } from '@craftcha/server';

const service = new CraftchaService({
  secret: process.env.CRAFTCHA_SECRET!,
  mode: 'stateful', // or 'stateless' (requires challengeKey + atomic replay cache)
  challengeKey: process.env.CRAFTCHA_CHALLENGE_KEY,
  difficulty: 'medium', // 'easy' | 'medium' | 'hard'
  hintMode: 'name', // 'name' | 'recipe_hint' | 'icon_only'
  locale: 'en', // default when client omits locale
  challengeTtlMs: 180_000,
  passTokenTtlMs: 120_000,
  tileSize: 32,
  allowClientTuning: false, // keep false in production!
  debug: false, // keep false in production!
  riskThresholds: { passMax: 35, escalateMax: 69 },
  interceptors: [new MemoryRateLimitInterceptor({ windowMs: 60_000, maxRequests: 60 })],
});
```

---

## 3. Framework Adapters

### Web Standard Fetch (Next.js App Router, Cloudflare Workers, Bun, Deno, Remix, SvelteKit)

```ts
import { createCraftchaFetchHandler } from '@craftcha/server';

const handler = createCraftchaFetchHandler(service, {
  basePath: '/api/craftcha',
  peerAddress: (req) => req.headers.get('cf-connecting-ip') ?? undefined,
});

// Next.js App Router: app/api/craftcha/[...path]/route.ts
export const GET = handler;
export const POST = handler;
export const OPTIONS = handler;
```

### Node.js `http` & Express / Connect

```ts
import express from 'express';
import { createCraftchaNodeHandler } from '@craftcha/server';

const app = express();

// Note: Express strips the '/api/craftcha' mount path automatically
app.use('/api/craftcha', createCraftchaNodeHandler(service));
```

Or on a raw `node:http` server:

```ts
import { createServer } from 'node:http';
import { createCraftchaNodeHandler } from '@craftcha/server';

const handler = createCraftchaNodeHandler(service, { basePath: '/api/craftcha' });
createServer((req, res) => void handler(req, res)).listen(8787, '127.0.0.1');
```

### Hono

```ts
import { Hono } from 'hono';
import { createCraftchaRoutes } from '@craftcha/server';

const app = new Hono();
app.route('/api/craftcha', createCraftchaRoutes(service));
```

---

## 4. Production Multi-Instance Redis Store

In multi-replica deployments, pass a `RedisCacheAdapter` backed by Redis **6.2+** (atomic `GETDEL` and `SET NX PX`). Separate `GET` followed by `DEL` is intentionally rejected to prevent race-condition token replay.

### Example with `ioredis`

```ts
import Redis from 'ioredis';
import { CraftchaService, RedisCacheAdapter } from '@craftcha/server';

const redis = new Redis(process.env.REDIS_URL!);

const cache = new RedisCacheAdapter({
  async set(key, value, options) {
    if (options?.px && options?.nx) return redis.set(key, value, 'PX', options.px, 'NX');
    if (options?.px) return redis.set(key, value, 'PX', options.px);
    if (options?.nx) return redis.set(key, value, 'NX');
    return redis.set(key, value);
  },
  async getdel(key) {
    return redis.getdel(key);
  },
});

const service = new CraftchaService({
  secret: process.env.CRAFTCHA_SECRET!,
  mode: 'stateless',
  challengeKey: process.env.CRAFTCHA_CHALLENGE_KEY!,
  cache,
});
```

---

## 5. Custom Interceptors & Resource Packs

### Custom Interceptor (Metrics / Logging / Custom Rate Limiter)

```ts
import type { CraftchaInterceptor } from '@craftcha/server';

const metricsInterceptor: CraftchaInterceptor = {
  afterVerify(res, ctx) {
    console.log({ event: 'craftcha_verify', status: res.status, ip: ctx.remoteIp });
    // Never log passToken, challengeToken, or secret!
  },
};
```

### Custom Resource Pack Provider

```ts
import { readFileSync } from 'node:fs';
import { loadMinecraftZipResourcePack } from '@craftcha/assets-default';

const bytes = new Uint8Array(readFileSync('./my-custom-pack.zip'));
const { provider } = loadMinecraftZipResourcePack(bytes, 'my-custom-pack.zip');
service.setResourcePack(provider);
```

For production hardening details, always review the [Production Security Guide](./security.md).
