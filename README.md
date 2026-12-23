# Craftcha ⛏️

**Open-source Minecraft-style multi-step crafting table CAPTCHA** — built with zero copyrighted assets, zero native C++ dependencies, deterministic server-side replay, and lightweight behavioral risk scoring.

[English](./README.md) | [简体中文](./README.zh-CN.md) | [Live Playground](https://newstarbar.github.io/craftcha/)

---

## Why Craftcha?

- **Fun & Memorable Multi-Step Puzzles**: Instead of clicking blurry traffic lights, users craft familiar 1–4 step recipes (e.g., `Oak Log → Oak Planks → Stick + Cobblestone → Stone Pickaxe`) on a 3×3 crafting table.
- **Zero Recipe Truth on Frontend**: Every session generates opaque `itemToken`s (`t_9a3f`) and a randomly shuffled PNG Sprite Atlas. The client receives only a salted `SHA-256` `previewMap` for 0ms local crafting previews—never the recipe database.
- **Deterministic Server Replay**: On `/v1/captcha/verify`, the server replays every `MOVE`, `SWAP`, `SPLIT_DRAG`, `CRAFT_TAKE`, and `RETURN` action through a strict conservation FSM, rejecting item duplication or illegal crafts.
- **Zero Copyright Infringement**: Ships with 112 original CC0-1.0 procedural 16×16 pixel-art icons (`@craftcha/assets-default`) plus a pure-JS **Minecraft `.zip` Resource Pack Loader** so you or your users can plug in any standard texture pack.
- **Zero Native C++ Dependencies**: Pure TypeScript/JavaScript PNG encoding/decoding (`fflate`), nearest-neighbor upscaling, and WebCrypto/pure-TS SHA-256. Runs out-of-the-box on Windows, macOS, Linux, Docker, and Edge runtimes.
- **Framework-Free Web Component**: `<craftcha-widget>` uses Shadow DOM isolation and automatically injects `<input type="hidden" name="craftcha-response">` into enclosing `<form>` elements.

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser (<craftcha-widget> Shadow DOM)"]
    UI["3x3 Grid + 9-Slot Inventory"]
    PM["0ms Salted previewMap"]
    TEL["Delta Telemetry + SlotHits"]
    UI --> PM
    UI --> TEL
  end

  subgraph Server["@craftcha/server (6-Layer Architecture)"]
    IC["Interceptor (IP Rate Limit)"]
    GEN["Generator (DAG + Opaque Tokens)"]
    RES["Resource (CC0 / MC .zip -> Shuffled Atlas)"]
    VAL["Validator (FSM Replay + Risk Engine)"]
    CACHE["Cache (Memory / Stateless HMAC / Redis)"]
    APP["CraftchaService + Hono Routes"]
    APP --> IC
    APP --> GEN --> RES
    APP --> VAL
    APP --> CACHE
  end

  Client -- "POST /v1/captcha/challenge" --> APP
  Client -- "POST /v1/captcha/verify" --> APP
  Backend["Your App Backend"] -- "POST /v1/captcha/siteverify" --> APP
```

---

## Monorepo Structure

```text
craftcha/
├── packages/
│   ├── core/               # Pure TS engine: 85 recipes, DAG generator, solver, FSM, risk engine
│   ├── assets-default/     # Original CC0 16x16 procedural pixel icons + MC .zip pack loader
│   ├── server/             # 6-layer pluggable backend SDK + Hono route factory
│   └── widget/             # Framework-free <craftcha-widget> Web Component
└── apps/
    ├── server-standalone/  # Deployable HTTP service + Dockerfile + docker-compose.yml
    └── playground/         # Static interactive demo with Local Engine, HUD & .zip pack loader
```

---

## Quick Start

### 1. HTML / Vanilla JS

```html
<form action="/login" method="POST">
  <input name="username" required />
  <craftcha-widget
    endpoint="http://localhost:8787"
    difficulty="medium"
    hint-mode="name"
    locale="en"
  ></craftcha-widget>
  <button type="submit">Sign In</button>
</form>

<script type="module">
  import '@craftcha/widget';

  document.querySelector('craftcha-widget').addEventListener('craftcha:verified', (e) => {
    console.log('Verified token:', e.detail.passToken);
  });
</script>
```

### 2. React / TypeScript

```tsx
import '@craftcha/widget';

export function LoginForm() {
  return (
    <form method="POST" action="/api/login">
      <input name="email" type="email" required />
      <craftcha-widget endpoint="https://captcha.example.com" difficulty="medium" theme="dark" />
      <button type="submit">Continue</button>
    </form>
  );
}
```

### 3. Backend Token Verification (`/v1/captcha/siteverify`)

```ts
const res = await fetch('http://localhost:8787/v1/captcha/siteverify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    secret: process.env.CRAFTCHA_SECRET,
    token: formData.get('craftcha-response'),
  }),
});
const data = await res.json();
// { success: true, challengeTs: "...", riskScore: 12, errorCodes: [] }
```

### 4. Docker Deployment

```bash
cd apps/server-standalone
docker compose up --build -d
```

---

## Behavioral Risk Scoring

Craftcha computes a `0–100` `riskScore` split by `inputMode` (`mouse` / `touch` / `keyboard`):

| Signal | Scope | Description |
| :--- | :--- | :--- |
| `UNTRUSTED_EVENTS` | Universal | Flags synthetic DOM events (`event.isTrusted === false`) |
| `SLOT_HIT_DEAD_CENTER` / `LOW_ENTROPY` | Mouse & Touch | Detects zero-variance clicks clustered at `(0.5, 0.5)` |
| `MOUSE_STRAIGHT_LINE` | Mouse only | Measures path-length / direct-distance curvature ratio |
| `MOUSE_CONSTANT_VELOCITY` | Mouse only | Checks Fitts's Law acceleration–deceleration speed profile |
| `FIRST_INTERACT_TOO_FAST` / `MECHANICAL_ACTION_CADENCE` | Universal | Flags `<150ms` reaction or uniform action intervals (`CV < 0.08`) |

- **Veteran Player Protection**: Fast total completion time alone is never penalized; high risk requires corroborated automation signals.
- **3-Tier Decisions**: `0–35` Pass · `36–69` Escalate (issues harder recipe) · `70–100` Reject.

---

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build

# Run standalone server (http://localhost:8787)
pnpm dev:server

# Run interactive Playground (http://localhost:5173)
pnpm dev:playground
```

---

## Legal & Copyright Disclaimer

Craftcha is an independent open-source project released under the **MIT License**. It is **NOT an official Minecraft product**, and is **NOT approved by or associated with Mojang AB or Microsoft Corporation**.

- All bundled default icons in `@craftcha/assets-default` are 100% original procedurally generated pixel art dedicated under **CC0-1.0**.
- No Mojang/Microsoft textures, audio files, or proprietary assets are included in this repository.
- The optional `.zip` Resource Pack loader operates solely on user-supplied resource packs at runtime.
