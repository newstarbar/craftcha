# Craftcha ⛏️

**开源的 Minecraft 工作台多步合成人机验证组件** —— 零版权素材侵权、零原生 C++ 编译依赖、服务端确定性状态机重放、轻量级行为轨迹风控。

[English](./README.md) | [简体中文](./README.zh-CN.md) | [在线试玩 Playground](https://newstarbar.github.io/craftcha/)

---

## 核心特性

- **趣味多步合成验证**：告别枯燥的红绿灯九宫格，用玩家熟悉的 1–4 步工作台合成（例如 `原木 → 木板 → 木棍 + 圆石 → 石镐`）完成人机验证。
- **前端零配方真值**：每次出题动态生成会话级不透明 `itemToken`（如 `t_9a3f`）与随机排布的 PNG 精灵图；前端仅拿到本局加盐 `SHA-256` 的 `previewMap` 实现 0ms 本地合成预览，绝不泄露配方库。
- **服务端确定性重放**：`/v1/captcha/verify` 独立重放全部 `MOVE` / `SWAP` / `SPLIT_DRAG` / `CRAFT_TAKE` / `RETURN` 操作流，严格执行物品守恒与配方验收，彻底杜绝刷物品与协议伪造。
- **引擎与素材完全解耦（零版权风险）**：内置 112 个完全原创、CC0-1.0 协议的程序化 16×16 像素风图标（`@craftcha/assets-default`），同时支持加载标准 Minecraft `.zip` 材质包实时替换贴图。
- **零原生 C++ 编译依赖**：纯 JS/TS PNG 编解码（`fflate`）+ 最近邻插值放大，Windows / macOS / Linux / Docker 均可一键 `pnpm install`。
- **成熟组件级接入体验**：无框架依赖的标准 Web Component `<craftcha-widget>`（Shadow DOM 隔离样式），通过后自动在 `<form>` 中注入 `<input type="hidden" name="craftcha-response">`。

---

## 系统架构

```mermaid
flowchart LR
  subgraph Client["前端 (<craftcha-widget> Shadow DOM)"]
    UI["3x3 合成网格 + 9格物品栏"]
    PM["0ms 加盐 previewMap 本地预览"]
    TEL["增量轨迹遥测 + 槽位落点熵"]
    UI --> PM
    UI --> TEL
  end

  subgraph Server["@craftcha/server (6 层可插拔架构)"]
    IC["Interceptor (滑动窗口 IP 频控)"]
    GEN["Generator (DAG 出题 + 不透明 Token)"]
    RES["Resource (CC0 / MC .zip -> 随机精灵图)"]
    VAL["Validator (FSM 重放 + 行为风控评分)"]
    CACHE["Cache (Memory / Stateless HMAC / Redis)"]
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

---

## 快速接入

### 1. 原生 HTML 表单接入

```html
<form action="/login" method="POST">
  <input name="username" required />
  <craftcha-widget
    endpoint="http://localhost:8787"
    difficulty="medium"
    hint-mode="name"
    locale="zh"
  ></craftcha-widget>
  <button type="submit">登录</button>
</form>

<script type="module">
  import '@craftcha/widget';
</script>
```

### 2. 业务后端二次核销（`/v1/captcha/siteverify`）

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

### 3. Docker 一键部署

```bash
cd apps/server-standalone
docker compose up --build -d
```

---

## 行为轨迹风控机制

- **通用高危信号**：`event.isTrusted` 比例低于 1.0 重罚；首次交互 `<150ms` 或操作间隔变异系数 `CV < 0.08` 判定机械节奏。
- **鼠标 / 触屏落点熵**：检测连续点击是否精准聚集在格子正中心 `(0.5, 0.5)` 且方差趋近于 0。
- **鼠标专属几何与速度剖面**：检测直线瞬移（路径长/直线距离≈1.00）与违背费茨定律的全程匀速移动。
- **MC 老玩家防误杀**：绝不因总耗时短单独拒放；仅当多重自动化信号交叉印证时才触发加难或拒绝。
- **三级决策**：`0–35` 直接通过 · `36–69` 触发 `escalate` 灰度加难 · `70–100` 拒绝。

---

## 本地开发与验证

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build

# 启动独立验证后端 (http://localhost:8787)
pnpm dev:server

# 启动在线试玩 Playground (http://localhost:5173)
pnpm dev:playground
```

---

## 版权与非官方免责声明

本项目以 **MIT License** 开源，为独立社区项目，**并非 Minecraft 官方产品，亦未获得 Mojang AB 或 Microsoft Corporation 的批准或关联**。

- 仓库内置的 `@craftcha/assets-default` 默认像素图标为 100% 原创程序化生成素材，采用 **CC0-1.0** 协议发布，不含任何 Mojang / Microsoft 版权贴图或音效文件。
- `.zip` 材质包加载功能仅在运行时解析用户自行提供的材质包文件。
