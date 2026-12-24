<div align="center">

<a href="https://newstarbar.github.io/craftcha/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-zh-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-zh-light.svg" />
    <img alt="Craftcha — 开源 Minecraft 工作台多步合成人机验证组件" src="./assets/banner-zh-dark.svg" width="100%" />
  </picture>
</a>

<br />
<br />

<p>
  <a href="https://newstarbar.github.io/craftcha/">
    <img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%8E%A9-Live%20Playground-16a34a?style=flat-square&logo=githubpages&logoColor=white" alt="在线试玩 Playground" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-2563eb?style=flat-square" alt="MIT License" />
  </a>
  <img src="https://img.shields.io/badge/%E9%BB%98%E8%AE%A4%E7%B4%A0%E6%9D%90-CC0--1.0-c68846?style=flat-square" alt="CC0-1.0 原创素材" />
  <img src="https://img.shields.io/badge/%E8%BF%90%E8%A1%8C%E6%97%B6-%E7%BA%AF%20TS%20%C2%B7%20%E9%9B%B6%20C%2B%2B-1f2937?style=flat-square&logo=typescript&logoColor=3178c6" alt="纯 TypeScript 零 C++ 依赖" />
  <img src="https://img.shields.io/badge/%E5%86%85%E7%BD%AE%E9%A2%98%E5%BA%93-85%20%E9%85%8D%E6%96%B9%20%C2%B7%20112%20%E5%9B%BE%E6%A0%87-15803d?style=flat-square" alt="85 配方与 112 原创图标" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js >= 18" />
</p>

<p>
  <strong>开源的 Minecraft 工作台多步合成人机验证组件</strong><br />
  内置原创 CC0 图标 · 零原生 C++ 编译依赖 · 服务端确定性状态机重放 · 轻量级行为轨迹风控
</p>

<p>
  <a href="./README.md">English</a> ·
  <strong>简体中文</strong> ·
  <a href="https://newstarbar.github.io/craftcha/">在线试玩 Playground</a> ·
  <a href="#快速接入">快速接入</a> ·
  <a href="#系统架构">系统架构</a> ·
  <a href="./docs/security.md">安全部署指南</a>
</p>

</div>

---

## 在线试玩 Playground

