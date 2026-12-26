export type PlaygroundLocale = 'zh' | 'en';

export interface PlaygroundDict {
  pageTitle: string;
  brandSubtitle: string;
  langToggleLabel: string;
  navAiPrompt: string;
  securityDocs: string;
  githubRepo: string;
  statusModeLocal: string;
  statusModeRemote: string;

  chipRecipes: string;
  chipZeroTruth: string;
  chipReplay: string;
  kbdLClick: string;
  guidePickPlace: string;
  kbdRClick: string;
  guideSplitOne: string;
  kbdShift: string;
  guideQuickMove: string;
  kbdDrag: string;
  guideEvenSplit: string;

  diffShortEasy: string;
  diffShortMedium: string;
  diffShortHard: string;

  configHeading: string;
  labelEngineMode: string;
  optModeLocal: string;
  optModeRemote: string;
  labelServerEndpoint: string;
  labelDifficulty: string;
  optDiffEasy: string;
  optDiffMedium: string;
  optDiffHard: string;
  labelHintMode: string;
  optHintName: string;
  optHintRecipe: string;
  optHintIconOnly: string;
  labelTheme: string;
  optThemeLight: string;
  optThemeDark: string;
  optThemeAuto: string;
  labelLocale: string;
  labelTargetItem: string;
  optTargetRandom: string;

  formHeading: string;
  labelUsername: string;
  btnSubmitForm: string;
  btnAutoSolve: string;
  siteverifyOutputLabel: string;
  hiddenInputHint: string;
  formResultIdle: string;
  formNoToken: string;
  formRemoteNote: string;

  packHeading: string;
  btnResetPack: string;
  btnCommunityPack: string;
  packStatusCommunity: string;
  packStatusRemote: string;
  footerTextureCredits: string;
  packDropHtml: string;
  packStatusDefault: string;
  packStatusAutoLoaded: (count: number) => string;
  packStatusCustomLoaded: (name: string, count: number) => string;
  packStatusFailed: (err: string) => string;

  riskHeading: string;
  riskPending: string;
  riskPass: string;
  riskEscalate: string;
  riskReject: string;
  scalePass: string;
  scaleEscalate: string;
  scaleReject: string;
  metricScore: string;
  metricInput: string;
  metricTrusted: string;
  metricActions: string;
  riskSignalsIdle: string;
  riskSignalsClean: string;

  vizHeading: string;
  vizZeroIds: string;
  vizCursorPath: string;
  vizCanvasPlaceholder: string;
  vizAtlasTitle: string;
  legendMove: string;
  legendDown: string;
  legendUp: string;
  atlasHint: string;

  tabActions: string;
  tabChallenge: string;
  tabEmbed: string;
  btnCopy: string;
  btnCopied: string;

  aiPromptHeading: string;
  aiPromptDesc: string;
  aiPresetAuto: string;
  aiPresetStandalone: string;
  aiPresetSdk: string;
  btnCopyAiPrompt: string;
  btnCopiedAiPrompt: string;
  aiPromptFootNote: string;

  footerSecurityLink: string;
  footerDisclaimerHtml: string;
}

