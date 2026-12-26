# Architecture Overview

Craftcha is structured as a modular monorepo with strict separation between **engine logic**, **visual assets**, **server verification**, and **client presentation**.

## Package Dependency Graph

```mermaid
flowchart TB
  CORE["@craftcha/core\n(Zero Deps)"]
  ASSETS["@craftcha/assets-default\n(fflate)"]
  WIDGET["@craftcha/widget\n(Web Component + CDN Bundles)"]
  SERVER["@craftcha/server\n(6-Layer SDK + Hono/Fetch/Node)"]
  CLIENT["@craftcha/server/client\n(Zero Deps)"]
  STANDALONE["apps/server-standalone"]
  PLAYGROUND["apps/playground"]

  ASSETS --> CORE
  WIDGET --> CORE
  SERVER --> CORE
  SERVER --> ASSETS
  STANDALONE --> SERVER
  STANDALONE --> ASSETS
  STANDALONE --> CORE
  PLAYGROUND --> WIDGET
  PLAYGROUND --> SERVER
  PLAYGROUND --> ASSETS
  PLAYGROUND --> CORE
```

## 6-Layer Server Architecture (`@craftcha/server`)

1. **Application Layer (`CraftchaService`)**: Coordinates challenge issuance, verification, escalation (at most once), and one-use pass token redemption.
2. **Interceptor Layer (`CraftchaInterceptor`)**: Pluggable pre/post lifecycle hooks (`beforeChallenge`, `afterChallenge`, `beforeVerify`, `afterVerify`, `beforeSiteVerify`, `afterSiteVerify`) including built-in sliding-window `MemoryRateLimitInterceptor`.
3. **Generator Layer (`ChallengeGenerator`)**: Builds solvable multi-step DAG plans from `@craftcha/core`, assigns fresh session-scoped opaque tokens (`t_xxxx`), generates the salted `SHA-256` `previewMap`, and renders the shuffled sprite atlas.
4. **Resource Layer (`buildSpriteAtlas` + `ResourcePackProvider`)**: Packs randomized PNG sprite atlases purely in TypeScript/JS using `fflate` — zero native C++ `canvas` or `sharp` dependencies.
5. **Validator Layer (`ChallengeValidator` + `consistentEvidence` + `replayActions` + `evaluateRisk`)**:
   - Schema validation with strict payload & collection caps.
   - Timeline and activation evidence consistency checks.
   - Deterministic conservation FSM replay ensuring zero item duplication or forged crafts.
   - Multi-channel behavioral risk scoring (`mouse`, `touch`, `keyboard`).
6. **Cache Layer (`CacheAdapter`)**: Supports stateful storage (`MemoryCacheAdapter`, `RedisCacheAdapter` using atomic `GETDEL`) and stateless AES-256-GCM encrypted challenge envelopes (`ChallengeEnvelope`) paired with atomic replay tracking (`markSpentId`).

## Client Zero-Truth Preview Protocol

- The browser never receives real item IDs (`diamond_pickaxe`, `oak_planks`) or the recipe catalog.
- Each session maps involved items to random 16-bit hex tokens (`t_9a3f`) and shuffles their coordinates inside an inline PNG sprite atlas.
- When the player arranges tokens in the 3×3 grid, `@craftcha/widget` normalizes the bounding box, hashes it with the session's `previewSalt` using Web Crypto `SHA-256`, and looks up the preview output in `previewMap`.
- On verification, the server ignores client previews and independently replays every `MOVE`, `SWAP`, `SPLIT_DRAG`, `CRAFT_TAKE`, and `RETURN` action against the real recipe catalog.