> [!TIP]
> **打开浏览器即可直接体验（无需启动后端）：** [**newstarbar.github.io/craftcha**](https://newstarbar.github.io/craftcha/)
>
> 完整还原 PC 端 1:1 工作台合成手感，支持 **经典浅色 / 黑曜石深色** 主题切换、实时 **行为风控遥测仪表盘**、**随机精灵图** 检查、实时生成 `<craftcha-widget>` 接入代码，以及拖放自定义 Minecraft `.zip` 材质包或客户端 `.jar`。

<div align="center">
  <a href="https://newstarbar.github.io/craftcha/">
    <img src="./assets/playground-preview.png" alt="Craftcha 在线试玩 Playground 预览：展示 3x3 工作台组件、行为风险评分条、指针轨迹画布与随机 CC0-1.0 精灵图" width="100%" />
  </a>
  <sub><i>历史 Playground 预览使用可选的 CC0-1.0 原创素材。当前在线演示默认使用社区混合材质，仍可一键切换原创素材。</i></sub>
</div>

---

## 核心特性

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>趣味多步合成验证</h3>
      告别枯燥的红绿灯九宫格，用玩家熟悉的 1–4 步工作台合成（例如 <code>原木 → 木板 → 木棍 + 圆石 → 石镐</code>）完成人机验证；内置 85 条经典配方，支持 PC 键鼠 1:1 与触屏/键盘无障碍操作。
    </td>
    <td width="50%" valign="top">
      <h3>前端零配方真值</h3>
      每次出题动态生成会话级不透明 <code>itemToken</code>（如 <code>t_9a3f</code>）与随机洗牌的 PNG 精灵图；前端使用本局加盐 <code>SHA-256</code> 的 <code>previewMap</code> 即可在本地预览合成结果。远程模式不下发配方库；独立的静态演示台在浏览器内运行引擎，不是安全边界。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>服务端确定性重放</h3>
      <code>/v1/captcha/verify</code> 独立重放全部 <code>MOVE</code> / <code>SWAP</code> / <code>SPLIT_DRAG</code> / <code>CRAFT_TAKE</code> / <code>RETURN</code> 操作流，严格执行物品守恒与配方验收，杜绝刷物品与协议伪造。
    </td>
    <td width="50%" valign="top">
      <h3>原创默认素材，可替换材质包</h3>
      内置 112 个完全原创、<strong>CC0-1.0</strong> 协议的程序化 16×16 像素图标（<code>@craftcha/assets-default</code>），并内置纯 JS <strong>Minecraft <code>.zip</code> / <code>.jar</code> 材质包加载器</strong>供运行时按需替换贴图。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>零原生 C++ 编译依赖</h3>
      纯 TS/JS PNG 编解码（<code>fflate</code>）、最近邻插值放大与 WebCrypto AES-256-GCM / SHA-256。Windows / macOS / Linux / Docker / Edge 均可一键 <code>pnpm install</code> 运行。
    </td>
    <td width="50%" valign="top">
      <h3>成熟组件级接入体验</h3>
      无框架依赖的标准 Web Component <code>&lt;craftcha-widget&gt;</code>（Shadow DOM 样式隔离），通过验证后自动在所属 <code>&lt;form&gt;</code> 中注入 <code>&lt;input type="hidden" name="craftcha-response"&gt;</code>。
    </td>
  </tr>
</table>

### 方案对比

| 特性 | Craftcha | 传统九宫格图片验证码 | 无感行为评分验证码 |
| :--- | :---: | :---: | :---: |
| **用户交互体验** | 趣味 1–4 步工作台合成 | 机械枯燥的挑图点选 | 无感但策略不透明 |
| **开源可自部署（MIT）** | 支持 | 极少 | 极少 |
| **零 C++ / 原生画布依赖** | 支持（`fflate` + WebCrypto） | — | — |
| **前端 DOM 信息暴露** | 会话不透明 Token + 洗牌精灵图 | 图片 URL / 题面直出 | 依赖混淆脚本 |
| **服务端状态机重放** | 严格物品守恒 FSM 重放 | 仅比对答案下标 | 仅启发式打分 |

---

## 系统架构

```mermaid
flowchart LR
  subgraph Client["前端 (<craftcha-widget> Shadow DOM)"]
    UI["3x3 合成网格 + 9格物品栏"]
    PM["加盐 previewMap 本地预览"]
    TEL["增量轨迹遥测 + 槽位落点熵"]
    UI --> PM
    UI --> TEL
  end

  subgraph Server["@craftcha/server (6 层可插拔架构)"]
    IC["Interceptor (滑动窗口 IP 频控)"]
    GEN["Generator (DAG 出题 + 不透明 Token)"]
    RES["Resource (CC0 / MC .zip -> 随机精灵图)"]
    VAL["Validator (FSM 重放 + 行为风控评分)"]
    CACHE["Cache (Memory / AEAD + replay store / Redis)"]
    APP["CraftchaService + Hono 路由"]
    APP --> IC
    APP --> GEN --> RES
    APP --> VAL
    APP --> CACHE
  end

  Client -- "POST /v1/captcha/challenge" --> APP
  Client -- "POST /v1/captcha/verify" --> APP
  Backend["业务后端"] -- "POST /v1/captcha/siteverify" --> APP
```

1. **签发挑战（`POST /v1/captcha/challenge`）**：基于配方依赖图（DAG）生成 1–4 步可解题目，动态分配不透明 `itemToken` 并拼接洗牌精灵图，返回含有加盐 `previewMap` 的挑战数据。
2. **合成与重放校验（`POST /v1/captcha/verify`）**：服务端重放前端操作流、校验交互证据与行为轨迹风险分，通过后签发一次性 256-bit 不透明凭证（`passToken`），或对中风险触发灰度加难。
3. **业务后端二次核销（`POST /v1/captcha/siteverify`）**：业务后端携带私有 `CRAFTCHA_SECRET` 与表单提交的 `craftcha-response` 完成原子化一次性核销。

---

## Monorepo 结构

| 模块 | 路径 | 说明 |
| :--- | :--- | :--- |
| **`@craftcha/core`** | [`packages/core`](./packages/core) | 纯 TS 核心引擎：85 条配方、112 种物品元数据、DAG 出题器、求解器、物品守恒 FSM 与行为风控评分器 |
| **`@craftcha/assets-default`** | [`packages/assets-default`](./packages/assets-default) | 112 个 CC0-1.0 原创程序化 16×16 像素图标、纯 JS PNG 编解码器及 Minecraft `.zip` / `.jar` 材质包解析器 |
| **`@craftcha/server`** | [`packages/server`](./packages/server) | 6 层可插拔服务端 SDK、AES-256-GCM 无状态信封、一次性防重放存储与 Hono 路由工厂 |
| **`@craftcha/widget`** | [`packages/widget`](./packages/widget) | 无框架依赖的 `<craftcha-widget>` Shadow DOM Web Component，支持 PC 1:1、触屏与键盘访问 |
| **`@craftcha/server-standalone`** | [`apps/server-standalone`](./apps/server-standalone) | 开箱即用的独立 HTTP 验证服务，配套 `Dockerfile` 与 `docker-compose.yml` |
| **`@craftcha/playground`** | [`apps/playground`](./apps/playground) | 纯前端可部署的交互式演示台：内置本地引擎、开发者风控 HUD、代码生成与 `.zip` 材质包加载 |

---

## 快速接入

### 1. 原生 HTML 表单接入

以下示例假设应用使用能解析工作区包 `@craftcha/widget` 的打包工具。独立 HTML 需要引用已打包的模块地址，或配置 import map，不能把裸包名当作浏览器 URL。

```html
<form action="/login" method="POST">
  <input name="username" required />
  <craftcha-widget
    endpoint="http://localhost:8787"
    difficulty="medium"
    hint-mode="name"
    theme="light"
    locale="zh"
  ></craftcha-widget>
  <button type="submit">登录</button>
</form>

<script type="module">
  import '@craftcha/widget';

  document.querySelector('craftcha-widget').addEventListener('craftcha:verified', (e) => {
    // 将表单提交至你的业务后端；切勿在日志中打印 token。
  });
</script>
```

### 2. React / TypeScript 接入

```tsx
import '@craftcha/widget';

export function LoginForm() {
  return (
    <form method="POST" action="/api/login">
      <input name="email" type="email" required />
      <craftcha-widget endpoint="https://captcha.example.com" difficulty="medium" theme="dark" locale="zh" />
      <button type="submit">继续</button>
    </form>
  );
}
```

### 3. 业务后端二次核销（`/v1/captcha/siteverify`）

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

### 4. Docker 一键部署

```bash
cd apps/server-standalone
# 先通过环境变量或密钥管理器设置 CRAFTCHA_SECRET
docker compose up --build -d
```

<details>
<summary><strong>组件属性与事件一览（<code>&lt;craftcha-widget&gt;</code>）</strong></summary>

#### 支持属性

| 属性 | 可选值 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `endpoint` | URL 字符串 | — | 验证后端地址（`remote` 模式必填） |
| `mode` | `remote` \| `local` | `remote` | 远程 HTTP 服务或本地注入的 `CraftchaTransport` |
| `difficulty` | `easy` \| `medium` \| `hard` | `medium` | 题目难度（生产环境由服务端策略决定） |
| `hint-mode` | `name` \| `recipe_hint` \| `icon_only` | `name` | 提示风格（名称+图标、合成链提示、或硬核仅图标） |
| `theme` | `light` \| `dark` | `light` | 经典浅色 / 黑曜石深色主题 |
| `locale` | `zh` \| `en` | `en` | 界面文案与物品悬浮提示语言 |
| `target-item` | 可合成物品 ID | — | 指定目标物品（用于本地测试与演示） |

#### 自定义 DOM 事件

- `craftcha:verified` — 验证通过并已向表单注入 `craftcha-response` 隐藏字段时触发。
- `craftcha:escalated` — 行为风控判定中风险并自动升级更难题目时触发。
- `craftcha:error` — 验证拒绝、超时或网络异常时触发。
- `craftcha:statechange` — 向本地开发者面板推送实时调试快照。

</details>

---

## 行为轨迹风控机制

Craftcha 会按 `inputMode`（`mouse` / `touch` / `keyboard`）分通道计算 `0–100` 的 `riskScore`：

服务端先检查挑战是否有效、合成步骤和交互记录是否一致，再结合输入方式评估风险。鼠标、触屏和键盘的交互方式不同；完成得快，本身不是拒绝理由。

| 风险评分 | 已通过上述检查时的结果 |
| :--- | :--- |
| 0–35 | 通过，签发一次性凭证。 |
| 36–69 | 首次要求完成一道更难的题目。加难后再次落入此区间则拒绝，不会反复加题。 |
| 70–100 | 拒绝。 |

> [!IMPORTANT]
> 生产部署前请务必阅读 [**生产安全配置、协议迁移和防护边界（`docs/security.md`）**](./docs/security.md)。切勿在浏览器前端暴露 `CRAFTCHA_SECRET` 或 `CRAFTCHA_CHALLENGE_KEY`，并始终由业务后端对 `craftcha-response` 执行一次性 `/v1/captcha/siteverify` 核销。

---

## 本地开发与验证

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test

# 启动独立验证后端 (http://localhost:8787)
pnpm dev:server

# 启动在线试玩 Playground (http://localhost:5173)
pnpm dev:playground
```

---

## 版权与非官方免责声明

本项目以 [**MIT License**](./LICENSE) 开源，为独立社区项目，**并非 Minecraft 官方产品，亦未获得 Mojang AB 或 Microsoft Corporation 的批准或关联**。

- 仓库内置的 `@craftcha/assets-default` 默认像素图标为 100% 原创程序化生成素材，采用 **CC0-1.0** 协议发布，不含任何 Mojang / Microsoft 版权贴图或音效文件。
- 在线 Playground 默认使用 112 个混合像素图标：REFI Textures（57 种）、Bauniclonia（29 种）、FamiliarCraft（25 种）和 1 个原创绊线钩图标。社区素材及改编采用 **CC BY-SA 4.0**；原创绊线钩采用 CC0-1.0，代码及 SDK 默认素材许可保持不变。详见 [材质署名](./apps/playground/public/community-texture-credits.html)、[逐项来源](./apps/playground/public/community-texture-credits.json) 和 [CC BY-SA 4.0 许可证](./apps/playground/public/community-textures-CC-BY-SA-4.0.txt)。
- `.zip` / `.jar` 材质包加载功能仅在运行时解析用户自行提供的材质包文件。仅开发环境可通过 `?pack=local-mc` 显式加载本地已存在、被 Git 忽略的 `mc-pack.zip`；`?pack=default` 使用 CC0 原创素材。线上构建不包含本地资源包或官方原版素材。

<br />

<div align="center">
  <img src="./assets/logo.svg" width="36" height="36" alt="Craftcha" />
  <br />
  <sub>用心打造 · <a href="https://newstarbar.github.io/craftcha/">在线试玩 Playground</a> · <a href="./docs/security.md">生产安全指南</a> · <a href="./LICENSE">MIT License</a></sub>
</div>