export const PLAYGROUND_I18N: Record<PlaygroundLocale, PlaygroundDict> = {
  zh: {
    pageTitle: 'Craftcha — Minecraft 工作台多步合成人机验证 Playground',
    brandSubtitle: '开源 Minecraft 风格多步合成人机验证 · 社区开源材质 · 服务端确定性重放',
    langToggleLabel: 'English',
    navAiPrompt: 'AI 一键接入',
    securityDocs: '安全文档',
    githubRepo: 'GitHub',
    statusModeLocal: '本地引擎',
    statusModeRemote: '远程服务端',

    chipRecipes: '85 配方 · 112 像素图标',
    chipZeroTruth: '前端零配方真值',
    chipReplay: '服务端确定性 FSM 重放',
    kbdLClick: '左键',
    guidePickPlace: '拿取 / 放置',
    kbdRClick: '右键',
    guideSplitOne: '拆分 / 放 1 个',
    kbdShift: 'Shift+左键',
    guideQuickMove: '快速移动',
    kbdDrag: '按住拖动',
    guideEvenSplit: '均分铺放',

    diffShortEasy: '简单',
    diffShortMedium: '中等',
    diffShortHard: '困难',

    configHeading: '运行配置',
    labelEngineMode: '验证引擎模式',
    optModeLocal: '本地引擎（纯前端浏览器运行）',
    optModeRemote: '远程服务端（HTTP 接口联调）',
    labelServerEndpoint: '服务端地址',
    labelDifficulty: '题目难度',
    optDiffEasy: '简单（1–2 步，无干扰项）',
    optDiffMedium: '中等（2–3 步，1 个干扰项）',
    optDiffHard: '困难（3–4 步，2–3 个干扰项）',
    labelHintMode: '提示模式',
    optHintName: '名称 + 图标',
    optHintRecipe: '显示合成链提示',
    optHintIconOnly: '仅图标（硬核模式）',
    labelTheme: '组件主题',
    optThemeLight: '经典浅色',
    optThemeDark: '黑曜石深色',
    optThemeAuto: '跟随系统（Auto）',
    labelLocale: '界面语言',
    labelTargetItem: '指定目标物品（测试）',
    optTargetRandom: '随机（按难度自动出题）',

    formHeading: '在线工作台与登录表单演示',
    labelUsername: '用户名',
    btnSubmitForm: '提交表单并运行 /siteverify',
    btnAutoSolve: '查看解法步骤（本地预览）',
    siteverifyOutputLabel: '/v1/captcha/siteverify 返回结果',
    hiddenInputHint: '通过后自动注入 craftcha-response',
    formResultIdle: '完成上方工作台合成验证后，点击提交表单即可查看自动注入的 `craftcha-response` 隐藏字段与 `/v1/captcha/siteverify` 核销结果。',
    formNoToken: '尚未生成 `craftcha-response` 凭证，请先完成上方合成验证！',
    formRemoteNote: '在远程模式下，应由你的业务后端携带此 token + secret 请求 /v1/captcha/siteverify 完成核销。',

    packHeading: '自定义 Minecraft 材质包（.zip / .jar）',
    btnResetPack: '使用 CC0 原创素材',
    btnCommunityPack: '使用社区混合素材',
    packStatusCommunity: '当前素材：社区混合材质（112 种，社区素材 CC BY-SA 4.0）',
    packStatusRemote: '远程模式：素材由远程验证服务决定',
    footerTextureCredits: '素材来源及许可证',
    packDropHtml: '<strong>将 Minecraft <code>.zip</code> 材质包或客户端 <code>.jar</code> 拖到此处</strong>，或点击选择文件',
    packStatusDefault: '当前素材：Craftcha 默认程序化像素包（CC0-1.0）',
    packStatusAutoLoaded: (count) => `当前素材：Minecraft 原版贴图（本地自动加载，已索引 ${count} 张贴图）`,
    packStatusCustomLoaded: (name, count) => `当前素材：${name}（已索引 ${count} 张贴图）`,
    packStatusFailed: (err) => `材质包加载失败：${err}`,

    riskHeading: '行为轨迹风控遥测',
    riskPending: '待验证',
    riskPass: '通过',
    riskEscalate: '加难复核',
    riskReject: '拒绝',
    scalePass: '0–35 通过',
    scaleEscalate: '36–69 灰度加难',
    scaleReject: '70–100 拒绝',
    metricScore: '风险评分',
    metricInput: '输入方式',
    metricTrusted: '可信事件比',
    metricActions: '操作步数',
    riskSignalsIdle: '完成验证后将在此展示行为风控信号明细。',
    riskSignalsClean: '未检测到异常自动化行为特征。',

    vizHeading: '指针轨迹与随机化精灵图',
    vizZeroIds: 'DOM 零真实物品 ID 泄露',
    vizCursorPath: '指针轨迹与槽位落点',
    vizCanvasPlaceholder: '在工作台操作以实时捕获指针轨迹...',
    vizAtlasTitle: '随机精灵图 (Shuffled)',
    legendMove: '移动轨迹',
    legendDown: '按下',
    legendUp: '抬起',
    atlasHint: '每局洗牌 · 零真实物品 ID',

    tabActions: '操作流',
    tabChallenge: '题目 JSON',
    tabEmbed: '接入代码',
    btnCopy: '复制',
    btnCopied: '已复制',

    aiPromptHeading: 'AI Agent 一键接入 Prompt',
    aiPromptDesc: '复制下方提示词直接发给 Cursor、Claude Code、Codex、Antigravity 或 Windsurf，按当前配置端到端接入 Craftcha。',
    aiPresetAuto: '自动识别',
    aiPresetStandalone: 'Docker 独立服务',
    aiPresetSdk: 'Node.js SDK',
    btnCopyAiPrompt: '一键复制 Prompt',
    btnCopiedAiPrompt: '已复制 Prompt',
    aiPromptFootNote: '已内置新版插件 API 与安全红线（密钥隔离、服务端 /siteverify 核销、精确 CORS 与防重放），并随左侧配置实时更新',

    footerSecurityLink: '生产安全部署指南',
    footerDisclaimerHtml:
      '<strong>免责声明：</strong>Craftcha 为独立开源项目，并非 Minecraft 官方产品，亦未获得 Mojang AB 或 Microsoft 批准或关联。在线演示默认使用社区混合材质（CC BY-SA 4.0；原创绊线钩为 CC0-1.0）；SDK 的原创程序化像素图标为 CC0-1.0。',
  },
  en: {
    pageTitle: 'Craftcha — Minecraft Crafting Table CAPTCHA Playground',
    brandSubtitle: 'Open-source Minecraft-style Multi-Step Crafting CAPTCHA · Openly Licensed Textures · Deterministic Server Replay',
    langToggleLabel: '中文',
    navAiPrompt: 'AI Prompt',
    securityDocs: 'Security',
    githubRepo: 'GitHub',
    statusModeLocal: 'Local Engine',
    statusModeRemote: 'Remote HTTP',

    chipRecipes: '85 Recipes · 112 Pixel Icons',
    chipZeroTruth: 'Zero Recipe Truth on Client',
    chipReplay: 'Deterministic FSM Replay',
    kbdLClick: 'Left Click',
    guidePickPlace: 'Pick / Place',
    kbdRClick: 'Right Click',
    guideSplitOne: 'Split / Place 1',
    kbdShift: 'Shift+Click',
    guideQuickMove: 'Quick Move',
    kbdDrag: 'Drag',
    guideEvenSplit: 'Distribute',

    diffShortEasy: 'Easy',
    diffShortMedium: 'Medium',
    diffShortHard: 'Hard',

    configHeading: 'Configuration',
    labelEngineMode: 'Engine Mode',
    optModeLocal: 'Local Engine (In-Browser)',
    optModeRemote: 'Remote Server (HTTP)',
    labelServerEndpoint: 'Server Endpoint',
    labelDifficulty: 'Difficulty',
    optDiffEasy: 'Easy (1–2 steps, 0 distractors)',
    optDiffMedium: 'Medium (2–3 steps, 1 distractor)',
    optDiffHard: 'Hard (3–4 steps, 2–3 distractors)',
    labelHintMode: 'Hint Mode',
    optHintName: 'Name + Icon',
    optHintRecipe: 'Recipe Chain Hint',
    optHintIconOnly: 'Icon Only (Hardcore)',
    labelTheme: 'Widget Theme',
    optThemeLight: 'Classic Light',
    optThemeDark: 'Obsidian Dark',
    optThemeAuto: 'System Auto',
    labelLocale: 'Language',
    labelTargetItem: 'Target Item (Test)',
    optTargetRandom: 'Random (By Difficulty)',

    formHeading: 'Live Workbench & Demo Login Form',
    labelUsername: 'Username',
    btnSubmitForm: 'Submit Form & Run /siteverify',
    btnAutoSolve: 'Preview Recipe Steps (Local)',
    siteverifyOutputLabel: '/v1/captcha/siteverify output',
    hiddenInputHint: 'auto-injects craftcha-response',
    formResultIdle: 'Complete the crafting challenge above, then submit the form to inspect the injected `craftcha-response` hidden field and `/v1/captcha/siteverify` result.',
    formNoToken: 'No `craftcha-response` token found yet. Complete the crafting challenge first!',
    formRemoteNote: 'In Remote mode, your backend should POST this token + secret to /v1/captcha/siteverify.',

    packHeading: 'Custom Minecraft Resource Pack (.zip / .jar)',
    btnResetPack: 'Use original CC0',
    btnCommunityPack: 'Use community mix',
    packStatusCommunity: 'Active: Community Mixed Pack (112 icons, community art CC BY-SA 4.0)',
    packStatusRemote: 'Remote mode: textures supplied by the remote verification service',
    footerTextureCredits: 'Texture credits & licenses',
    packDropHtml: '<strong>Drop a Minecraft <code>.zip</code> resource pack or client <code>.jar</code> here</strong> or click to browse',
    packStatusDefault: 'Active: Craftcha Default Procedural Pack (CC0-1.0)',
    packStatusAutoLoaded: (count) => `Active: Minecraft Vanilla (Auto-loaded, ${count} textures indexed)`,
    packStatusCustomLoaded: (name, count) => `Active: ${name} (${count} textures indexed)`,
    packStatusFailed: (err) => `Failed to load pack: ${err}`,

    riskHeading: 'Behavioral Risk Telemetry',
    riskPending: 'Pending',
    riskPass: 'Pass',
    riskEscalate: 'Escalate',
    riskReject: 'Reject',
    scalePass: '0–35 Pass',
    scaleEscalate: '36–69 Escalate',
    scaleReject: '70–100 Reject',
    metricScore: 'Risk Score',
    metricInput: 'Input Mode',
    metricTrusted: 'Trusted Ratio',
    metricActions: 'Actions',
    riskSignalsIdle: 'Signals will appear after verification.',
    riskSignalsClean: 'No automation anomalies detected.',

    vizHeading: 'Pointer Trajectory & Randomized Sprite Atlas',
    vizZeroIds: 'Zero real item IDs in DOM',
    vizCursorPath: 'Cursor Path & Slot Hits',
    vizCanvasPlaceholder: 'Interact with workbench to capture track...',
    vizAtlasTitle: 'Sprite Atlas (Shuffled)',
    legendMove: 'Path',
    legendDown: 'Down',
    legendUp: 'Up',
    atlasHint: 'Shuffled per session · opaque tokens',

    tabActions: 'Actions',
    tabChallenge: 'Challenge JSON',
    tabEmbed: 'Embed Code',
    btnCopy: 'Copy',
    btnCopied: 'Copied!',

    aiPromptHeading: 'AI Agent One-Click Integration',
    aiPromptDesc: 'Paste into Cursor, Claude Code, Codex, Antigravity, or Windsurf to integrate Craftcha end-to-end with your current Playground settings.',
    aiPresetAuto: 'Auto-Detect',
    aiPresetStandalone: 'Docker Standalone',
    aiPresetSdk: 'Node.js SDK',
    btnCopyAiPrompt: 'Copy AI Prompt',
    btnCopiedAiPrompt: 'Prompt Copied!',
    aiPromptFootNote: 'Includes plugin APIs & security guardrails (secret isolation, server-side /siteverify, exact CORS & replay defense) synced live',

    footerSecurityLink: 'Production Security Guide',
    footerDisclaimerHtml:
      '<strong>Disclaimer:</strong> Craftcha is an independent open-source project and is NOT an official Minecraft product, nor approved by or associated with Mojang AB or Microsoft. The Playground defaults to curated community art (CC BY-SA 4.0; original hook CC0-1.0). SDK procedural pixel icons remain CC0-1.0.',
  },
};
