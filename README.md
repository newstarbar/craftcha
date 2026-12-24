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
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2563eb?style=flat-square" alt="MIT License" />
  </a>
  <img src="https://img.shields.io/badge/Default%20Textures-CC0--1.0-c68846?style=flat-square" alt="CC0-1.0 Textures" />
  <img src="https://img.shields.io/badge/Runtime-Pure%20TS%20%C2%B7%20Zero%20C%2B%2B-1f2937?style=flat-square&logo=typescript&logoColor=3178c6" alt="Pure TypeScript Zero C++" />
  <img src="https://img.shields.io/badge/Catalog-85%20Recipes%20%C2%B7%20112%20Icons-15803d?style=flat-square" alt="85 Recipes and 112 Icons" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 18" />
</p>

<p>
  <strong>Open-source Minecraft-style multi-step crafting table CAPTCHA</strong><br />
  Original CC0 icons · Zero native C++ dependencies · Deterministic server-side FSM replay · Lightweight behavioral risk scoring
</p>

<p>
  <strong>English</strong> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="https://newstarbar.github.io/craftcha/">Live Playground</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="./docs/security.md">Security Guide</a>
</p>

</div>

---

## Live Playground

> [!TIP]
> **Try it directly in your browser — no backend setup required:** [**newstarbar.github.io/craftcha**](https://newstarbar.github.io/craftcha/)
>
> Experience 1:1 PC crafting controls, switch between **Classic Light** and **Obsidian Dark** themes, inspect real-time **Behavioral Risk Telemetry** and **Randomized Sprite Atlases**, copy live `<craftcha-widget>` embed code, or drag-and-drop your own Minecraft `.zip` resource pack / client `.jar`.

<div align="center">
  <a href="https://newstarbar.github.io/craftcha/">
    <img src="./assets/playground-preview.png" alt="Craftcha Interactive Live Playground showing the 3x3 crafting table widget, behavioral risk telemetry meter, pointer trajectory canvas, and randomized CC0-1.0 sprite atlas" width="100%" />
  </a>
  <sub><i>Previous Playground preview using the optional CC0-1.0 procedural icons. The current demo defaults to the community mix, with the CC0 switch still available.</i></sub>
</div>

---

## Why Craftcha?

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Fun & Memorable Multi-Step Puzzles</h3>
      Instead of clicking blurry traffic lights, users craft familiar 1–4 step recipes (e.g. <code>Oak Log → Oak Planks → Stick + Cobblestone → Stone Pickaxe</code>) across 85 built-in recipes on a 3×3 crafting table with 1:1 PC & touch controls.
    </td>
    <td width="50%" valign="top">
      <h3>Zero Recipe Truth on Frontend</h3>
      Every session generates opaque <code>itemToken</code>s (<code>t_9a3f</code>) and a freshly shuffled PNG Sprite Atlas. The client uses a salted <code>SHA-256</code> <code>previewMap</code> for local previews. In remote mode the recipe database stays on the server; the separate static demo runs the engine in the browser and is not a trust boundary.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Deterministic Server Replay</h3>
      On <code>/v1/captcha/verify</code>, the server replays every <code>MOVE</code>, <code>SWAP</code>, <code>SPLIT_DRAG</code>, <code>CRAFT_TAKE</code>, and <code>RETURN</code> action through a strict conservation FSM, rejecting item duplication, forged states, or illegal crafts.
    </td>
    <td width="50%" valign="top">
      <h3>Original, Replaceable Assets</h3>
      Ships with 112 original <strong>CC0-1.0</strong> procedural 16×16 pixel-art icons (<code>@craftcha/assets-default</code>) plus a pure-JS <strong>Minecraft <code>.zip</code> / <code>.jar</code> Resource Pack Loader</strong> for optional runtime texture replacement.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Zero Native C++ Dependencies</h3>
      Pure TypeScript/JavaScript PNG encoding/decoding (<code>fflate</code>), nearest-neighbor upscaling, and WebCrypto AES-256-GCM / SHA-256. Runs out-of-the-box on Windows, macOS, Linux, Docker, and Edge runtimes.
    </td>
    <td width="50%" valign="top">
      <h3>Framework-Free Web Component</h3>
      <code>&lt;craftcha-widget&gt;</code> uses Shadow DOM style isolation, keyboard & mobile accessibility, and automatically injects <code>&lt;input type="hidden" name="craftcha-response"&gt;</code> into enclosing <code>&lt;form&gt;</code> elements.
    </td>
  </tr>
</table>

### At a Glance

| Capability                            | Craftcha                       | Traditional Image Grids    | Invisible Score-Only |
|:------------------------------------- |:------------------------------:|:--------------------------:|:--------------------:|
| **User Experience**                   | Tactile 1–4 step crafting game | Repetitive object clicking | Silent, often opaque |
| **Self-Hostable & Open Source (MIT)** | Yes                            | Rarely                     | Rarely               |
| **Zero Native C++ / Canvas Deps**     | Yes (`fflate` + WebCrypto)     | N/A                        | N/A                  |
| **Frontend DOM Secret Exposure**      | Opaque tokens + shuffled atlas | Image URLs / labels        | Script-bound         |
| **Deterministic Action Replay**       | Strict conservation FSM        | Label match only           | Heuristic only       |

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser (<craftcha-widget> Shadow DOM)"]
    UI["3x3 Grid + 9-Slot Inventory"]
    PM["Salted previewMap (local preview)"]
    TEL["Delta Telemetry + SlotHits"]
    UI --> PM
    UI --> TEL
  end

  subgraph Server["@craftcha/server (6-Layer Architecture)"]
    IC["Interceptor (IP Rate Limit)"]
    GEN["Generator (DAG + Opaque Tokens)"]
    RES["Resource (CC0 / MC .zip -> Shuffled Atlas)"]
    VAL["Validator (FSM Replay + Risk Engine)"]
    CACHE["Cache (Memory / AEAD + replay store / Redis)"]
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

1. **Challenge Issuance (`POST /v1/captcha/challenge`)**: Generates a solvable multi-step recipe DAG, assigns random session-scoped `itemToken`s, packs a shuffled sprite atlas, and returns challenge data including a salted `previewMap`.
2. **Crafting & Verification (`POST /v1/captcha/verify`)**: Replays the client's recorded FSM action stream, validates activation evidence & behavioral risk signals, and issues a one-use 256-bit opaque pass token (`passToken`)—or triggers an escalated recipe.
3. **Backend Redemption (`POST /v1/captcha/siteverify`)**: Your application server verifies and atomically consumes the `craftcha-response` pass token using your private `CRAFTCHA_SECRET`.

---

## Monorepo Packages

| Package / App                     | Path                                                   | Description                                                                                                         |
|:--------------------------------- |:------------------------------------------------------ |:------------------------------------------------------------------------------------------------------------------- |
| **`@craftcha/core`**              | [`packages/core`](./packages/core)                     | Pure TS engine: 85 crafting recipes, 112 item definitions, DAG generator, solver, conservation FSM, and risk scorer |
| **`@craftcha/assets-default`**    | [`packages/assets-default`](./packages/assets-default) | 112 original CC0-1.0 procedural 16×16 pixel icons, pure-JS PNG codec, and Minecraft `.zip` / `.jar` pack loader     |
| **`@craftcha/server`**            | [`packages/server`](./packages/server)                 | 6-layer pluggable backend SDK, AES-256-GCM stateless envelopes, replay stores, and Hono route factory               |
| **`@craftcha/widget`**            | [`packages/widget`](./packages/widget)                 | Framework-free `<craftcha-widget>` Shadow DOM Web Component with PC 1:1, touch, and keyboard support                |
| **`@craftcha/server-standalone`** | [`apps/server-standalone`](./apps/server-standalone)   | Production-ready HTTP service with `Dockerfile` and `docker-compose.yml`                                            |
| **`@craftcha/playground`**        | [`apps/playground`](./apps/playground)                 | Interactive static Playground with Local Engine, Behavioral HUD, Embed Generator & `.zip` pack loader               |

<details>
<summary>View directory tree</summary>

```text
craftcha/
├── assets/                 # SVG logos, adaptive GitHub banners, and CC0 Playground preview
├── docs/                   # Production security configuration & protocol documentation
├── packages/
│   ├── core/               # Pure TS engine: 85 recipes, DAG generator, solver, FSM, risk engine
│   ├── assets-default/     # Original CC0 16x16 procedural pixel icons + MC .zip pack loader
│   ├── server/             # 6-layer pluggable backend SDK + Hono route factory
│   └── widget/             # Framework-free <craftcha-widget> Web Component
└── apps/
    ├── server-standalone/  # Deployable HTTP service + Dockerfile + docker-compose.yml
    └── playground/         # Static interactive demo with Local Engine, HUD & .zip pack loader
```

</details>

---

## Quick Start

### 1. HTML / Vanilla JS

These examples assume a bundled app that resolves the workspace package `@craftcha/widget`. A standalone HTML page needs a bundled module URL or an import map; a bare package name alone is not a browser URL.

```html
<form action="/login" method="POST">
  <input name="username" required />
  <craftcha-widget
    endpoint="http://localhost:8787"
    difficulty="medium"
    hint-mode="name"
    theme="light"
    locale="en"
  ></craftcha-widget>
  <button type="submit">Sign In</button>
</form>

<script type="module">
  import '@craftcha/widget';

  document.querySelector('craftcha-widget').addEventListener('craftcha:verified', (e) => {
    // Submit the form to your backend; never log the token.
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
# Supply CRAFTCHA_SECRET through your environment/secret manager first.
docker compose up --build -d
```

<details>
<summary><strong>Widget Attributes & Events Reference</strong></summary>

#### Attributes on `&lt;craftcha-widget&gt;`

| Attribute     | Values                                 | Default  | Description                                                           |
|:------------- |:-------------------------------------- |:-------- |:--------------------------------------------------------------------- |
| `endpoint`    | URL string                             | —        | Verification server base URL (required in `remote` mode)              |
| `mode`        | `remote` \| `local`                    | `remote` | Use HTTP server or an injected in-browser `CraftchaTransport`         |
| `difficulty`  | `easy` \| `medium` \| `hard`           | `medium` | Requested difficulty (server policy overrides in production)          |
| `hint-mode`   | `name` \| `recipe_hint` \| `icon_only` | `name`   | Target display style (icon+name, recipe chain, or hardcore icon-only) |
| `theme`       | `light` \| `dark`                      | `light`  | Classic Light or Obsidian Dark visual theme                           |
| `locale`      | `en` \| `zh`                           | `en`     | UI & item tooltip localization                                        |
| `target-item` | craftable item ID                      | —        | Optional item override for local testing/demos                        |

#### DOM Events

- `craftcha:verified` — Dispatched when verification succeeds and the hidden `craftcha-response` input is populated.
- `craftcha:escalated` — Dispatched when medium behavioral risk triggers an automatic harder challenge.
- `craftcha:error` — Dispatched on rejection, expiry, or transport failure.
- `craftcha:statechange` — Emits debug telemetry snapshots for local developer tooling.

</details>

---

## Behavioral Risk Scoring

Craftcha computes a `0–100` `riskScore` segmented by `inputMode` (`mouse` / `touch` / `keyboard`):

The service first validates the challenge, crafting steps and interaction evidence. It then evaluates risk for the input method used. Mouse, touch and keyboard interactions are not interchangeable; fast completion alone is not grounds for rejection.

| Risk score | Result after the earlier checks pass |
| :--- | :--- |
| 0–35 | Pass; the service issues a one-use token. |
| 36–69 | Request one harder challenge. A second result in this range is rejected, not escalated again. |
| 70–100 | Reject. |

> [!IMPORTANT]
> Before deploying to production, read [**Production configuration, protocol upgrade and security limitations (`docs/security.md`)**](./docs/security.md). Never expose `CRAFTCHA_SECRET` or `CRAFTCHA_CHALLENGE_KEY` to browsers, and always redeem pass tokens once via `/v1/captcha/siteverify` from your business backend.

---

## Development

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test

# Run standalone server (http://localhost:8787)
pnpm dev:server

# Run interactive Playground (http://localhost:5173)
pnpm dev:playground
```

---

## Legal & Copyright Disclaimer

Craftcha is an independent open-source project released under the [**MIT License**](./LICENSE). It is **NOT an official Minecraft product**, and is **NOT approved by or associated with Mojang AB or Microsoft Corporation**.

- All bundled default icons in `@craftcha/assets-default` are 100% original procedurally generated pixel art dedicated under **CC0-1.0**.
- No Mojang/Microsoft textures, audio files, or proprietary assets are included in this repository.
- The live Playground defaults to a curated set of 112 inventory icons: REFI Textures (57), Bauniclonia (29), FamiliarCraft (25) and one original tripwire hook. Community artwork and adaptations are **CC BY-SA 4.0**; the new hook is CC0-1.0. The MIT code and SDK procedural defaults are unchanged. See [texture credits](./apps/playground/public/community-texture-credits.html), [per-item provenance](./apps/playground/public/community-texture-credits.json) and the [CC BY-SA 4.0 license](./apps/playground/public/community-textures-CC-BY-SA-4.0.txt).
- The optional `.zip` / `.jar` Resource Pack loader operates solely on user-supplied resource packs at runtime. In local development only, `?pack=local-mc` explicitly loads an existing gitignored local `mc-pack.zip`; `?pack=default` selects the CC0 pack. Neither the local archive nor official assets are included in the Pages build.

<br />

<div align="center">
  <img src="./assets/logo.svg" width="36" height="36" alt="Craftcha" />
  <br />
  <sub>Crafted with care · <a href="https://newstarbar.github.io/craftcha/">Live Playground</a> · <a href="./docs/security.md">Security Guide</a> · <a href="./LICENSE">MIT License</a></sub>
</div>
