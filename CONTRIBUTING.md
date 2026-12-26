# Contributing to Craftcha

Thank you for your interest in contributing to **Craftcha**! Whether you are fixing a bug, improving accessibility, adding framework adapters, refining crafting recipes, or improving documentation, your help is welcome.

## Prerequisites

- **Node.js** `>= 18.0.0` (Node 20 LTS recommended; see [`.nvmrc`](./.nvmrc))
- **pnpm** `9.15.9` (enabled via `corepack enable`)

## Development Setup

```bash
git clone https://github.com/newstarbar/craftcha.git
cd craftcha
pnpm install
pnpm verify
```

### Common Scripts

| Command | Description |
| :--- | :--- |
| `pnpm build` | Build all packages (including widget IIFE/ESM browser bundles) and apps |
| `pnpm typecheck` | Build package declarations and typecheck every workspace |
| `pnpm test` | Run all Vitest unit, contract, evidence, and 500-run fuzz tests |
| `pnpm check:packages` | Validate npm manifests, `exports`, `README`/`LICENSE`, CDN bundles, and zero-dep client |
| `pnpm verify` | Run `build`, `typecheck`, `test`, and `check:packages` end to end |
| `pnpm clean` | Remove all `dist/` build artifacts across packages and apps |
| `pnpm dev:server` | Start the standalone verification server on `http://localhost:8787` |
| `pnpm dev:playground` | Start the interactive Vite Playground on `http://localhost:5173` |

## Monorepo Architecture

```text
craftcha/
├── packages/
│   ├── core/            # Zero-dep recipes, DAG generator, solver, conservation FSM, risk scorer
│   ├── assets-default/  # Original CC0-1.0 16x16 pixel art, pure-JS PNG codec, .zip/.jar loader
│   ├── server/          # 6-layer backend SDK, Hono/Fetch/Node adapters, zero-dep siteverify client
│   └── widget/          # <craftcha-widget> Web Component, JSX types, CDN IIFE/ESM bundles
├── apps/
│   ├── server-standalone/ # Production-hardened Node/Docker verification service
│   └── playground/        # Interactive GitHub Pages demo & Developer HUD
├── docs/                # Getting Started, API references, OpenAPI spec, security guide
└── examples/            # Copy-pasteable integration templates
```

## Coding & Asset Guidelines

1. **Zero Native Dependencies**: Keep runtime packages pure TypeScript/JavaScript so Craftcha runs across Node.js, Docker, browsers, and edge runtimes without C++ toolchains.
2. **Copyright & Licensing Discipline**:
   - All source code contributions are licensed under the **MIT License**.
   - All procedural icons added to `@craftcha/assets-default` must be 100% original work dedicated under **CC0-1.0**.
   - **Never** commit Mojang/Microsoft textures, `.jar` files, or proprietary resource packs.
3. **Security & Contract Integrity**:
   - Never leak recipe catalogs or item IDs into `@craftcha/widget` browser bundles (`pnpm check:packages` enforces this).
   - Keep protocol schemas, evidence checks, and `apps/server-standalone` production safeguards strict and well-tested.
4. **Formatting**: Follow [`.editorconfig`](./.editorconfig) (2-space indentation, UTF-8, LF line endings).

## Commit & Pull Request Conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat(widget): ...`
- `fix(server): ...`
- `docs(api): ...`
- `ci: ...`
- `test(core): ...`

Before opening a Pull Request:
1. Run `pnpm clean && pnpm verify` and ensure every test and package check passes.
2. Update relevant docs (`README*.md`, `docs/`, `CHANGELOG.md`) when adding or changing public APIs.
3. Fill out the Pull Request template clearly with motivation, scope, and test notes.

## Code of Conduct

All participants are expected to uphold our [Code of Conduct](./CODE_OF_CONDUCT.md).
