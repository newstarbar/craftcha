# Getting Started with Craftcha

This guide walks you through integrating **Craftcha** into a real application in under 5 minutes.

## How Craftcha Works

Craftcha follows the standard 3-step verification flow (similar to Cloudflare Turnstile / hCaptcha):

1. **Frontend Widget (`<craftcha-widget>`)** fetches a session-scoped challenge from your verification service (`POST /v1/captcha/challenge`).
2. **User crafts the target item** and the widget submits the action log & behavioral telemetry to `POST /v1/captcha/verify`. On success, `<craftcha-widget>` automatically injects a one-use `passToken` into `<input type="hidden" name="craftcha-response">` inside the enclosing `<form>`.
3. **Your Business Backend** extracts `craftcha-response` and calls `POST /v1/captcha/siteverify` (or uses `@craftcha/server/client`) with your private `CRAFTCHA_SECRET` to atomically redeem the token before completing login, signup, or checkout.

---

## Step 1: Run or Embed the Verification Service

### Option A — Standalone Docker Service (Language-Agnostic)

Best when your app backend is written in Go, Python, PHP, Ruby, Java, Rust, or separate microservices.

```bash
cd apps/server-standalone
cp .env.example .env
# Generate a 32+ character random CRAFTCHA_SECRET and set CRAFTCHA_CORS_ORIGIN in .env
docker compose up --build -d
```

Verify it is running:

```bash
curl http://127.0.0.1:8787/health
```

### Option B — Embed Directly in Your Node.js / TypeScript / Edge Backend

Install `@craftcha/server`:

```bash
pnpm add @craftcha/server
```

Mount Craftcha on **Next.js App Router / Cloudflare Workers / Bun / Deno** using `createCraftchaFetchHandler`, on **Node.js `http` / Express** using `createCraftchaNodeHandler`, or on **Hono** using `createCraftchaRoutes`:

```ts
import { CraftchaService, createCraftchaFetchHandler } from '@craftcha/server';

const service = new CraftchaService({
  secret: process.env.CRAFTCHA_SECRET!,
  difficulty: 'medium',
  hintMode: 'name',
});

export const handler = createCraftchaFetchHandler(service, {
  basePath: '/api/craftcha',
});
```

See the [Server SDK Guide](./server-sdk.md) for Redis shared stores, stateless mode, rate limiting, and custom resource packs.

---

## Step 2: Add `<craftcha-widget>` to Your Frontend

### Option A — Plain HTML / CDN Script (Zero Bundler)

```html
<script src="https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js" defer></script>

<form action="/api/login" method="POST">
  <input name="email" type="email" required />
  <craftcha-widget
    endpoint="https://captcha.example.com"
    theme="auto"
    locale="en"
  ></craftcha-widget>
  <button type="submit">Sign In</button>
</form>
```

### Option B — npm + Bundler (React / Vue / Svelte / Vite)

```bash
pnpm add @craftcha/widget
```

```tsx
import '@craftcha/widget';
import '@craftcha/widget/jsx';

export function LoginForm() {
  return (
    <form action="/api/login" method="POST">
      <input name="email" type="email" required />
      <craftcha-widget endpoint="/api/craftcha" theme="auto" locale="en" />
      <button type="submit">Continue</button>
    </form>
  );
}
```

See the [Widget API Reference](./widget-api.md) for events, programmatic methods (`getResponse()`, `reset()`, `execute()`), theming (`--cc-*` and `::part()`), and lazy loading.

---

## Step 3: Verify the Pass Token on Your Backend

Install `@craftcha/server` and import the **zero-runtime-dependency** `@craftcha/server/client` entry:

```ts
import { extractCraftchaToken, verifyCraftchaToken } from '@craftcha/server/client';

export async function handleLogin(req: Request) {
  const formData = await req.formData();
  const token = extractCraftchaToken(formData);

  const verification = await verifyCraftchaToken({
    endpoint: process.env.CRAFTCHA_ENDPOINT!,
    secret: process.env.CRAFTCHA_SECRET!,
    token,
  });

  if (!verification.success) {
    return Response.json(
      { error: 'Human verification failed', codes: verification.errorCodes },
      { status: 400 }
    );
  }

  // Proceed with authenticated business logic...
}
```

Or from any non-JS backend using plain HTTP:

```bash
curl -X POST https://captcha.example.com/v1/captcha/siteverify \
  -H "Content-Type: application/json" \
  -d '{"secret":"YOUR_CRAFTCHA_SECRET","token":"mcc_v2...."}'
```

---

## Next Steps

- [Widget API Reference](./widget-api.md)
- [Server SDK Guide](./server-sdk.md)
- [HTTP API Reference](./api-reference.md) & [OpenAPI 3.1 Spec](./openapi.yaml)
- [Production Security Guide](./security.md)
- [Integration Examples](../examples/README.md)
