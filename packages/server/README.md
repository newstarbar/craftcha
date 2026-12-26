# @craftcha/server

6-layer pluggable backend verification SDK, multi-framework HTTP adapters (Hono, Web Fetch, Node.js/Express), and zero-dependency `siteverify` client for **Craftcha**.

## Install

```bash
pnpm add @craftcha/server
```

## 1. Verify Pass Tokens in Your Business Backend (Zero Runtime Deps)

Import the lightweight `@craftcha/server/client` subpath when your application backend only needs to redeem `craftcha-response` tokens from a standalone Craftcha server:

```ts
import { verifyCraftchaToken, extractCraftchaToken } from '@craftcha/server/client';

const token = extractCraftchaToken(formData);
const result = await verifyCraftchaToken({
  endpoint: process.env.CRAFTCHA_ENDPOINT!,
  secret: process.env.CRAFTCHA_SECRET!,
  token,
});

if (!result.success) {
  return new Response('CAPTCHA verification failed', { status: 400 });
}
```

## 2. Embed the Full Verification Service

```ts
import { CraftchaService, createCraftchaFetchHandler, createCraftchaNodeHandler, createCraftchaRoutes } from '@craftcha/server';

const service = new CraftchaService({
  secret: process.env.CRAFTCHA_SECRET!,
  difficulty: 'medium',
  hintMode: 'name',
  mode: 'stateful', // or 'stateless' with AES-256-GCM + atomic Redis replay store
});

// Hono
export const honoApp = createCraftchaRoutes(service, { basePath: '/api/craftcha' });

// Web Fetch (Next.js App Router, Cloudflare Workers, Deno, Bun, Remix, SvelteKit)
export const fetchHandler = createCraftchaFetchHandler(service, { basePath: '/api/craftcha' });

// Node.js http / Express / Connect
export const nodeHandler = createCraftchaNodeHandler(service, { basePath: '/api/craftcha' });
```

## Documentation & Security

- [Server SDK Guide](https://github.com/newstarbar/craftcha/blob/main/docs/server-sdk.md)
- [Production Security Guide](https://github.com/newstarbar/craftcha/blob/main/docs/security.md)
- License: [MIT](./LICENSE)
