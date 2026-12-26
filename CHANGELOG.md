# Changelog

All notable changes to **Craftcha** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Widget Plugin API & CDN Bundles (`@craftcha/widget`)**:
  - Self-contained, zero-external-dependency browser bundles (`craftcha-widget.iife.js` and `craftcha-widget.esm.js`) with `unpkg` / `jsdelivr` entry fields.
  - Standard Web Component properties (`endpoint`, `mode`, `difficulty`, `hintMode`, `theme`, `locale`, `targetItem`, `responseName`, `autoLoad`, `response`, `isVerified`, `status`) and methods (`getResponse()`, `reset()`, `execute()`).
  - Automatic dark/light theme matching (`theme="auto"` via `prefers-color-scheme`) and `@media (prefers-reduced-motion: reduce)` accessibility support.
  - Shadow DOM CSS `::part(...)` styling hooks (`root`, `header`, `target`, `workbench`, `grid`, `slot`, `output`, `inventory`, `footer`, `status`, `overlay`, `button`).
  - Automatic `<form>` `reset` event synchronization, customizable `response-name`, lazy loading (`auto-load="false"`), and `HttpCraftchaTransport` timeout/headers/credentials options.
  - Side-effect-free `@craftcha/widget/element` entry, `@craftcha/widget/jsx` TypeScript JSX declarations, and global `HTMLElementTagNameMap` augmentation.
- **Multi-Framework Server SDK & Zero-Dep Client (`@craftcha/server`)**:
  - Zero-runtime-dependency `@craftcha/server/client` subpath exporting `verifyCraftchaToken`, `CraftchaSiteVerifyClient`, and `extractCraftchaToken`.
  - Framework-agnostic `createCraftchaFetchHandler` (Next.js App Router, Cloudflare Workers, Bun, Deno, Remix, SvelteKit) and `createCraftchaNodeHandler` (Node.js `http`, Express, Connect).
  - Optional `basePath` route prefix support across Hono, Fetch, and Node adapters.
  - Server-owned `hintMode`, `locale`, and configurable `riskThresholds` (`@craftcha/core` `RiskThresholds`) on `CraftchaService`.
- **Standalone Server & Docker Hardening (`apps/server-standalone`)**:
  - Validated `CRAFTCHA_DIFFICULTY`, `CRAFTCHA_HINT_MODE`, `CRAFTCHA_CHALLENGE_TTL_MS`, `CRAFTCHA_PASS_TOKEN_TTL_MS`, and `CRAFTCHA_TILE_SIZE` environment variables plus `.env.example`.
  - Graceful `SIGINT` / `SIGTERM` shutdown handling, lean multi-stage `Dockerfile` with `HEALTHCHECK` and OCI labels, root `.dockerignore`, and `docker-compose.yml` healthcheck.
- **GitHub Project & Plugin Ecosystem Standards**:
  - Active GitHub Actions CI workflow (Node 18/20/22 matrix + Docker smoke test), tag-driven Release/npm provenance workflow, Dependabot config, YAML Issue Forms, and PR template.
  - Complete npm publishing metadata, per-package `README.md` & `LICENSE` files, `scripts/verify-packages.mjs`, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, OpenAPI 3.1 spec (`docs/openapi.yaml`), modular documentation (`docs/`), and runnable integration templates (`examples/`).

### Fixed
- Eliminated Vite browser-compatibility warning for `node:crypto` dynamic fallback in `packages/server/src/cache/platform-crypto.ts`.
- Made `pnpm typecheck` succeed reliably on clean checkouts without requiring a manual prior build step.

## [0.1.0] - 2026-12-23

### Added
- Initial release of Craftcha monorepo: `@craftcha/core`, `@craftcha/assets-default`, `@craftcha/server`, `@craftcha/widget`, `apps/server-standalone`, and `apps/playground`.
- 85 built-in crafting-table recipes, 112 original CC0-1.0 pixel icons, runtime `.zip`/`.jar` resource pack loader, deterministic conservation FSM replay, behavioral risk scoring, AES-256-GCM stateless challenge envelopes, and GitHub Pages Playground.
