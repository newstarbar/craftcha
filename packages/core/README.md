# @craftcha/core

Zero-dependency TypeScript core engine for **Craftcha** — an open-source Minecraft-style multi-step crafting table CAPTCHA.

## Features

- **85 crafting-table recipes** & **112 item definitions** (`RECIPES`, `ITEMS`, `ITEM_TAGS`)
- **Recipe matcher** with translation, horizontal mirror symmetry, shapeless recipes, and tag matching (`matchRecipe`, `cropGrid`)
- **DAG challenge generator & solver** (`generateChallengePlan`, `solveChallenge`) across `easy`, `medium`, and `hard` difficulties
- **Deterministic conservation FSM** (`replayActions`) that rejects item duplication, forged counts, and invalid recipes
- **Multi-channel behavioral risk scorer** (`evaluateRisk`) segmented by `mouse`, `touch`, and `keyboard`, with configurable `RiskThresholds`
- **Salted preview hashing** (`computePreviewKey`, `normalizeTokenGrid`) using Web Crypto SHA-256

## Install

```bash
pnpm add @craftcha/core
```

## Quick Example

```ts
import { generateChallengePlan, solveChallenge, replayActions } from '@craftcha/core';

const plan = generateChallengePlan('medium');
const solution = solveChallenge(plan);
const replay = replayActions(plan.initialInventory, solution.actions, plan.targetItem, plan.targetCount);
console.log(replay.valid, replay.targetCrafted); // true true
```

## Documentation & License

- Full documentation: [Craftcha Repository](https://github.com/newstarbar/craftcha)
- License: [MIT](./LICENSE)
