<a id="readme-top"></a>

<div align="center">

<a href="https://newstarbar.github.io/craftcha/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-light.svg" />
    <img alt="Craftcha — Open-source Minecraft-style Multi-Step Crafting Table CAPTCHA" src="./assets/banner-dark.svg" width="100%" />
  </picture>
</a>

<br />
<br />

<p>
  <a href="https://newstarbar.github.io/craftcha/">
    <img src="https://img.shields.io/badge/Live%20Playground-Try%20Now-16a34a?style=flat-square&logo=githubpages&logoColor=white" alt="Live Playground" />
  </a>
  <a href="https://github.com/newstarbar/craftcha/actions/workflows/deploy-playground.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/newstarbar/craftcha/deploy-playground.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=Pages%20Deploy" alt="GitHub Pages Deploy Status" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2563eb?style=flat-square" alt="MIT License" />
  </a>
  <a href="./packages/assets-default">
    <img src="https://img.shields.io/badge/Default%20Icons-CC0--1.0-b45309?style=flat-square" alt="CC0-1.0 Default Icons" />
  </a>
  <img src="https://img.shields.io/badge/TypeScript-Pure%20TS%20%C2%B7%20Zero%20C%2B%2B-1f2937?style=flat-square&logo=typescript&logoColor=3178c6" alt="Pure TypeScript Zero C++" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 18" />
  <a href="https://github.com/newstarbar/craftcha/stargazers">
    <img src="https://img.shields.io/github/stars/newstarbar/craftcha?style=flat-square&logo=github&color=1f2937" alt="GitHub Stars" />
  </a>
</p>

<h3>Open-source Minecraft-style multi-step crafting table CAPTCHA for the modern web</h3>

<p>
  85 built-in recipes &amp; 112 original CC0-1.0 pixel icons · Pure TypeScript with zero native C++ dependencies<br />
  Deterministic server-side FSM replay · Per-session shuffled sprite atlases · Input-aware behavioral risk scoring
</p>

<p>
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://newstarbar.github.io/craftcha/">Live Playground</a> ·
  <a href="#why-craftcha">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#packages">Packages</a> ·
  <a href="#api--configuration-reference">API &amp; Config</a> ·
  <a href="./docs/security.md">Security</a> ·
  <a href="#contributing">Contributing</a>
</p>

</div>

---

## Live Playground

