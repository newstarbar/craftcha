export type PlaygroundLocale = 'zh' | 'en';

export interface PlaygroundDict {
  pageTitle: string;
  brandSubtitle: string;
  langToggleLabel: string;
  githubRepo: string;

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
  labelLocale: string;
  labelTargetItem: string;
  optTargetRandom: string;

  formHeading: string;
  labelUsername: string;
  btnSubmitForm: string;
  btnAutoSolve: string;
  formResultIdle: string;
  formNoToken: string;
  formRemoteNote: string;

  packHeading: string;
  btnResetPack: string;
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

  tabActions: string;
  tabChallenge: string;

  footerDisclaimerHtml: string;
}

export const PLAYGROUND_I18N: Record<PlaygroundLocale, PlaygroundDict> = {
  zh: {
    pageTitle: 'Craftcha — Minecraft 工作台多步合成人机验证 Playground',
    brandSubtitle: '开源 Minecraft 风格多步合成人机验证 · 零版权素材依赖 · 服务端确定性重放',
    langToggleLabel: 'English',
    githubRepo: 'GitHub 仓库',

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
    labelLocale: '界面语言',
    labelTargetItem: '指定目标物品（测试）',
    optTargetRandom: '随机（按难度自动出题）',

    formHeading: '登录表单演示（自动注入隐藏字段）',
    labelUsername: '用户名',
    btnSubmitForm: '提交表单并运行 /siteverify',
    btnAutoSolve: '自动求解演示（本地模式）',
    formResultIdle: '完成上方工作台合成验证后，点击提交表单即可查看自动注入的 `craftcha-response` 隐藏字段与 `/v1/captcha/siteverify` 核销结果。',
    formNoToken: '尚未生成 `craftcha-response` 凭证，请先完成上方合成验证！',
    formRemoteNote: '在远程模式下，应由你的业务后端携带此 token + secret 请求 /v1/captcha/siteverify 完成核销。',

    packHeading: '自定义 Minecraft 材质包（.zip / .jar）',
    btnResetPack: '恢复默认 CC0 素材',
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
    vizAtlasTitle: '本局随机精灵图（Shuffled）',

    tabActions: '操作指令流 (Actions)',
    tabChallenge: '题目数据 (Challenge JSON)',

    footerDisclaimerHtml:
      '<strong>免责声明：</strong>Craftcha 为独立开源项目，并非 Minecraft 官方产品，亦未获得 Mojang AB 或 Microsoft 批准或关联。默认内置素材均为 100% 原创程序化像素画（CC0-1.0 协议）。',
  },
  en: {
    pageTitle: 'Craftcha — Minecraft Crafting Table CAPTCHA Playground',
    brandSubtitle: 'Open-source Minecraft-style Multi-Step Crafting CAPTCHA · Zero Copyright Assets · Deterministic Server Replay',
    langToggleLabel: '中文',
    githubRepo: 'GitHub Repo',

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
    labelLocale: 'Language',
    labelTargetItem: 'Target Item (Test)',
    optTargetRandom: 'Random (By Difficulty)',

    formHeading: 'Demo Login Form (Auto Hidden Input Injection)',
    labelUsername: 'Username',
    btnSubmitForm: 'Submit Form & Run /siteverify',
    btnAutoSolve: 'Auto-Solve Demo (Local)',
    formResultIdle: 'Complete the crafting challenge above, then submit the form to inspect the injected `craftcha-response` hidden field and `/v1/captcha/siteverify` result.',
    formNoToken: 'No `craftcha-response` token found yet. Complete the crafting challenge first!',
    formRemoteNote: 'In Remote mode, your backend should POST this token + secret to /v1/captcha/siteverify.',

    packHeading: 'Custom Minecraft Resource Pack (.zip / .jar)',
    btnResetPack: 'Reset CC0 Default',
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
    vizAtlasTitle: 'Session Sprite Atlas (Shuffled)',

    tabActions: 'Actions Stream',
    tabChallenge: 'Challenge JSON',

    footerDisclaimerHtml:
      '<strong>Disclaimer:</strong> Craftcha is an independent open-source project and is NOT an official Minecraft product, nor approved by or associated with Mojang AB or Microsoft. Default textures are 100% original procedural pixel art licensed under CC0-1.0.',
  },
};
