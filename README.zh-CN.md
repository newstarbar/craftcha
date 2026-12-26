<a id="readme-top"></a>

<div align="center">

<a href="https://newstarbar.github.io/craftcha/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-zh-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-zh-light.svg" />
    <img alt="Craftcha — 开源 Minecraft 风格工作台多步合成人机验证插件" src="./assets/banner-zh-dark.svg" width="100%" />
  </picture>
</a>

<br />
<br />

<p>
  <a href="https://newstarbar.github.io/craftcha/">
    <img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%8E%A9-Live%20Playground-16a34a?style=flat-square&logo=githubpages&logoColor=white" alt="在线试玩 Playground" />
  </a>
  <a href="https://github.com/newstarbar/craftcha/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/newstarbar/craftcha/ci.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=CI" alt="CI 状态" />
  </a>
  <a href="https://github.com/newstarbar/craftcha/actions/workflows/deploy-playground.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/newstarbar/craftcha/deploy-playground.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=Pages%20Deploy" alt="GitHub Pages 部署状态" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2563eb?style=flat-square" alt="MIT 开源协议" />
  </a>
  <a href="./packages/assets-default">
    <img src="https://img.shields.io/badge/%E9%BB%98%E8%AE%A4%E5%9B%BE%E6%A0%87-CC0--1.0-b45309?style=flat-square" alt="CC0-1.0 原创图标" />
  </a>
  <img src="https://img.shields.io/badge/TypeScript-%E7%BA%AF%20TS%20%C2%B7%20%E9%9B%B6%20C%2B%2B-1f2937?style=flat-square&logo=typescript&logoColor=3178c6" alt="纯 TypeScript 零 C++ 依赖" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 18" />
  <a href="https://github.com/newstarbar/craftcha/stargazers">
    <img src="https://img.shields.io/github/stars/newstarbar/craftcha?style=flat-square&logo=github&color=1f2937" alt="GitHub Stars" />
  </a>
</p>

<h3>面向现代 Web 的开源 Minecraft 风格工作台多步合成人机验证插件</h3>

<p>
  开箱即用的 Web Component &amp; CDN 独立包（~18.5 kB gzip）· 多框架后端 SDK · 纯 TypeScript 零 C++ 编译依赖<br />
  服务端确定性状态机重放 · 会话级随机洗牌精灵图 · 按输入通道隔离的行为轨迹风控
</p>

<p>
  <a href="./README.md">English</a> · <strong>简体中文</strong>
  &nbsp;&nbsp;|&nbsp;&nbsp;
  <a href="https://newstarbar.github.io/craftcha/">在线试玩</a> ·
  <a href="#ai-agent-一键接入">AI 一键接入</a> ·
  <a href="./docs/getting-started.md">快速接入</a> ·
  <a href="./docs/widget-api.md">组件 API</a> ·
  <a href="./docs/server-sdk.md">服务端 SDK</a> ·
  <a href="./docs/api-reference.md">HTTP / OpenAPI</a> ·
  <a href="./examples/README.md">集成示例</a> ·
  <a href="./docs/security.md">生产安全</a>
</p>

</div>

---

### AI Agent 一句话接入