> [!TIP]
> **Try Craftcha directly in your browser — no backend setup required:** [**newstarbar.github.io/craftcha**](https://newstarbar.github.io/craftcha/)
>
> Experience 1:1 PC crafting controls, toggle **Classic Light** and **Obsidian Dark** themes, inspect real-time **Behavioral Risk Telemetry**, **Pointer Trajectories**, and **Shuffled Sprite Atlases**, copy live `<craftcha-widget>` embed code, or drop in your own Minecraft `.zip` resource pack / client `.jar`.

<div align="center">
  <a href="https://newstarbar.github.io/craftcha/">
    <img src="./assets/playground-preview.png" alt="Craftcha Live Playground showing a multi-step Iron Pickaxe crafting challenge, live pointer trajectory, shuffled sprite atlas, and action stream inspector" width="100%" />
  </a>
  <br />
  <sub>Interactive Playground running the local engine with the curated community texture mix (<a href="./apps/playground/public/community-texture-credits.html">CC BY-SA 4.0 credits</a>); switch to the SDK's procedural CC0-1.0 pack anytime in one click.</sub>
</div>

### Themes & Interaction Modes

`<craftcha-widget>` ships as a self-contained Shadow DOM Web Component with built-in **Classic Light** and **Obsidian Dark** themes, responsive desktop/touch switching, and full keyboard accessibility.

<div align="center">
  <img src="./assets/widget-themes.png" alt="Side-by-side comparison of Craftcha Classic Light theme and Obsidian Dark theme with live crafting output preview" width="100%" />
</div>

<details>
<summary><strong>Controls &amp; Accessibility Matrix (Desktop 1:1 · Touch · Keyboard)</strong></summary>

| Input Channel | Action | Behavior |
| :--- | :--- | :--- |
| **PC Mouse (1:1 MC)** | `Left Click` | Pick up stack / place full stack / swap held item |
| **PC Mouse (1:1 MC)** | `Left Drag` | Distribute held stack evenly across dragged slots (`SPLIT_DRAG`) |
| **PC Mouse (1:1 MC)** | `Right Click` | Split stack in half / place 1 item per click |
| **PC Mouse (1:1 MC)** | `Right Drag` | Place 1 item into each traversed slot (`SPLIT_DRAG`) |
| **PC Mouse (1:1 MC)** | `Double Click` | Gather matching items from grid & inventory onto cursor |
| **PC Mouse (1:1 MC)** | `Shift + Click` | Quick-move between grid and inventory / craft maximum output |
| **PC Keyboard Shortcuts** | `1`–`9` / `Esc` | Swap hovered slot with inventory hotbar `1–9` / drop held stack |
| **Mobile Touch** | `Tap` | Tap inventory item to select, tap grid slot to place (`1` or `All` toggle), tap grid item to return |
| **Keyboard & Assistive** | `Tab` / `Enter` / `Space` | Full focus navigation and slot activation without requiring pointer coordinates |

</details>

---

## Why Craftcha?

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>Memorable Multi-Step Crafting Puzzles</h4>
      Replace repetitive traffic-light grids with tactile 1–5 step crafting chains (e.g. <code>Oak Log → Oak Planks → Stick + Iron Ingot → Iron Pickaxe</code>) drawn from 85 built-in recipes across 112 items, with configurable difficulty and distractor items.
    </td>
    <td width="50%" valign="top">
      <h4>Zero Recipe Truth on the Frontend</h4>
      Every challenge mints random session-scoped <code>itemToken</code>s (<code>t_9a3f</code>) and packs a freshly shuffled PNG sprite atlas. Clients render local output previews via a salted <code>SHA-256</code> <code>previewMap</code>; in remote mode, the recipe catalog never leaves the server.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>Deterministic Server-Side FSM Replay</h4>
      <code>POST /v1/captcha/verify</code> replays every <code>MOVE</code>, <code>SWAP</code>, <code>SPLIT_DRAG</code>, <code>CRAFT_TAKE</code>, and <code>RETURN</code> operation through a strict item-conservation state machine, rejecting duplication, forged transitions, or illegal recipes.
    </td>
    <td width="50%" valign="top">
      <h4>Original CC0-1.0 Assets &amp; Pack Loader</h4>
      <code>@craftcha/assets-default</code> includes 112 original procedural 16×16 pixel-art icons dedicated under <strong>CC0-1.0</strong>, alongside a pure-JS Minecraft <code>.zip</code> / <code>.jar</code> resource pack loader for optional runtime texture overrides.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>Pure TypeScript · Zero Native C++</h4>
      Built with pure JS PNG encoding/decoding (<code>fflate</code>), nearest-neighbor upscaling, and standard Web Crypto (<code>AES-256-GCM</code> / <code>SHA-256</code>). Runs anywhere Node.js &gt;= 18, Docker, or standard Web Crypto runtimes execute — no <code>node-gyp</code> or Cairo.
    </td>
    <td width="50%" valign="top">
      <h4>Drop-In Framework-Free Web Component</h4>
      <code>&lt;craftcha-widget&gt;</code> isolates styles inside Shadow DOM, works in vanilla HTML, React, Vue, Svelte, or Angular, and automatically injects <code>&lt;input type="hidden" name="craftcha-response"&gt;</code> into its enclosing <code>&lt;form&gt;</code>.
    </td>
  </tr>
</table>

### Comparison at a Glance

| Capability | Craftcha | Traditional Image Grids | Invisible Score-Only |
| :--- | :---: | :---: | :---: |
| **User Experience** | Interactive 1–5 step crafting puzzle | Repetitive object selection | Silent, opaque policy |
| **Self-Hostable & Open Source** | Yes (MIT) | Rarely | Rarely |
| **Zero Native C++ / Canvas Deps** | Yes (`fflate` + Web Crypto) | N/A | N/A |
| **Frontend Asset Obfuscation** | Session tokens + shuffled sprite atlas | Static image URLs / labels | Obfuscated JS |
| **Server Verification Model** | Conservation FSM replay + risk scoring | Label index match | Heuristic scoring only |
| **Accessibility Support** | Mouse, Touch, Keyboard (`Tab`/`Enter`) | Audio fallback | Script-dependent |

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser · <craftcha-widget> (Shadow DOM)"]
    UI["3x3 Workbench + 9-Slot Inventory"]
    PM["Salted SHA-256 previewMap"]
    TEL["Delta Telemetry + Activation Evidence"]
    UI --> PM
    UI --> TEL
  end

  subgraph Server["@craftcha/server · 6-Layer Architecture"]
    IC["Interceptor · IP Sliding-Window Rate Limit"]
    GEN["Generator · Recipe DAG + Opaque Tokens"]
    RES["Resource · CC0 / .zip Pack -> Shuffled Atlas"]
    VAL["Validator · Conservation FSM + Risk Engine"]
    CACHE["Cache · Memory / AEAD + Replay Store / Redis"]
    APP["CraftchaService + Hono HTTP Routes"]
    APP --> IC
    APP --> GEN --> RES
    APP --> VAL
    APP --> CACHE
  end

  Client -- "1. POST /v1/captcha/challenge" --> APP
  Client -- "2. POST /v1/captcha/verify" --> APP
  Backend["Your App Backend"] -- "3. POST /v1/captcha/siteverify" --> APP
```

### Verification Lifecycle

1. **Challenge Issuance (`POST /v1/captcha/challenge`)** — Builds a solvable multi-step recipe DAG for the server-configured difficulty, assigns random session-scoped `itemToken`s, encodes a per-session shuffled PNG sprite atlas, and returns the challenge payload with a salted `previewMap`.
2. **Client Crafting & Server Replay (`POST /v1/captcha/verify`)** — Replays the recorded FSM action stream on the server, verifies activation evidence and input-channel behavioral risk signals, and either issues an opaque one-use 256-bit `passToken` (`mcc_v2.*`), triggers a single harder escalation challenge, or rejects the attempt.
3. **Backend Token Redemption (`POST /v1/captcha/siteverify`)** — Your application backend atomically verifies and consumes the submitted `craftcha-response` token using your private `CRAFTCHA_SECRET`.

### Defense-in-Depth Summary

| Layer | Mechanism |
| :--- | :--- |
| **Challenge Binding** | Stateful mode issues 128-bit random challenge IDs; stateless mode seals envelopes with Web Crypto `AES-256-GCM` (`CRAFTCHA_CHALLENGE_KEY`) plus atomic spent-ID tracking. |
| **Zero Frontend Truth** | In remote mode, real item IDs and recipes stay on the server; the separate static Playground runs the engine locally in-browser and is **not a trust boundary**. |
| **Action Conservation** | Every `MOVE`, `SWAP`, `SPLIT_DRAG`, `CRAFT_TAKE`, and `RETURN` is replayed against initial inventory bounds and stack limits (`<= 64`). |
| **One-Time Redemption** | `passToken`s are opaque 256-bit random references consumed atomically via `GETDEL` (Redis 6.2+ or host Lua equivalent) or in-process memory for single-node dev. |
| **Request Hardening** | 512 KB JSON body cap, `Cache-Control: no-store`, strict schema/range validation, non-diagnostic failure responses, and strict exact-origin CORS in production. |

---

## Quick Start

> [!NOTE]
> Workspace packages (`@craftcha/*`) are currently version `0.1.0` inside this pnpm monorepo. The browser examples below assume a bundler resolving workspace packages; standalone HTML pages need a bundled script URL or an import map rather than a bare package specifier.

### 1. Run Locally from Source

```bash
git clone https://github.com/newstarbar/craftcha.git
cd craftcha
pnpm install
pnpm build

# Terminal 1 — Start the standalone verification server (http://127.0.0.1:8787)
pnpm dev:server

# Terminal 2 — Start the interactive Playground (http://localhost:5173)
pnpm dev:playground
```

### 2. Embed `<craftcha-widget>` in Frontend

#### HTML / Vanilla JS (Bundled ESM)

```html
<form action="/api/login" method="POST">
  <input name="username" required />
  <craftcha-widget
    endpoint="http://127.0.0.1:8787"
    difficulty="medium"
    hint-mode="name"
    theme="light"
    locale="en"
  ></craftcha-widget>
  <button type="submit">Sign In</button>
</form>

<script type="module">
  import '@craftcha/widget';

  document.querySelector('craftcha-widget').addEventListener('craftcha:verified', () => {
    // Hidden input[name="craftcha-response"] is now populated inside the enclosing <form>.
    // Submit the form to your backend; never log the pass token.
  });
</script>
```

#### React / TypeScript

```tsx
import '@craftcha/widget';

export function LoginForm() {
  return (
    <form method="POST" action="/api/login">
      <input name="email" type="email" required />
      <craftcha-widget
        endpoint="https://captcha.example.com"
        difficulty="medium"
        theme="dark"
        locale="en"
      />
      <button type="submit">Continue</button>
    </form>
  );
}
```

### 3. Verify Pass Tokens on Your Backend

#### Option A — Call `/v1/captcha/siteverify` (Any Language)

```ts
const res = await fetch('http://127.0.0.1:8787/v1/captcha/siteverify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    secret: process.env.CRAFTCHA_SECRET,
    token: formData.get('craftcha-response'),
  }),
});

const result = await res.json();
// { success: true, challengeTs: "2026-12-25T12:00:00.000Z", riskScore: 8, errorCodes: [] }
if (!result.success) {
  throw new Error(`Verification failed: ${result.errorCodes.join(', ')}`);
}
```

#### Option B — Embed `@craftcha/server` SDK Directly (Hono / Multi-Instance Redis)

```ts
import { CraftchaService, RedisCacheAdapter, createCraftchaRoutes } from '@craftcha/server';

const service = new CraftchaService({
  secret: process.env.CRAFTCHA_SECRET!,          // 32+ char private random secret
  mode: 'stateless',                             // 'stateful' | 'stateless'
  challengeKey: process.env.CRAFTCHA_CHALLENGE_KEY!, // Separate 32-byte base64url key
  difficulty: 'medium',
  cache: new RedisCacheAdapter(redisClient),     // Requires atomic GETDEL + SET NX PX
});

const captchaApp = createCraftchaRoutes(service, {
  corsOrigin: ['https://app.example.com'],
  peerAddress: (c) => getVerifiedClientIp(c),    // Socket peer or trusted reverse proxy
});
```

### 4. Deploy Standalone Server with Docker

```bash
# Generate a private 32-byte random secret (store in your secret manager, never commit)
export CRAFTCHA_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))")"
export CRAFTCHA_CORS_ORIGIN="https://app.example.com"

cd apps/server-standalone
docker compose up --build -d
```

---

## Packages

Craftcha is structured as a modular pnpm monorepo separating pure game/verification logic, procedural pixel assets, backend SDK, frontend Web Component, and deployable apps.

| Package | Version | License | Path | Description |
| :--- | :---: | :---: | :--- | :--- |
| **`@craftcha/core`** | `0.1.0` | MIT | [`packages/core`](./packages/core) | Zero-dependency TS engine: 85 recipes, 112 items, DAG generator, solver, conservation FSM, and risk scorer |
| **`@craftcha/assets-default`** | `0.1.0` | CC0-1.0 | [`packages/assets-default`](./packages/assets-default) | 112 original CC0-1.0 procedural 16×16 pixel icons, pure-JS PNG codec (`fflate`), and `.zip`/`.jar` pack loader |
| **`@craftcha/server`** | `0.1.0` | MIT | [`packages/server`](./packages/server) | 6-layer pluggable verification SDK, AES-256-GCM envelopes, memory/Redis stores, and Hono route factory |
| **`@craftcha/widget`** | `0.1.0` | MIT | [`packages/widget`](./packages/widget) | Framework-free `<craftcha-widget>` Shadow DOM Web Component with PC 1:1, touch, and keyboard controls |
| **`@craftcha/server-standalone`** | `0.1.0` | MIT | [`apps/server-standalone`](./apps/server-standalone) | Production-hardened standalone HTTP server with `Dockerfile` and `docker-compose.yml` |
| **`@craftcha/playground`** | `0.1.0` | MIT* | [`apps/playground`](./apps/playground) | Static interactive Playground with Local Engine, Behavioral HUD, Embed Generator, and `.zip` pack loader |

<sub>* Playground source code is MIT; its bundled community mixed texture pack is CC BY-SA 4.0 (plus one CC0-1.0 tripwire hook). See <a href="#license--legal">License &amp; Legal</a>.</sub>

<details>
<summary><strong>Repository Directory Tree</strong></summary>

```text
craftcha/
├── .github/workflows/          # GitHub Pages auto-deploy workflow for Playground
├── assets/                     # Adaptive SVG hero banners, logo mark, and live UI previews
├── docs/                       # Production security guide and reference CI workflow templates
├── packages/
│   ├── core/                   # 85 recipes, 112 items, DAG generator, solver, FSM, risk engine
│   ├── assets-default/         # 112 CC0-1.0 procedural icons + pure-JS PNG codec + .zip loader
│   ├── server/                 # 6-layer verification SDK, AEAD envelopes, Redis adapter, Hono routes
│   └── widget/                 # Framework-free <craftcha-widget> Shadow DOM Web Component
└── apps/
    ├── server-standalone/      # Deployable Node.js HTTP service + Dockerfile + docker-compose.yml
    └── playground/             # Interactive static demo, telemetry HUD, and community texture credits
```

</details>

---

## API & Configuration Reference

<details>
<summary><strong><code>&lt;craftcha-widget&gt;</code> Attributes, Methods &amp; Events</strong></summary>

#### HTML Attributes

| Attribute | Values | Default | Description |
| :--- | :--- | :--- | :--- |
| `endpoint` | URL string | — | Verification server base URL (required in `remote` mode) |
| `mode` | `remote` \| `local` | `remote` | Use HTTP transport or an injected in-browser `CraftchaTransport` |
| `difficulty` | `easy` \| `medium` \| `hard` | `medium` | Requested difficulty (overridden by server policy in production) |
| `hint-mode` | `name` \| `recipe_hint` \| `icon_only` | `name` | Target display mode: icon + name, step chain hint, or icon-only |
| `theme` | `light` \| `dark` | `light` | Classic Light or Obsidian Dark workbench theme |
| `locale` | `en` \| `zh` | `zh`* | UI chrome and item hover tooltip localization (`*` defaults to `zh` unless set to `en`) |
| `target-item` | Craftable item ID | — | Optional recipe override for local testing and demos |

#### Element Methods

- `widget.reload(): Promise<void>` — Request a fresh challenge and clear any previously injected token.
- `widget.resetGrid(): Promise<void>` — Return all items on the 3×3 grid back to inventory.
- `widget.setTransport(transport: CraftchaTransport): void` — Inject a custom or local transport implementation.
- `widget.submitVerification(): Promise<void>` — Manually trigger verification against the configured transport.
- `widget.getDebugSnapshot(): WidgetDebugSnapshot` — Return current challenge, interaction state, telemetry, and last verify result.

#### Custom DOM Events (`bubbles: true, composed: true`)

| Event | Detail Payload | Trigger |
| :--- | :--- | :--- |
| `craftcha:verified` | `{ passToken, expiresIn, debug? }` | Verification succeeded and hidden `craftcha-response` input was populated |
| `craftcha:escalated` | `{ reason, nextChallenge, debug? }` | Medium risk triggered one automatic harder challenge |
| `craftcha:error` | `{ errorCode?, message?, error?, debug? }` | Rejection, challenge expiry, rate limit, or network error |
| `craftcha:statechange` | `WidgetDebugSnapshot` | Interaction or lifecycle state changed (for local developer HUDs) |

</details>

<details>
<summary><strong>HTTP API Endpoints (<code>@craftcha/server</code>)</strong></summary>

All `/v1/*` endpoints require `Content-Type: application/json` (empty body allowed for `/challenge`), enforce a `512 KB` body limit, and respond with `Cache-Control: no-store`.

| Method & Path | Purpose | Key Request Fields | Key Response Fields |
| :--- | :--- | :--- | :--- |
| `GET /health` | Liveness probe | — | `{ status: "ok", service: "craftcha", timestamp }` |
| `POST /v1/captcha/challenge` | Issue challenge | `{ locale?, difficulty?, hintMode?, targetItem? }`* | `{ challengeId, challengeToken?, expiresAt, difficulty, hintMode, atlas, target, inventory, previewSalt, previewMap, itemLabels? }` |
| `POST /v1/captcha/verify` | Replay & score | `{ challengeId, challengeToken?, inputMode, viewport, actions, telemetry }` | `{ status: "passed", passToken, expiresIn }` · `{ status: "escalate", reason, nextChallenge }` · `{ status: "failed", errorCode, message }` |
| `POST /v1/captcha/siteverify` | Redeem token (backend) | `{ secret, token, remoteIp? }` | `{ success, challengeTs?, riskScore?, errorCodes }` |

<sub>* In production (`allowClientTuning: false`), the server enforces its own configured `difficulty` and ignores client difficulty/target tuning.</sub>

**Verification Error Codes:** `INVALID_SEQUENCE`, `TARGET_NOT_CRAFTED`, `RISK_REJECTED`, `EXPIRED`, `ALREADY_USED`, `INVALID_TOKEN`, `RATE_LIMITED`.

</details>

<details>
<summary><strong>Standalone Server Environment Variables (<code>apps/server-standalone</code>)</strong></summary>

| Variable | Default | Production Requirement | Description |
| :--- | :--- | :--- | :--- |
| `HOST` | `127.0.0.1` | — | Listener address; binding non-loopback automatically enables production safeguards |
| `PORT` | `8787` | — | HTTP listen port |
| `NODE_ENV` | — | `production` | Enables strict secret, CORS, key, and debug safeguards |
| `CRAFTCHA_SECRET` | Dev fallback | **Required (32+ chars)** | Private site secret used by `/v1/captcha/siteverify` |
| `CRAFTCHA_MODE` | `stateful` | — | `stateful` (server-stored challenge) or `stateless` (AES-256-GCM envelope + spent-ID tracking) |
| `CRAFTCHA_CHALLENGE_KEY` | Ephemeral (dev) | **Required in `stateless`** | Separate 32-byte random key in unpadded `base64url` format (must differ from `CRAFTCHA_SECRET`) |
| `CRAFTCHA_CORS_ORIGIN` | `localhost:5173` (dev) / empty (prod) | Exact origins only | Comma-separated exact origins (`https://app.example.com`); wildcards rejected in production |
| `CRAFTCHA_TRUSTED_PROXIES` | Empty | Exact literal proxy IPs | Reverse-proxy IPs trusted to overwrite `X-Forwarded-For` with a single client IP |
| `CRAFTCHA_RATE_LIMIT_MAX` | `60` | `1`–`100000` | Sliding-window max requests per minute per peer address |
| `CRAFTCHA_RESOURCE_PACK_PATH` | `.cache/mc-pack.zip` if present | Optional | Path to a local `.zip` / `.jar` resource pack for server-side atlas rendering |
| `CRAFTCHA_DEBUG` | `false` | **Forbidden (`false`)** | Returns risk breakdown in verify responses during local development only |

</details>

### Difficulty & Behavioral Risk Scoring

Challenges scale across three recipe depth tiers, and behavioral risk is scored on a `0–100` scale segmented by `inputMode` (`mouse` / `touch` / `keyboard`). The server validates the challenge, crafting sequence, and activation evidence first; mouse, touch, and keyboard interactions are evaluated separately, and fast completion alone is never grounds for rejection.

| Difficulty | Crafting Depth | Distractor Items |
| :--- | :---: | :---: |
| **`easy`** | 1–2 steps | 0 |
| **`medium`** | 2–3 steps | 1 |
| **`hard`** | 3–5 steps | 2–3 |

| Risk Score | Decision (After Earlier Checks Pass) |
| :--- | :--- |
| **`0–35`** | **Pass** — Issues a one-use 256-bit opaque `passToken`. |
| **`36–69`** | **Escalate (once)** — Issues one harder challenge. A second result in this range is rejected rather than escalated again. |
| **`70–100`** | **Reject** — Fails verification with `RISK_REJECTED`. |

---

## Production Security

> [!IMPORTANT]
> Read the full [**Production Security & Deployment Guide (`docs/security.md`)**](./docs/security.md) before exposing Craftcha to public traffic.

Key production requirements:

- **Protect all secrets:** Generate private 32+ character `CRAFTCHA_SECRET` and (for stateless mode) an independent 32-byte `base64url` `CRAFTCHA_CHALLENGE_KEY`. Never expose secrets to browsers or commit them to source control.
- **Redeem server-side only:** Always verify and consume `craftcha-response` via `POST /v1/captcha/siteverify` from your business backend over HTTPS.
- **Scale with atomic shared state:** `apps/server-standalone` defaults to in-process memory state; multi-instance deployments should embed `@craftcha/server` with `RedisCacheAdapter` (requiring real atomic `GETDEL` and `SET NX PX`) and shared/edge rate limiting.
- **Configure exact CORS & proxy trust:** Specify exact origins in `CRAFTCHA_CORS_ORIGIN` and list only exact reverse-proxy IPs in `CRAFTCHA_TRUSTED_PROXIES` whose proxy overwrites `X-Forwarded-For` with a single IP.
- **Respect security boundaries:** A consistent client-reported input stream is **not proof of human identity** and does not replace authorization, abuse limits, or accessibility fallbacks. Never log request bodies, challenge envelopes, pass tokens, site secrets, or raw interaction traces.

---

## Development & Contributing

### Workspace Commands

```bash
pnpm install            # Install all workspace dependencies
pnpm build              # Build all packages, standalone server, and Playground
pnpm typecheck          # Run TypeScript type checking across all workspaces
pnpm test               # Run the full Vitest suite (core, assets, widget, server, apps)
pnpm generate:assets    # Regenerate CC0-1.0 procedural icon assets
pnpm dev:server         # Run standalone server on http://127.0.0.1:8787
pnpm dev:playground     # Run interactive Playground on http://localhost:5173
```

### Contributing

Contributions — from new recipes, accessibility improvements, and storage adapters to documentation and security hardening — are welcome.

1. Fork the repository and create a topic branch (`feat/...` or `fix/...`).
2. Keep changes focused and preserve asset licensing boundaries (original **CC0-1.0** icons only in `@craftcha/assets-default`; never commit proprietary Minecraft assets).
3. Verify your changes locally before opening a pull request:
   ```bash
   pnpm typecheck && pnpm test && pnpm build
   ```
4. For security-sensitive findings, please report them privately to the maintainers rather than opening a public issue with exploit details.

---

## License & Legal

### Licensing Breakdown

| Component | License | Details |
| :--- | :---: | :--- |
| **Source Code & SDKs** (`core`, `server`, `widget`, `apps`) | **MIT** | [`LICENSE`](./LICENSE) |
| **Default Procedural Pixel Icons** (`@craftcha/assets-default`) | **CC0-1.0** | 112 original 16×16 procedural icons |
| **Playground Community Mixed Pack** (`apps/playground`) | **CC BY-SA 4.0** / **CC0-1.0** | REFI Textures (57), Bauniclonia (29), FamiliarCraft (25) under [CC BY-SA 4.0](./apps/playground/public/community-textures-CC-BY-SA-4.0.txt); 1 original tripwire hook under CC0-1.0. See [Texture Credits](./apps/playground/public/community-texture-credits.html) & [Per-Item Provenance](./apps/playground/public/community-texture-credits.json). |

### Non-Affiliation Disclaimer

Craftcha is an independent open-source project released under the [**MIT License**](./LICENSE). It is **NOT an official Minecraft product**, and is **NOT approved by or associated with Mojang AB or Microsoft Corporation**.

- No Mojang/Microsoft textures, audio files, or proprietary assets are included in this repository or in the GitHub Pages build.
- The optional `.zip` / `.jar` Resource Pack loader operates solely on user-supplied resource packs at runtime. In local development only, `?pack=local-mc` explicitly loads an existing gitignored local `mc-pack.zip`; `?pack=default` selects the CC0-1.0 procedural pack.

<br />

<div align="center">
  <a href="#readme-top">
    <img src="./assets/logo.svg" width="38" height="38" alt="Craftcha" />
  </a>
  <br />
  <sub>
    Crafted with care ·
    <a href="https://newstarbar.github.io/craftcha/">Live Playground</a> ·
    <a href="./docs/security.md">Security Guide</a> ·
    <a href="./README.zh-CN.md">简体中文</a> ·
    <a href="./LICENSE">MIT License</a> ·
    <a href="#readme-top">Back to top ↑</a>
  </sub>
</div>
