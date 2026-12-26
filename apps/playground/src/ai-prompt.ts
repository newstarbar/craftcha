import type { Difficulty, HintMode } from '@craftcha/core';
import type { PlaygroundLocale } from './i18n.js';

export type AiPromptPreset = 'auto' | 'standalone' | 'sdk';
export type WidgetTheme = 'light' | 'dark' | 'auto';

export interface AiPromptOptions {
  readonly locale: PlaygroundLocale;
  readonly preset: AiPromptPreset;
  readonly endpoint?: string;
  readonly difficulty: Difficulty;
  readonly hintMode: HintMode;
  readonly theme: WidgetTheme;
  readonly widgetLocale?: PlaygroundLocale;
}

const DEFAULT_ENDPOINT = 'https://captcha.example.com';
const DEFAULT_SDK_ENDPOINT = '/api/craftcha';

function sanitizeEndpoint(raw: string | undefined, preset: AiPromptPreset): string {
  const trimmed = raw?.trim().replace(/[\r\n"`]+/g, '') ?? '';
  if (trimmed) return trimmed;
  return preset === 'sdk' ? DEFAULT_SDK_ENDPOINT : DEFAULT_ENDPOINT;
}

function buildEnglishPrompt(opts: AiPromptOptions): string {
  const endpoint = sanitizeEndpoint(opts.endpoint, opts.preset);
  const widgetLocale = opts.widgetLocale ?? opts.locale;

  const backendBlock =
    opts.preset === 'standalone'
      ? [
          '- Deploy `apps/server-standalone` from `https://github.com/newstarbar/craftcha` (start from `apps/server-standalone/.env.example`, Docker Compose / Node.js >= 18), exposing `GET /health`, `POST /v1/captcha/challenge`, `POST /v1/captcha/verify`, and `POST /v1/captcha/siteverify`.',
          `- Configure production env vars: \`NODE_ENV=production\`, \`CRAFTCHA_SECRET\` (32+ random chars), \`CRAFTCHA_DIFFICULTY=${opts.difficulty}\`, \`CRAFTCHA_HINT_MODE=${opts.hintMode}\`, \`CRAFTCHA_MODE\` (\`stateful\`, or \`stateless\` with a separate 32-byte unpadded \`base64url\` \`CRAFTCHA_CHALLENGE_KEY\`), \`CRAFTCHA_CORS_ORIGIN\` (exact frontend origin(s), never \`*\`), \`CRAFTCHA_TRUSTED_PROXIES\` (exact reverse-proxy IPs overwriting \`X-Forwarded-For\` with a single IP, if behind a proxy), and \`CRAFTCHA_DEBUG=false\`.`,
        ]
      : opts.preset === 'sdk'
        ? [
            `- Embed \`@craftcha/server\` directly in the Node.js / TypeScript / Edge backend: instantiate \`new CraftchaService({ secret: process.env.CRAFTCHA_SECRET!, mode: 'stateful', difficulty: '${opts.difficulty}', hintMode: '${opts.hintMode}', allowClientTuning: false, debug: false, cache })\` and mount with the matching adapter:`,
            "  - Next.js App Router / Cloudflare Workers / Bun / Deno / Remix / SvelteKit: `createCraftchaFetchHandler(service, { basePath: '/api/craftcha', peerAddress })`.",
            '  - Express / Connect / Node.js `http`: `createCraftchaNodeHandler(service)`.',
            "  - Hono: `createCraftchaRoutes(service, { basePath: '/api/craftcha', corsOrigin, peerAddress })`.",
            '- For multi-instance production, pass `new RedisCacheAdapter(redisClient)` (requires Redis 6.2+ atomic `GETDEL` + `SET NX PX`) and shared/edge rate limiting. If using `mode: \'stateless\'`, also supply an independent 32-byte unpadded `base64url` `challengeKey`.',
          ]
        : [
            '- Pick the best verification backend for this repo:',
            `  - Non-Node backends (Python, Go, Java, Rust, PHP, Ruby) or microservices: deploy \`apps/server-standalone\` via Docker Compose (start from \`apps/server-standalone/.env.example\`, setting \`CRAFTCHA_DIFFICULTY=${opts.difficulty}\` and \`CRAFTCHA_HINT_MODE=${opts.hintMode}\`).`,
            `  - Node.js / TypeScript / Edge backends: embed \`@craftcha/server\` (\`CraftchaService\` with \`difficulty: '${opts.difficulty}'\`, \`hintMode: '${opts.hintMode}'\`, \`allowClientTuning: false\`, \`debug: false\`) using \`createCraftchaFetchHandler\` (Next.js / Workers / Bun / Deno), \`createCraftchaNodeHandler\` (Express / Node \`http\`), or \`createCraftchaRoutes\` (Hono). Use \`RedisCacheAdapter\` (Redis 6.2+ atomic \`GETDEL\` + \`SET NX PX\`) for multi-instance production.`,
          ];

  return [
    'Integrate Craftcha (open-source Minecraft-style multi-step crafting table CAPTCHA plugin, repo: https://github.com/newstarbar/craftcha) into this project end-to-end.',
    '',
    '## 1. Inspect This Project First',
    '- Detect the frontend framework (plain HTML, React/Next.js, Vue/Nuxt, Svelte, Angular), backend runtime/framework, package manager, and the form(s) or API route(s) that need bot protection (e.g. login, signup, comment, contact). If it is unclear which endpoint(s) to protect, ask me briefly before editing.',
    '- Check whether `@craftcha/widget` and `@craftcha/server` are available from the configured npm/CDN registry; if not published yet or offline, build/install from `https://github.com/newstarbar/craftcha` (reference `docs/getting-started.md`, `docs/widget-api.md`, `docs/server-sdk.md`, and `examples/`) rather than guessing package names.',
    '',
    '## 2. Frontend Widget (`<craftcha-widget>`)',
    '- Plain HTML (no bundler): load `<script src="https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js" defer></script>` (or ESM `craftcha-widget.esm.js`).',
    '- Bundler apps (React / Next.js / Vue / Svelte / Vite): install `@craftcha/widget`, import `@craftcha/widget` (auto-registers `<craftcha-widget>`) and `@craftcha/widget/jsx` (TypeScript JSX definitions), or use side-effect-free `@craftcha/widget/element` in SSR frameworks and mount client-side only (`\'use client\'` / dynamic import / `<ClientOnly>`). For Vue, mark `craftcha-widget` in `isCustomElement`; for React, bind custom DOM events via `ref` (`addEventListener`).',
    `- Embed \`<craftcha-widget>\` inside the protected form with: \`endpoint="${endpoint}"\` (read from an env var such as \`VITE_CRAFTCHA_ENDPOINT\` / \`NEXT_PUBLIC_CRAFTCHA_ENDPOINT\`), \`mode="remote"\`, \`difficulty="${opts.difficulty}"\`, \`hint-mode="${opts.hintMode}"\`, \`theme="${opts.theme}"\`, \`locale="${widgetLocale}"\`.`,
    '- Token, lifecycle & CSP handling:',
    '  - Inside a `<form>`, passing automatically injects `<input type="hidden" name="craftcha-response" value="...">` and stays synced with `form.reset()`.',
    '  - For JSON/SPA submissions, read `widget.getResponse()` or `event.detail.passToken` from `craftcha:verified` (or `FormData.get(\'craftcha-response\')`) and send it to the backend.',
    '  - Listen for `craftcha:verified`, `craftcha:escalated`, and `craftcha:error`; guard submission until verified and call `widget.reset()` if the backend rejects the request (tokens are strictly one-time-use).',
    '  - If the site uses a Content-Security-Policy, ensure `img-src \'self\' data:` (for shuffled sprite atlases) and `connect-src \'self\' <endpoint>` are allowed.',
    '',
    '## 3. Verification Service & Backend Redemption (`/v1/captcha/siteverify`)',
    ...backendBlock,
    '- On every protected business endpoint, redeem `craftcha-response` server-side BEFORE executing business logic:',
    '  - JS/TS backends: use zero-dependency `@craftcha/server/client` (`extractCraftchaToken` + `verifyCraftchaToken({ endpoint, secret: process.env.CRAFTCHA_SECRET!, token })`, or `service.siteverify(...)` when embedded).',
    '  - Other languages: `POST <CRAFTCHA_ENDPOINT>/v1/captcha/siteverify` with JSON `{ "secret": process.env.CRAFTCHA_SECRET, "token": craftchaResponse }`.',
    '  - Expect `{ "success": true, "challengeTs": "...", "riskScore": 0-100, "errorCodes": [] }`. Reject with HTTP 400/403 whenever the token is missing or `success !== true`.',
    '',
    '## 4. Security & Licensing Guardrails (Mandatory)',
    '- NEVER expose `CRAFTCHA_SECRET` or `CRAFTCHA_CHALLENGE_KEY` to client bundles, `NEXT_PUBLIC_*` / `VITE_*` vars, or Git commits; put placeholders in `.env.example` only.',
    '- NEVER use `mode="local"` as a security boundary or skip server-side `/v1/captcha/siteverify`.',
    '- NEVER enable wildcard CORS (`*`), `CRAFTCHA_DEBUG=true`, or `allowClientTuning: true` in production.',
    '- NEVER log request bodies, challenge envelopes, `passToken` (`mcc_v2.*`), site secrets, or raw interaction telemetry.',
    '- Keep the default CC0-1.0 procedural icons (`@craftcha/assets-default`) unless I explicitly supply a custom resource pack.',
    '',
    '## 5. Verify & Summarize',
    '- Update `.env.example` with required env vars and include the local secret generation command: `node -e "console.log(require(\'node:crypto\').randomBytes(32).toString(\'base64url\'))"`.',
    '- Run typecheck / build / tests and verify both happy path (craft -> submit -> `siteverify` passes) and failure path (missing/invalid/reused token rejected -> `widget.reset()` reloads a fresh challenge).',
    '- Summarize changed files, new environment variables, and local startup commands.',
  ].join('\n');
}

function buildChinesePrompt(opts: AiPromptOptions): string {
  const endpoint = sanitizeEndpoint(opts.endpoint, opts.preset);
  const widgetLocale = opts.widgetLocale ?? opts.locale;

  const backendBlock =
    opts.preset === 'standalone'
      ? [
          '- 基于 `https://github.com/newstarbar/craftcha` 中的 `apps/server-standalone` 部署独立验证服务（参考 `apps/server-standalone/.env.example`，支持 Docker Compose / Node.js >= 18），暴露 `GET /health`、`POST /v1/captcha/challenge`、`POST /v1/captcha/verify` 与 `POST /v1/captcha/siteverify`。',
          `- 配置生产环境变量：\`NODE_ENV=production\`、\`CRAFTCHA_SECRET\`（32+ 位私有随机密钥）、\`CRAFTCHA_DIFFICULTY=${opts.difficulty}\`、\`CRAFTCHA_HINT_MODE=${opts.hintMode}\`、\`CRAFTCHA_MODE\`（\`stateful\`，或 \`stateless\` 并额外配置独立的 32 字节无填充 \`base64url\` \`CRAFTCHA_CHALLENGE_KEY\`）、\`CRAFTCHA_CORS_ORIGIN\`（精确前端源列表，生产严禁 \`*\`）、\`CRAFTCHA_TRUSTED_PROXIES\`（若经过反代，仅填覆写单值 \`X-Forwarded-For\` 的精确反代 IP），以及 \`CRAFTCHA_DEBUG=false\`。`,
        ]
      : opts.preset === 'sdk'
        ? [
            `- 在当前 Node.js / TypeScript / Edge 后端直接内嵌 \`@craftcha/server\`：初始化 \`new CraftchaService({ secret: process.env.CRAFTCHA_SECRET!, mode: 'stateful', difficulty: '${opts.difficulty}', hintMode: '${opts.hintMode}', allowClientTuning: false, debug: false, cache })\`，并按框架选用对应适配器挂载：`,
            "  - Next.js App Router / Cloudflare Workers / Bun / Deno / Remix / SvelteKit：`createCraftchaFetchHandler(service, { basePath: '/api/craftcha', peerAddress })`。",
            '  - Express / Connect / Node.js `http`：`createCraftchaNodeHandler(service)`。',
            "  - Hono：`createCraftchaRoutes(service, { basePath: '/api/craftcha', corsOrigin, peerAddress })`。",
            '- 多实例生产部署必须传入 `new RedisCacheAdapter(redisClient)`（要求 Redis 6.2+ 原子 `GETDEL` 与 `SET NX PX`）并配合共享/边缘限流；若使用 `mode: \'stateless\'`，还需提供独立的 32 字节无填充 `base64url` `challengeKey`。',
          ]
        : [
            '- 根据当前项目后端栈选择最合适的验证服务架构：',
            `  - 非 Node 后端（Python / Go / Java / Rust / PHP / Ruby）或微服务架构：使用 Docker Compose 部署 \`apps/server-standalone\`（参考 \`apps/server-standalone/.env.example\`，配置 \`CRAFTCHA_DIFFICULTY=${opts.difficulty}\` 与 \`CRAFTCHA_HINT_MODE=${opts.hintMode}\`）。`,
            `  - Node.js / TypeScript / Edge 后端：直接内嵌 \`@craftcha/server\`（\`CraftchaService\` 配置 \`difficulty: '${opts.difficulty}'\`、\`hintMode: '${opts.hintMode}'\`、\`allowClientTuning: false\`、\`debug: false\`），选用 \`createCraftchaFetchHandler\`（Next.js / Workers / Bun / Deno）、\`createCraftchaNodeHandler\`（Express / Node \`http\`）或 \`createCraftchaRoutes\`（Hono）挂载。多实例生产部署使用 \`RedisCacheAdapter\`（Redis 6.2+ 原子 \`GETDEL\` + \`SET NX PX\`）。`,
          ];

  return [
    '请为当前项目端到端接入 Craftcha（开源 Minecraft 风格工作台多步合成人机验证插件，仓库地址：https://github.com/newstarbar/craftcha）。',
    '',
    '## 1. 先检查当前项目',
    '- 自动识别前端框架（原生 HTML、React/Next.js、Vue/Nuxt、Svelte、Angular）、后端运行时/框架、包管理器，以及需要人机防护的表单或接口（如登录、注册、评论、反馈提交）。若无法明确要保护哪些表单/路由，先简要向我确认后再修改代码。',
    '- 检查当前 npm/CDN 源是否可直接获取 `@craftcha/widget` 与 `@craftcha/server`；若尚未发布或处于离线/内网环境，请基于 `https://github.com/newstarbar/craftcha`（参考 `docs/getting-started.md`、`docs/widget-api.md`、`docs/server-sdk.md` 与 `examples/`）构建或安装，不要猜测不存在的包名。',
    '',
    '## 2. 前端接入 `<craftcha-widget>`',
    '- 原生 HTML（无需打包器）：直接通过 CDN 引入 `<script src="https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js" defer></script>`（或 ESM 包 `craftcha-widget.esm.js`）。',
    '- 现代前端工程（React / Next.js / Vue / Svelte / Vite）：安装 `@craftcha/widget`，引入 `@craftcha/widget`（自动注册组件）与 `@craftcha/widget/jsx`（内置 TypeScript JSX 类型）；SSR 框架可使用无副作用入口 `@craftcha/widget/element` 并仅在客户端加载挂载（`\'use client\'` / 动态 import / `<ClientOnly>`）。Vue 需在 `isCustomElement` 放行 `craftcha-widget`；React 需通过 `ref.current.addEventListener` 监听自定义事件。',
    `- 在目标表单中嵌入 \`<craftcha-widget>\`，默认配置：\`endpoint="${endpoint}"\`（建议通过环境变量如 \`VITE_CRAFTCHA_ENDPOINT\` / \`NEXT_PUBLIC_CRAFTCHA_ENDPOINT\` 注入）、\`mode="remote"\`、\`difficulty="${opts.difficulty}"\`、\`hint-mode="${opts.hintMode}"\`、\`theme="${opts.theme}"\`、\`locale="${widgetLocale}"\`。`,
    '- 凭证、生命周期与 CSP 处理：',
    '  - 放在 `<form>` 内时，验证通过会自动注入 `<input type="hidden" name="craftcha-response" value="...">`，并自动同步 `form.reset()`。',
    '  - 若使用 JSON/SPA 接口提交，可调用 `widget.getResponse()`、监听 `craftcha:verified` 获取 `event.detail.passToken`，或从 `FormData` 读取 `craftcha-response` 提交给后端。',
    '  - 监听 `craftcha:verified`、`craftcha:escalated` 与 `craftcha:error`；未通过前禁止提交或给出提示，后端返回失败时调用 `widget.reset()` 刷新题目（通行凭证严格一次性有效）。',
    '  - 若站点启用了 Content-Security-Policy，需确保放行 `img-src \'self\' data:`（随机精灵图）与 `connect-src \'self\' <endpoint>`。',
    '',
    '## 3. 验证服务与业务后端核销（`/v1/captcha/siteverify`）',
    ...backendBlock,
    '- 在每个受保护的业务接口执行核心逻辑之前，必须先在业务后端完成核销：',
    '  - JS/TS 后端：优先使用零运行时依赖的 `@craftcha/server/client`（`extractCraftchaToken` + `verifyCraftchaToken({ endpoint, secret: process.env.CRAFTCHA_SECRET!, token })`，内嵌 SDK 也可直接调用 `service.siteverify(...)`）。',
    '  - 其他语言后端：向 `POST <CRAFTCHA_ENDPOINT>/v1/captcha/siteverify` 发送 JSON：`{ "secret": process.env.CRAFTCHA_SECRET, "token": craftchaResponse }`。',
    '  - 预期响应 `{ "success": true, "challengeTs": "...", "riskScore": 0-100, "errorCodes": [] }`；若缺失 token 或 `success !== true`，立即返回 HTTP 400/403 拒绝请求。',
    '',
    '## 4. 安全与合规红线（必须遵守）',
    '- 严禁将 `CRAFTCHA_SECRET` 或 `CRAFTCHA_CHALLENGE_KEY` 暴露到前端代码、`NEXT_PUBLIC_*` / `VITE_*` 环境变量或 Git 提交中；仅在 `.env.example` 写占位符。',
    '- 严禁将 `mode="local"` 用作生产安全边界，也严禁跳过业务后端的 `/v1/captcha/siteverify` 核销。',
    '- 生产环境严禁配置通配符 CORS（`*`），严禁开启 `CRAFTCHA_DEBUG=true` 或 `allowClientTuning: true`。',
    '- 严禁在日志中打印请求体、挑战信封、`passToken`（`mcc_v2.*`）、站点密钥或原始交互遥测轨迹。',
    '- 默认使用 CC0-1.0 原创程序化图标（`@craftcha/assets-default`），除非我明确提供自定义材质包，切勿内置专有版权素材。',
    '',
    '## 5. 本地校验与交付说明',
    '- 更新 `.env.example` 列出新增环境变量，并附上本地生成随机密钥的命令：`node -e "console.log(require(\'node:crypto\').randomBytes(32).toString(\'base64url\'))"`。',
    '- 运行项目类型检查 / 构建 / 测试，验证正常流程（完成合成 -> 提交 -> `siteverify` 通过）与异常流程（缺失/无效/重复 token 被拒绝 -> `widget.reset()` 自动刷新新题）。',
    '- 最后简明总结改动文件、新增环境变量与本地启动验证步骤。',
  ].join('\n');
}

export function buildAiIntegrationPrompt(options: AiPromptOptions): string {
  return options.locale === 'zh' ? buildChinesePrompt(options) : buildEnglishPrompt(options);
}