直接复制下面这一句话发给 **Cursor**、**Claude Code**、**Codex**、**Antigravity** 或 **Windsurf**，即可为当前项目端到端接入 Craftcha（[完整离线规范版 Prompt ↓](#ai-agent-一键接入) · [在线 Playground 定制](https://newstarbar.github.io/craftcha/#ai-agent-integration)）：

```text
请参考 Craftcha（https://github.com/newstarbar/craftcha）的 docs/getting-started.md 与 docs/security.md，为当前项目端到端接入 Craftcha：自动识别前后端技术栈，在受保护表单中嵌入 <craftcha-widget>，配置验证服务与服务端 /v1/captcha/siteverify 核销，并严禁将 CRAFTCHA_SECRET 暴露到前端。
```

---

## 在线试玩 Playground

> [!TIP]
> **打开浏览器即可直接体验，无需启动后端：** [**newstarbar.github.io/craftcha**](https://newstarbar.github.io/craftcha/)
>
> 完整体验 PC 端 1:1 工作台合成手感，自由切换 **经典浅色 / 黑曜石深色 / 跟随系统（Auto）** 主题，实时检视 **行为风控遥测**、**指针轨迹画布** 与 **随机洗牌精灵图**，一键复制 `<craftcha-widget>` CDN / npm / 后端核销接入代码或按当前配置生成的 **AI Agent 一键接入 Prompt**，或拖入本地 Minecraft `.zip` 材质包 / 客户端 `.jar` 实时换肤。

<div align="center">
  <a href="https://newstarbar.github.io/craftcha/">
    <img src="./assets/playground-preview.png" alt="Craftcha 在线试玩 Playground：展示多步铁镐合成界面、实时指针轨迹、随机洗牌精灵图与操作流检查器" width="100%" />
  </a>
  <br />
  <sub>在线演示台默认使用本地引擎与精选社区混合材质（<a href="./apps/playground/public/community-texture-credits.html">CC BY-SA 4.0 署名信息</a>），支持在页面中一键切换回 SDK 默认的 CC0-1.0 程序化图标。</sub>
</div>

### 主题与交互模式

`<craftcha-widget>` 作为零框架依赖的标准 Shadow DOM Web Component，内置 **经典浅色（Classic Light）**、**黑曜石深色（Obsidian Dark）** 与 **跟随系统（System Auto）** 主题，支持 CSS `::part()` 外部定制、`@media (prefers-reduced-motion: reduce)` 减动效、桌面端/触屏自适应与完整键盘无障碍操作。

<div align="center">
  <img src="./assets/widget-themes.png" alt="Craftcha 经典浅色与黑曜石深色主题并排对比，展示实时合成输出预览" width="100%" />
</div>

<details>
<summary><strong>交互操作与无障碍支持一览（PC 1:1 · 触屏 · 键盘）</strong></summary>

| 输入方式 | 操作 | 行为说明 |
| :--- | :--- | :--- |
| **PC 键鼠（1:1 原版手感）** | `左键点击` | 拾取整组 / 放下整组 / 与槽位物品交换 |
| **PC 键鼠（1:1 原版手感）** | `左键拖拽` | 将手持物品均匀分配至划过的多个槽位（`SPLIT_DRAG`） |
| **PC 键鼠（1:1 原版手感）** | `右键点击` | 拆分一半数量 / 每次单放 1 个物品 |
| **PC 键鼠（1:1 原版手感）** | `右键拖拽` | 向划过的每个槽位依次放置 1 个物品（`SPLIT_DRAG`） |
| **PC 键鼠（1:1 原版手感）** | `双击左键` | 将合成格与物品栏中的同类物品收拢至光标 |
| **PC 键鼠（1:1 原版手感）** | `Shift + 点击` | 合成格与物品栏间快速转移 / 一键批量合成全部 |
| **PC 快捷按键** | `1`–`9` / `Esc` | 将悬停槽位与快捷栏 `1–9` 交换 / 放回手持物品 |
| **移动端触屏** | `轻触点击` | 点选物品栏素材，再点击网格放置（支持“1个 / 全部”切换）；空手点网格收回 |
| **键盘与辅助技术** | `Tab` / `Enter` / `Space` | 完整焦点导航与槽位激活，无需依赖鼠标坐标轨迹 |

</details>

---

## 核心特性

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>趣味多步合成验证体验</h4>
      告别枯燥重复的红绿灯九宫格，以玩家熟悉的 1–5 步工作台合成链（如 <code>橡木原木 → 橡木木板 → 木棍 + 铁锭 → 铁镐</code>）完成验证；内置 85 条经典配方与 112 种物品，支持难度与干扰物动态配置。
    </td>
    <td width="50%" valign="top">
      <h4>前端零配方真值暴露</h4>
      每次出题随机生成会话级不透明 <code>itemToken</code>（如 <code>t_9a3f</code>）并拼接随机洗牌的 PNG 精灵图。前端仅凭本局加盐 <code>SHA-256</code> 的 <code>previewMap</code> 完成本地合成预览；远程模式下配方库永不下发至浏览器，且独立浏览器产物零真实物品 ID 泄露。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>服务端确定性状态机重放</h4>
      <code>POST /v1/captcha/verify</code> 在服务端独立重放全部 <code>MOVE</code>、<code>SWAP</code>、<code>SPLIT_DRAG</code>、<code>CRAFT_TAKE</code> 与 <code>RETURN</code> 指令，严格校验物品守恒与堆叠上限，杜绝刷物品与协议伪造。
    </td>
    <td width="50%" valign="top">
      <h4>原创 CC0-1.0 素材与材质包加载</h4>
      <code>@craftcha/assets-default</code> 自带 112 个完全原创、以 <strong>CC0-1.0</strong> 协议发布的程序化 16×16 像素图标，同时提供纯 JS 的 Minecraft <code>.zip</code> / <code>.jar</code> 材质包解析器，按需在运行时替换贴图。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>专业第三方插件级接入体验</h4>
      支持单行 CDN <code>&lt;script&gt;</code> 引入（IIFE / ESM）或 npm + JSX 类型声明，内置 <code>theme="auto"</code>、CSS <code>::part()</code> 定制，以及 <code>&lt;form&gt;</code> 隐藏字段与 <code>form.reset()</code> 自动同步。
    </td>
    <td width="50%" valign="top">
      <h4>全后端框架适配 · 零原生 C++</h4>
      提供零运行时依赖的 <code>@craftcha/server/client</code> 核销客户端，内置 Hono、Web Fetch（Next.js / Cloudflare Workers / Bun / Deno）、Node.js <code>http</code> / Express 适配器及 Docker 独立服务。
    </td>
  </tr>
</table>

### 方案对比

| 维度 | Craftcha | 传统九宫格图片验证码 | 无感行为评分验证码 |
| :--- | :---: | :---: | :---: |
| **用户交互体验** | 趣味 1–5 步工作台合成交互 | 机械枯燥的挑图点选 | 无感但策略黑盒 |
| **开源可自部署** | 支持（MIT） | 极少 | 极少 |
| **零 C++ / 原生画布依赖** | 支持（`fflate` + Web Crypto） | — | — |
| **前端题面信息隔离** | 会话级不透明 Token + 洗牌精灵图 | 静态图片 URL / 明文题面 | 依赖前端脚本混淆 |
| **服务端校验模型** | 物品守恒 FSM 重放 + 分通道风控 | 仅比对答案下标 | 仅启发式评分 |
| **无障碍与多端支持** | 键鼠 1:1、触屏、键盘（`Tab`/`Enter`）、减动效 | 通常仅提供语音降级 | 依赖特定浏览器环境 |

---

## 系统架构

```mermaid
flowchart LR
  subgraph Client["前端 · <craftcha-widget> (Shadow DOM)"]
    UI["3x3 合成网格 + 9 格物品栏"]
    PM["加盐 SHA-256 previewMap"]
    TEL["增量轨迹遥测 + 交互激活证据"]
    UI --> PM
    UI --> TEL
  end

  subgraph Server["@craftcha/server · 6 层可插拔架构"]
    IC["Interceptor · IP 滑动窗口频控"]
    GEN["Generator · 配方 DAG + 不透明 Token"]
    RES["Resource · CC0 / .zip 材质 -> 洗牌精灵图"]
    VAL["Validator · 守恒 FSM 重放 + 行为风控引擎"]
    CACHE["Cache · Memory / AEAD + 防重放 / Redis"]
    APP["CraftchaService + Hono / Fetch / Node 适配器"]
    APP --> IC
    APP --> GEN --> RES
    APP --> VAL
    APP --> CACHE
  end

  Client -- "1. POST /v1/captcha/challenge" --> APP
  Client -- "2. POST /v1/captcha/verify" --> APP
  Backend["业务后端\n(@craftcha/server/client)"] -- "3. POST /v1/captcha/siteverify" --> APP
```

### 验证全流程

1. **签发挑战（`POST /v1/captcha/challenge`）** — 按服务端配置的难度与提示策略基于配方依赖图（DAG）生成可解多步题目，分配随机 `itemToken` 并编码会话级洗牌 PNG 精灵图，返回挑战数据与加盐 `previewMap`。
2. **合成与重放校验（`POST /v1/captcha/verify`）** — 服务端重放客户端操作流，校验交互激活证据与对应输入通道的行为风控信号；通过则签发一次性 256-bit 不透明通行凭证（`mcc_v2.*`），中风险则触发一次自动加难，高风险直接拒绝。
3. **业务后端二次核销（`POST /v1/captcha/siteverify`）** — 业务后端携带私有 `CRAFTCHA_SECRET` 核验并原子化消费表单提交的 `craftcha-response`。

### 纵深防御设计

| 防护层 | 核心机制 |
| :--- | :--- |
| **挑战绑定** | 有状态模式签发 128-bit 随机挑战 ID；无状态模式使用 Web Crypto `AES-256-GCM` 密文信封（`CRAFTCHA_CHALLENGE_KEY`）配合原子化已消费 ID 追踪。 |
| **前端零真值** | 远程模式下真实物品 ID 与配方库仅驻留服务端；独立的静态 Playground 在浏览器内运行本地引擎，仅作交互演示，**不是安全信任边界**。 |
| **状态机守恒** | 每一步 `MOVE`、`SWAP`、`SPLIT_DRAG`、`CRAFT_TAKE` 与 `RETURN` 均对照初始库存与堆叠上限（`<= 64`）严格重放。 |
| **一次性原子核销** | `passToken` 为 256-bit 随机不透明引用，通过 Redis 6.2+ 原子 `GETDEL`（或宿主机等效单次 Lua 脚本）或单机开发内存原子消费，杜绝重放。 |
| **接口边界加固** | 限制 `512 KB` 请求体大小、强制 `Cache-Control: no-store`、严格 Schema/范围校验、面向公网的非诊断式错误码，以及生产环境精确 CORS 源校验。 |

---

## AI Agent 一键接入

需要**完整自包含规范版 Prompt**（即使 AI 助手无法访问外网文档也能严格按协议接入）？点击下方代码块右上角的复制按钮，直接粘贴到目标项目对话中即可：

```text
请为当前项目端到端接入 Craftcha（开源 Minecraft 风格工作台多步合成人机验证插件，仓库地址：https://github.com/newstarbar/craftcha）。

## 1. 先检查当前项目
- 自动识别前端框架（原生 HTML、React/Next.js、Vue/Nuxt、Svelte、Angular）、后端运行时/框架、包管理器，以及需要人机防护的表单或接口（如登录、注册、评论、反馈提交）。若无法明确要保护哪些表单/路由，先简要向我确认后再修改代码。
- 检查当前 npm/CDN 源是否可直接获取 `@craftcha/widget` 与 `@craftcha/server`；若尚未发布或处于离线/内网环境，请基于 `https://github.com/newstarbar/craftcha`（参考 `docs/getting-started.md`、`docs/widget-api.md`、`docs/server-sdk.md` 与 `examples/`）构建或安装，不要猜测不存在的包名。

## 2. 前端接入 `<craftcha-widget>`
- 原生 HTML（无需打包器）：直接通过 CDN 引入 `<script src="https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js" defer></script>`（或 ESM 包 `craftcha-widget.esm.js`）。
- 现代前端工程（React / Next.js / Vue / Svelte / Vite）：安装 `@craftcha/widget`，引入 `@craftcha/widget`（自动注册组件）与 `@craftcha/widget/jsx`（内置 TypeScript JSX 类型）；SSR 框架可使用无副作用入口 `@craftcha/widget/element` 并仅在客户端加载挂载（`'use client'` / 动态 import / `<ClientOnly>`）。Vue 需在 `isCustomElement` 放行 `craftcha-widget`；React 需通过 `ref.current.addEventListener` 监听自定义事件。
- 在目标表单中嵌入 `<craftcha-widget>`，默认配置：`endpoint="https://captcha.example.com"`（建议通过环境变量如 `VITE_CRAFTCHA_ENDPOINT` / `NEXT_PUBLIC_CRAFTCHA_ENDPOINT` 注入）、`mode="remote"`、`difficulty="medium"`、`hint-mode="name"`、`theme="auto"`、`locale="zh"`。
- 凭证、生命周期与 CSP 处理：
  - 放在 `<form>` 内时，验证通过会自动注入 `<input type="hidden" name="craftcha-response" value="...">`，并自动同步 `form.reset()`。
  - 若使用 JSON/SPA 接口提交，可调用 `widget.getResponse()`、监听 `craftcha:verified` 获取 `event.detail.passToken`，或从 `FormData` 读取 `craftcha-response` 提交给后端。
  - 监听 `craftcha:verified`、`craftcha:escalated` 与 `craftcha:error`；未通过前禁止提交或给出提示，后端返回失败时调用 `widget.reset()` 刷新题目（通行凭证严格一次性有效）。
  - 若站点启用了 Content-Security-Policy，需确保放行 `img-src 'self' data:`（随机精灵图）与 `connect-src 'self' <endpoint>`。

## 3. 验证服务与业务后端核销（`/v1/captcha/siteverify`）
- 根据当前项目后端栈选择最合适的验证服务架构：
  - 非 Node 后端（Python / Go / Java / Rust / PHP / Ruby）或微服务架构：使用 Docker Compose 部署 `apps/server-standalone`（参考 `apps/server-standalone/.env.example`，配置 `CRAFTCHA_DIFFICULTY=medium` 与 `CRAFTCHA_HINT_MODE=name`）。
  - Node.js / TypeScript / Edge 后端：直接内嵌 `@craftcha/server`（`CraftchaService` 配置 `difficulty: 'medium'`、`hintMode: 'name'`、`allowClientTuning: false`、`debug: false`），选用 `createCraftchaFetchHandler`（Next.js / Workers / Bun / Deno）、`createCraftchaNodeHandler`（Express / Node `http`）或 `createCraftchaRoutes`（Hono）挂载。多实例生产部署使用 `RedisCacheAdapter`（Redis 6.2+ 原子 `GETDEL` + `SET NX PX`）。
- 在每个受保护的业务接口执行核心逻辑之前，必须先在业务后端完成核销：
  - JS/TS 后端：优先使用零运行时依赖的 `@craftcha/server/client`（`extractCraftchaToken` + `verifyCraftchaToken({ endpoint, secret: process.env.CRAFTCHA_SECRET!, token })`，内嵌 SDK 也可直接调用 `service.siteverify(...)`）。
  - 其他语言后端：向 `POST <CRAFTCHA_ENDPOINT>/v1/captcha/siteverify` 发送 JSON：`{ "secret": process.env.CRAFTCHA_SECRET, "token": craftchaResponse }`。
  - 预期响应 `{ "success": true, "challengeTs": "...", "riskScore": 0-100, "errorCodes": [] }`；若缺失 token 或 `success !== true`，立即返回 HTTP 400/403 拒绝请求。

## 4. 安全与合规红线（必须遵守）
- 严禁将 `CRAFTCHA_SECRET` 或 `CRAFTCHA_CHALLENGE_KEY` 暴露到前端代码、`NEXT_PUBLIC_*` / `VITE_*` 环境变量或 Git 提交中；仅在 `.env.example` 写占位符。
- 严禁将 `mode="local"` 用作生产安全边界，也严禁跳过业务后端的 `/v1/captcha/siteverify` 核销。
- 生产环境严禁配置通配符 CORS（`*`），严禁开启 `CRAFTCHA_DEBUG=true` 或 `allowClientTuning: true`。
- 严禁在日志中打印请求体、挑战信封、`passToken`（`mcc_v2.*`）、站点密钥或原始交互遥测轨迹。
- 默认使用 CC0-1.0 原创程序化图标（`@craftcha/assets-default`），除非我明确提供自定义材质包，切勿内置专有版权素材。

## 5. 本地校验与交付说明
- 更新 `.env.example` 列出新增环境变量，并附上本地生成随机密钥的命令：`node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`。
- 运行项目类型检查 / 构建 / 测试，验证正常流程（完成合成 -> 提交 -> `siteverify` 通过）与异常流程（缺失/无效/重复 token 被拒绝 -> `widget.reset()` 自动刷新新题）。
- 最后简明总结改动文件、新增环境变量与本地启动验证步骤。
```

> [!TIP]
> 需要按指定 `theme`、`difficulty`、`hint-mode`、`locale` 或后端模式（**自动识别** · **Docker 独立服务** · **Node.js SDK**）定制提示词？前往 [**在线 Playground AI 接入生成器**](https://newstarbar.github.io/craftcha/#ai-agent-integration) 实时调节并一键复制。

---

## 快速开始

### 1. 前端嵌入 `<craftcha-widget>`

#### 原生 HTML / CDN 直接引入（无需打包工具）

```html
<script src="https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js" defer></script>

<form action="/api/login" method="POST">
  <input name="username" required />
  <craftcha-widget
    endpoint="https://captcha.example.com"
    theme="auto"
    locale="zh"
  ></craftcha-widget>
  <button type="submit">登录</button>
</form>
```

#### React / TypeScript（npm / 打包工具）

```bash
pnpm add @craftcha/widget
```

```tsx
import '@craftcha/widget';
import '@craftcha/widget/jsx'; // 为 <craftcha-widget> 注入 TypeScript JSX 类型

export function LoginForm() {
  return (
    <form method="POST" action="/api/login">
      <input name="email" type="email" required />
      <craftcha-widget endpoint="/api/craftcha" theme="auto" locale="zh" />
      <button type="submit">继续</button>
    </form>
  );
}
```

### 2. 业务后端核销凭证

#### 方式 A — 零运行时依赖客户端（`@craftcha/server/client`）

```ts
import { extractCraftchaToken, verifyCraftchaToken } from '@craftcha/server/client';

const result = await verifyCraftchaToken({
  endpoint: process.env.CRAFTCHA_ENDPOINT!,
  secret: process.env.CRAFTCHA_SECRET!,
  token: extractCraftchaToken(formData),
});
// { success: true, challengeTs: "2026-12-25T12:00:00.000Z", riskScore: 8, errorCodes: [] }
if (!result.success) {
  throw new Error(`人机验证失败: ${result.errorCodes.join(', ')}`);
}
```

#### 方式 B — 原生 HTTP 调用 `/v1/captcha/siteverify`（任意后端语言）

```bash
curl -X POST https://captcha.example.com/v1/captcha/siteverify \
  -H "Content-Type: application/json" \
  -d '{"secret":"YOUR_CRAFTCHA_SECRET","token":"mcc_v2...."}'
```

### 3. 内嵌或独立部署验证服务

#### 方式 A — 内嵌 `@craftcha/server`（Next.js / Cloudflare Workers / Express / Node / Hono）

```ts
import {
  CraftchaService,
  RedisCacheAdapter,
  createCraftchaFetchHandler,
  createCraftchaNodeHandler,
  createCraftchaRoutes,
} from '@craftcha/server';

const service = new CraftchaService({
  secret: process.env.CRAFTCHA_SECRET!,              // 32+ 位私有随机密钥
  mode: 'stateless',                                 // 'stateful' | 'stateless'
  challengeKey: process.env.CRAFTCHA_CHALLENGE_KEY!, // 独立的 32 字节 base64url 密钥
  difficulty: 'medium',
  hintMode: 'name',
  cache: new RedisCacheAdapter(redisClient),         // 需支持原子 GETDEL 与 SET NX PX
});

// Next.js App Router、Cloudflare Workers、Bun、Deno、Remix、SvelteKit
export const fetchHandler = createCraftchaFetchHandler(service, { basePath: '/api/craftcha' });

// Express / Connect / Node.js http
export const nodeHandler = createCraftchaNodeHandler(service);

// Hono
export const honoApp = createCraftchaRoutes(service, { basePath: '/api/craftcha' });
```

#### 方式 B — Docker 独立服务一键部署

```bash
cd apps/server-standalone
cp .env.example .env
# 在 .env 中填入 32 字节随机 CRAFTCHA_SECRET 与精确 CRAFTCHA_CORS_ORIGIN
docker compose up --build -d
```

---

## 文档与集成示例

| 文档 | 说明 |
| :--- | :--- |
| [**快速接入指南**](./docs/getting-started.md) | 5 分钟完成前后端端到端集成（CDN / npm / Docker） |
| [**组件 API 参考**](./docs/widget-api.md) | HTML 属性、JS 属性/方法、事件、CSS `::part()` 主题、CSP 与无障碍支持 |
| [**服务端 SDK 指南**](./docs/server-sdk.md) | `@craftcha/server/client`、多框架适配器、Redis 6.2+ `GETDEL`、拦截器与材质包 |
| [**HTTP API 与 OpenAPI 3.1**](./docs/api-reference.md) | 完整 REST 协议文档与 [`docs/openapi.yaml`](./docs/openapi.yaml) 规范 |
| [**系统架构说明**](./docs/architecture.md) | Monorepo 依赖图、6 层后端设计与前端零真值预览协议 |
| [**生产安全指南**](./docs/security.md) | 生产安全配置基线、防重放要求与防护边界 |
| [**集成示例代码**](./examples/README.md) | Vanilla HTML（CDN）、Node/Express、Next.js App Router 与 React 模板 |

---

## Monorepo 模块

项目采用模块化 pnpm Monorepo 结构，将核心状态机引擎、原创像素素材、后端 SDK、前端 Web Component 与可部署应用清晰解耦。

| 模块 | 版本 | 协议 | 路径 | 职责说明 |
| :--- | :---: | :---: | :--- | :--- |
| **`@craftcha/widget`** | `0.1.0` | MIT | [`packages/widget`](./packages/widget) | 零框架依赖 `<craftcha-widget>` Web Component、JSX 类型、CSS `::part()` 钩子与独立 IIFE/ESM 浏览器包 |
| **`@craftcha/server`** | `0.1.0` | MIT | [`packages/server`](./packages/server) | 6 层后端 SDK、Hono/Fetch/Node-Express 适配器、AEAD 信封、Redis 适配器与零依赖 `@craftcha/server/client` |
| **`@craftcha/core`** | `0.1.0` | MIT | [`packages/core`](./packages/core) | 零依赖纯 TS 引擎：85 条配方、112 种物品元数据、DAG 出题器、求解器、物品守恒 FSM 与可配置风控评分器 |
| **`@craftcha/assets-default`** | `0.1.0` | CC0-1.0 | [`packages/assets-default`](./packages/assets-default) | 112 个原创 CC0-1.0 程序化 16×16 像素图标、纯 JS PNG 编解码（`fflate`）及 `.zip`/`.jar` 材质包加载器 |
| **`@craftcha/server-standalone`** | `0.1.0` | MIT | [`apps/server-standalone`](./apps/server-standalone) | 开箱即用的独立 HTTP 验证服务，内置生产安全检查、健康检查、`Dockerfile`、`docker-compose.yml` 与 `.env.example` |
| **`@craftcha/playground`** | `0.1.0` | MIT* | [`apps/playground`](./apps/playground) | 纯前端可部署的交互式演示台：内置本地引擎、开发者风控 HUD、代码生成器与 `.zip` 材质包加载 |

<sub>* Playground 源码遵循 MIT 协议；其内置的演示用社区混合材质采用 CC BY-SA 4.0（另含 1 个 CC0-1.0 原创绊线钩图标），详见 <a href="#开源协议与法律声明">开源协议与法律声明</a>。</sub>

<details>
<summary><strong>查看完整仓库目录树</strong></summary>

```text
craftcha/
├── .github/                    # 活跃 CI（Node 18/20/22 + Docker）、Release、Pages、Dependabot 与模板
├── assets/                     # 自适应深浅色 SVG 横幅、Logo 与实时 UI 预览图
├── docs/                       # 快速接入、组件 API、服务端 SDK、OpenAPI 3.1、架构说明与安全部署指南
├── examples/                   # Vanilla HTML（CDN）、Node/Express、Next.js App Router 与 React 模板
├── packages/
│   ├── core/                   # 85 条配方、112 种物品、DAG 出题器、求解器、FSM、风控评分器
│   ├── assets-default/         # 112 个 CC0-1.0 原创图标 + 纯 JS PNG 编解码 + .zip 加载器
│   ├── server/                 # 6 层服务端 SDK、Hono/Fetch/Node 适配器、AEAD 信封与零依赖客户端
│   └── widget/                 # <craftcha-widget> 组件、JSX 类型与独立 IIFE/ESM 浏览器产物
├── apps/
│   ├── server-standalone/      # 独立 Node.js HTTP 验证服务 + Dockerfile + docker-compose.yml + .env.example
│   └── playground/             # 静态交互演示台、行为遥测 HUD 与社区材质署名文件
└── scripts/                    # 发布包完整性校验、清理脚本与可选本地材质获取工具
```

</details>

---

## API 与配置参考

<details>
<summary><strong><code>&lt;craftcha-widget&gt;</code> 属性、方法、事件与样式定制</strong></summary>

#### HTML 属性

| 属性 | 可选值 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `endpoint` | URL 字符串 | — | 验证服务基地址（`remote` 模式必填） |
| `mode` | `remote` \| `local` | `remote` | 远程 HTTP 服务或本地注入的 `CraftchaTransport` |
| `difficulty` | `easy` \| `medium` \| `hard` | `medium` | 请求难度（生产环境下由服务端策略强制覆盖） |
| `hint-mode` | `name` \| `recipe_hint` \| `icon_only` | `name` | 目标展示方式（生产环境下由服务端策略强制覆盖） |
| `theme` | `light` \| `dark` \| `auto` | `light` | 经典浅色 / 黑曜石深色 / 跟随系统深浅色主题 |
| `locale` | `zh` \| `en` | `zh`* | 界面文案与悬停物品提示语言（未显式设为 `en` 时默认中文） |
| `response-name` | 字段名 | `craftcha-response` | 自动注入所属 `<form>` 的隐藏 `<input>` 名称 |
| `auto-load` | `true` \| `false` | `true` | 设为 `false` 时启用点击后按需加载 |
| `target-item` | 可合成物品 ID | — | 指定目标物品，便于本地测试与演示 |

#### 实例属性与方法

- **属性**：`response`、`isVerified`、`status`，以及所有 HTML 属性对应的 JS getter/setter。
- `widget.getResponse(): string | null` — 获取当前已通过验证的一次性 `passToken`，未通过返回 `null`。
- `widget.reset(): Promise<void>` — 清空当前验证状态与表单隐藏字段，并重新拉取题目。
- `widget.reload(): Promise<void>` — 重新拉取题目并清空已填充的隐藏字段凭证。
- `widget.execute(): Promise<void>` — 空闲/错误态触发加载；目标物品已合成时触发校验提交。
- `widget.resetGrid(): Promise<void>` — 将 3×3 合成格中的全部物品退回物品栏。
- `widget.setTransport(transport: CraftchaTransport): void` — 注入自定义或本地传输层实现。
- `widget.getDebugSnapshot(): WidgetDebugSnapshot` — 获取当前题目、交互状态、轨迹遥测与最近校验结果快照。

#### 自定义 DOM 事件（`bubbles: true, composed: true`）

| 事件名 | `detail` 载荷 | 触发时机 |
| :--- | :--- | :--- |
| `craftcha:verified` | `{ passToken, expiresIn, debug? }` | 验证通过并已向表单注入 `craftcha-response` 隐藏字段 |
| `craftcha:escalated` | `{ reason, nextChallenge, debug? }` | 中风险触发一次自动加难并载入新题目 |
| `craftcha:error` | `{ errorCode?, message?, error?, debug? }` | 验证拒绝、题目过期、触发频控或网络请求异常 |
| `craftcha:statechange` | `WidgetDebugSnapshot` | 交互或生命周期状态变化（供本地开发者面板使用） |

#### 样式定制

可通过 `craftcha-widget` 上的 `--cc-*` CSS 自定义属性，或 Shadow DOM `craftcha-widget::part(root | header | target | workbench | grid | slot | output | inventory | footer | status | overlay | button)` 定制外观，详见 [`docs/widget-api.md`](./docs/widget-api.md)。

</details>

<details>
<summary><strong>HTTP 接口规范（<code>@craftcha/server</code>）</strong></summary>

所有 `/v1/*` 接口要求 `Content-Type: application/json`（`/challenge` 允许空请求体），强制 `512 KB` 请求体上限，并附带 `Cache-Control: no-store`。详见 [`docs/api-reference.md`](./docs/api-reference.md) 与 [`docs/openapi.yaml`](./docs/openapi.yaml)。

| 方法与路径 | 用途 | 核心请求字段 | 核心响应字段 |
| :--- | :--- | :--- | :--- |
| `GET /health` | 存活健康检查 | — | `{ status: "ok", service: "craftcha", timestamp }` |
| `POST /v1/captcha/challenge` | 签发挑战 | `{ locale?, difficulty?, hintMode?, targetItem? }`* | `{ challengeId, challengeToken?, expiresAt, difficulty, hintMode, atlas, target, inventory, previewSalt, previewMap, itemLabels? }` |
| `POST /v1/captcha/verify` | 重放与风控校验 | `{ challengeId, challengeToken?, inputMode, viewport, actions, telemetry }` | `{ status: "passed", passToken, expiresIn }` · `{ status: "escalate", reason, nextChallenge }` · `{ status: "failed", errorCode, message }` |
| `POST /v1/captcha/siteverify` | 业务后端核销凭证 | `{ secret, token, remoteIp? }` | `{ success, challengeTs?, riskScore?, errorCodes }` |

<sub>* 生产环境（`allowClientTuning: false`）下服务端仅采纳自身配置的 `difficulty` 与 `hintMode`，忽略客户端传入的难度或指定目标参数。</sub>

**校验错误码：** `INVALID_SEQUENCE`、`TARGET_NOT_CRAFTED`、`RISK_REJECTED`、`EXPIRED`、`ALREADY_USED`、`INVALID_TOKEN`、`RATE_LIMITED`。

</details>

<details>
<summary><strong>独立服务端环境变量（<code>apps/server-standalone</code>）</strong></summary>

完整配置模板见 [`apps/server-standalone/.env.example`](./apps/server-standalone/.env.example)。

| 环境变量 | 默认值 | 生产环境要求 | 说明 |
| :--- | :--- | :--- | :--- |
| `HOST` | `127.0.0.1` | — | 监听地址；绑定非回环地址会自动开启生产安全防护 |
| `PORT` | `8787` | — | HTTP 监听端口 |
| `NODE_ENV` | — | `production` | 开启严格的密钥、CORS、加密键与调试模式校验 |
| `CRAFTCHA_SECRET` | 开发默认值 | **必填（32+ 字符）** | `/v1/captcha/siteverify` 使用的私有站点密钥 |
| `CRAFTCHA_MODE` | `stateful` | — | `stateful`（服务端存储题目）或 `stateless`（AES-256-GCM 信封 + 已消费 ID 防重放） |
| `CRAFTCHA_CHALLENGE_KEY` | 临时随机键（开发） | **`stateless` 必填** | 独立的 32 字节无填充 `base64url` 随机密钥（不得与 `CRAFTCHA_SECRET` 相同） |
| `CRAFTCHA_DIFFICULTY` | `medium` | `easy` \| `medium` \| `hard` | 服务端权威题目难度策略 |
| `CRAFTCHA_HINT_MODE` | `name` | `name` \| `recipe_hint` \| `icon_only` | 服务端权威提示模式策略 |
| `CRAFTCHA_CHALLENGE_TTL_MS` | `180000` | `15000`–`900000` | 挑战有效期（毫秒） |
| `CRAFTCHA_PASS_TOKEN_TTL_MS` | `120000` | `15000`–`600000` | 一次性通行凭证有效期（毫秒） |
| `CRAFTCHA_TILE_SIZE` | `32` | `16` \| `32` \| `48` \| `64` | 精灵图单格尺寸（像素） |
| `CRAFTCHA_CORS_ORIGIN` | `localhost:5173`（开发）/ 空（生产） | 仅允许精确源 | 逗号分隔的精确源列表（如 `https://app.example.com`），生产环境拒绝通配符 |
| `CRAFTCHA_TRUSTED_PROXIES` | 空 | 精确字面代理 IP | 可信反向代理 IP 列表；该代理必须以单个客户端 IP **覆写** `X-Forwarded-For` |
| `CRAFTCHA_RATE_LIMIT_MAX` | `60` | `1`–`100000` | 单 IP 每分钟滑动窗口最大请求次数 |
| `CRAFTCHA_RESOURCE_PACK_PATH` | 若存在则读 `.cache/mc-pack.zip` | 可选 | 服务端用于拼装精灵图的本地 `.zip` / `.jar` 材质包路径 |
| `CRAFTCHA_DEBUG` | `false` | **禁止开启（`false`）** | 仅限本地开发在校验响应中返回详细风控分项 |

</details>

### 难度阶梯与行为轨迹风控

题目支持三档合成深度，行为风控按 `inputMode`（`mouse` / `touch` / `keyboard`）分通道计算 `0–100` 的 `riskScore`。服务端先检查挑战有效性、合成操作序列与交互激活证据，再结合对应输入方式评估风险；不同输入通道互不混判，**操作完成得快本身不是拒绝理由**。决策阈值可通过 `riskThresholds` 自定义。

| 难度 | 合成步数 | 干扰物品数 |
| :--- | :---: | :---: |
| **`easy`** | 1–2 步 | 0 |
| **`medium`** | 2–3 步 | 1 |
| **`hard`** | 3–5 步 | 2–3 |

| 风险评分（默认） | 通过前置校验后的处理结果 |
| :--- | :--- |
| **`0–35`** | **通过** — 签发一次性 256-bit 不透明 `passToken`。 |
| **`36–69`** | **加难一次** — 自动签发一道更难的题目；加难后再次落入此区间则直接拒绝，不会无限循环加题。 |
| **`70–100`** | **拒绝** — 返回 `RISK_REJECTED`。 |

---

## 生产安全

> [!IMPORTANT]
> 在对公网提供服务前，请务必完整阅读 [**生产安全配置、协议升级与防护边界指南（`docs/security.md`）**](./docs/security.md) 与 [**安全披露政策（`SECURITY.md`）**](./SECURITY.md)。

核心上线检查项：

- **妥善保管全部密钥：** 生成私有 32+ 字符 `CRAFTCHA_SECRET` 及（无状态模式下的）独立 32 字节 `base64url` `CRAFTCHA_CHALLENGE_KEY`，严禁暴露到前端或提交至代码仓库。
- **仅在业务后端核销：** 始终通过 HTTPS 由业务后端调用 `POST /v1/captcha/siteverify`（或 `@craftcha/server/client`）一次性核销 `craftcha-response`。
- **多实例使用原子共享存储：** `apps/server-standalone` 默认使用单进程内存状态；多副本部署请嵌入 `@craftcha/server` 并接入 `RedisCacheAdapter`（要求真正的原子 `GETDEL` 与 `SET NX PX`）以及共享/边缘限流。
- **收紧 CORS 与代理信任：** 在 `CRAFTCHA_CORS_ORIGIN` 中仅配置精确源，在 `CRAFTCHA_TRUSTED_PROXIES` 中仅填写由你运维且会覆写单值 `X-Forwarded-For` 的反向代理 IP。
- **正视防护边界：** 一致的客户端交互记录**不能等同于真人身份证明**，不可将通过验证视作鉴权依据；敏感业务请与权限控制、滥用限流及人工/无障碍兜底方案配合使用，且切勿在日志中记录请求体、挑战信封、通行凭证、站点密钥或原始交互轨迹。

---

## 本地开发与贡献

### 工作区常用命令

```bash
pnpm install            # 安装全部工作区依赖
pnpm verify             # 全量构建 + 类型检查 + 全部测试 + 发布包完整性校验
pnpm build              # 构建全部包（含组件 CDN 独立包）、独立服务端与 Playground
pnpm typecheck          # 生成包声明并执行全仓库 TypeScript 类型检查
pnpm test               # 运行全量 Vitest 测试套件（核心、素材、组件、服务端、应用）
pnpm check:packages     # 校验 npm 元数据、exports、CDN 产物、零依赖客户端与配方防泄露
pnpm clean              # 清理全部 dist 构建产物
pnpm dev:server         # 启动独立验证后端 (http://127.0.0.1:8787)
pnpm dev:playground     # 启动交互式 Playground (http://localhost:5173)
```

### 参与贡献

欢迎任何形式的贡献，包括新增配方、框架适配器、无障碍交互优化、缓存/限流扩展、文档完善与安全加固。详见 [**CONTRIBUTING.md**](./CONTRIBUTING.md)、[**CODE_OF_CONDUCT.md**](./CODE_OF_CONDUCT.md) 与 [**CHANGELOG.md**](./CHANGELOG.md)。

1. Fork 本仓库并基于 `main` 创建特性或修复分支（`feat/...` 或 `fix/...`）。
2. 保持改动聚焦，严格遵守素材版权边界（`@craftcha/assets-default` 仅允许收录原创 **CC0-1.0** 图标，严禁提交任何 Mojang/Microsoft 版权资源）。
3. 提交 Pull Request 前请在本地通过完整检查：
   ```bash
   pnpm clean && pnpm verify
   ```
4. 如发现安全相关漏洞，请通过 [GitHub Security Advisories](https://github.com/newstarbar/craftcha/security/advisories/new) 私下披露（详见 [`SECURITY.md`](./SECURITY.md)）。

---

## 开源协议与法律声明

### 协议清单

| 组成部分 | 协议 | 说明 |
| :--- | :---: | :--- |
| **源代码与 SDK**（`core`、`server`、`widget`、`apps`） | **MIT** | [`LICENSE`](./LICENSE) |
| **默认程序化像素图标**（`@craftcha/assets-default`） | **CC0-1.0** | 112 个完全原创的 16×16 程序化像素图标（[`packages/assets-default/LICENSE`](./packages/assets-default/LICENSE)） |
| **Playground 社区混合材质**（`apps/playground`） | **CC BY-SA 4.0** / **CC0-1.0** | REFI Textures（57 种）、Bauniclonia（29 种）、FamiliarCraft（25 种）采用 [CC BY-SA 4.0](./apps/playground/public/community-textures-CC-BY-SA-4.0.txt)；1 个原创绊线钩图标采用 CC0-1.0。详见 [材质署名](./apps/playground/public/community-texture-credits.html) 与 [逐项来源](./apps/playground/public/community-texture-credits.json)。 |

### 非官方免责声明

Craftcha 是以 [**MIT License**](./LICENSE) 发布的独立开源社区项目，**并非 Minecraft 官方产品，亦未获得 Mojang AB 或 Microsoft Corporation 的批准或关联**。

- 本仓库与 GitHub Pages 线上构建均不包含任何 Mojang / Microsoft 版权贴图、音频或专有素材。
- 可选的 `.zip` / `.jar` 材质包加载功能仅在运行时解析用户自行提供的资源包。仅本地开发环境支持通过 `?pack=local-mc` 显式加载本地已存在且被 Git 忽略的 `mc-pack.zip`；`?pack=default` 可选择 CC0-1.0 原创图标包。

<br />

<div align="center">
  <a href="#readme-top">
    <img src="./assets/logo.svg" width="38" height="38" alt="Craftcha" />
  </a>
  <br />
  <sub>
    用心打造 ·
    <a href="https://newstarbar.github.io/craftcha/">在线试玩 Playground</a> ·
    <a href="./docs/getting-started.md">文档</a> ·
    <a href="./docs/security.md">生产安全</a> ·
    <a href="./CONTRIBUTING.md">参与贡献</a> ·
    <a href="./README.md">English</a> ·
    <a href="./LICENSE">MIT License</a> ·
    <a href="#readme-top">返回顶部 ↑</a>
  </sub>
</div>
