import { getItemMeta, RECIPES_BY_OUTPUT, solveChallenge, type Difficulty, type HintMode, type VerifyResponse } from '@craftcha/core';
import {
  DefaultPackProvider,
  loadMinecraftZipResourcePack,
} from '@craftcha/assets-default';
import { CraftchaService } from '@craftcha/server';
import {
  CraftchaWidgetElement,
  decodePointerTrackForViz,
  type WidgetDebugSnapshot,
} from '@craftcha/widget';
import { buildAiIntegrationPrompt, type AiPromptPreset, type WidgetTheme } from './ai-prompt.js';
import { CommunityPackProvider } from './community-pack.js';
import { PLAYGROUND_I18N, type PlaygroundDict, type PlaygroundLocale } from './i18n.js';

const LOCAL_SECRET = 'playground_local_secret';
const initialPack = new URLSearchParams(window.location.search).get('pack');
const LOCALE_STORAGE_KEY = 'craftcha-playground-locale';

const localService = new CraftchaService({
  secret: LOCAL_SECRET,
  mode: 'stateful',
  debug: true,
  resourcePack: initialPack === 'default' ? new DefaultPackProvider() : new CommunityPackProvider(),
});

const widget = document.getElementById('widget') as CraftchaWidgetElement;
const btnLangToggle = document.getElementById('btn-lang-toggle') as HTMLButtonElement;
const engineStatusPill = document.getElementById('engine-status-pill') as HTMLElement;
const engineStatusText = document.getElementById('engine-status-text') as HTMLElement;

const ctrlMode = document.getElementById('ctrl-mode') as HTMLSelectElement;
const endpointWrap = document.getElementById('endpoint-wrap') as HTMLElement;
const ctrlEndpoint = document.getElementById('ctrl-endpoint') as HTMLInputElement;
const ctrlDifficulty = document.getElementById('ctrl-difficulty') as HTMLSelectElement;
const ctrlHint = document.getElementById('ctrl-hint') as HTMLSelectElement;
const ctrlTheme = document.getElementById('ctrl-theme') as HTMLSelectElement;
const ctrlLocale = document.getElementById('ctrl-locale') as HTMLSelectElement;
const ctrlTargetItem = document.getElementById('ctrl-target-item') as HTMLSelectElement;

const quickDiffButtons = document.querySelectorAll<HTMLButtonElement>('[data-quick-diff]');
const btnQuickTheme = document.getElementById('btn-quick-theme') as HTMLButtonElement;
const quickThemeIcon = document.getElementById('quick-theme-icon') as HTMLElement;

const CRAFTABLE_ITEM_IDS = Array.from(RECIPES_BY_OUTPUT.keys()).sort((a, b) => a.localeCompare(b));

function populateTargetItemSelect(locale: PlaygroundLocale): void {
  const selected = ctrlTargetItem.value;
  ctrlTargetItem.innerHTML = '';
  const randomOpt = document.createElement('option');
  randomOpt.value = '';
  randomOpt.textContent = PLAYGROUND_I18N[locale].optTargetRandom;
  ctrlTargetItem.appendChild(randomOpt);
  for (const id of CRAFTABLE_ITEM_IDS) {
    const meta = getItemMeta(id);
    const label = locale === 'zh' ? `${meta?.zhName ?? id} (${id})` : `${meta?.name ?? id} (${id})`;
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = label;
    ctrlTargetItem.appendChild(opt);
  }
  ctrlTargetItem.value = selected;
}

const demoForm = document.getElementById('demo-form') as HTMLFormElement;
const formResult = document.getElementById('form-result') as HTMLPreElement;
const btnAutoSolve = document.getElementById('btn-auto-solve') as HTMLButtonElement;

const packDropzone = document.getElementById('pack-dropzone') as HTMLElement;
const packFileInput = document.getElementById('pack-file-input') as HTMLInputElement;
const packStatus = document.getElementById('pack-status') as HTMLElement;
const btnResetPack = document.getElementById('btn-reset-pack') as HTMLButtonElement;
const btnCommunityPack = document.getElementById('btn-community-pack') as HTMLButtonElement;

const riskBadge = document.getElementById('risk-badge') as HTMLElement;
const riskMeterFill = document.getElementById('risk-meter-fill') as HTMLElement;
const riskMeterThumb = document.getElementById('risk-meter-thumb') as HTMLElement;
const mScore = document.getElementById('m-score') as HTMLElement;
const mInput = document.getElementById('m-input') as HTMLElement;
const mTrusted = document.getElementById('m-trusted') as HTMLElement;
const mActions = document.getElementById('m-actions') as HTMLElement;
const riskSignalsEl = document.getElementById('risk-signals') as HTMLUListElement;

const trackCanvas = document.getElementById('track-canvas') as HTMLCanvasElement;
const vizPointCount = document.getElementById('viz-point-count') as HTMLElement;
const vizAtlasMeta = document.getElementById('viz-atlas-meta') as HTMLElement;
const atlasPreview = document.getElementById('atlas-preview') as HTMLImageElement;

const inspectorOutput = document.getElementById('inspector-output') as HTMLPreElement;
const tabActionsCount = document.getElementById('tab-actions-count') as HTMLElement;
const btnCopyInspector = document.getElementById('btn-copy-inspector') as HTMLButtonElement;

const btnNavAiPrompt = document.getElementById('btn-nav-ai-prompt') as HTMLAnchorElement;
const aiAgentCard = document.getElementById('ai-agent-integration') as HTMLElement;
const aiPresetButtons = document.querySelectorAll<HTMLButtonElement>('[data-ai-preset]');
const aiPromptSyncMeta = document.getElementById('ai-prompt-sync-meta') as HTMLElement;
const aiPromptOutput = document.getElementById('ai-prompt-output') as HTMLPreElement;
const btnCopyAiPrompt = document.getElementById('btn-copy-ai-prompt') as HTMLButtonElement;
const aiCopyLabel = document.getElementById('ai-copy-label') as HTMLElement;

let activeTab: 'actions' | 'challenge' | 'embed' = 'actions';
let activeAiPreset: AiPromptPreset = 'auto';
let formResultPristine = true;
let copyResetTimer: ReturnType<typeof setTimeout> | null = null;
let aiCopyResetTimer: ReturnType<typeof setTimeout> | null = null;
let aiHighlightTimer: ReturnType<typeof setTimeout> | null = null;

type PackState =
  | { kind: 'community' }
  | { kind: 'default' }
  | { kind: 'auto'; count: number }
  | { kind: 'custom'; name: string; count: number }
  | { kind: 'error'; message: string };

let packState: PackState = { kind: initialPack === 'default' ? 'default' : 'community' };

function detectInitialLocale(): PlaygroundLocale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  const navLang = (navigator.language || 'zh').toLowerCase();
  return navLang.startsWith('zh') ? 'zh' : 'en';
}

let currentLocale: PlaygroundLocale = detectInitialLocale();

function t(): PlaygroundDict {
  return PLAYGROUND_I18N[currentLocale];
}

function syncEngineStatusPill(): void {
  const isRemote = ctrlMode.value === 'remote';
  engineStatusPill.className = `status-pill ${isRemote ? 'remote' : 'local'}`;
  engineStatusText.textContent = isRemote ? t().statusModeRemote : t().statusModeLocal;
}

function syncQuickToolbar(): void {
  const diff = ctrlDifficulty.value;
  quickDiffButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.quickDiff === diff);
  });
  quickThemeIcon.textContent = ctrlTheme.value === 'dark' ? '☾' : ctrlTheme.value === 'auto' ? '◐' : '☀';
}

function renderPackStatus(): void {
  const dict = t();
  packStatus.className = 'pack-status-pill';
  const remote = ctrlMode.value === 'remote';
  btnResetPack.disabled = remote;
  btnCommunityPack.disabled = remote;
  packFileInput.disabled = remote;
  if (remote) {
    packStatus.textContent = dict.packStatusRemote;
    return;
  }
  switch (packState.kind) {
    case 'community':
      packStatus.classList.add('custom');
      packStatus.textContent = dict.packStatusCommunity;
      break;
    case 'default':
      packStatus.textContent = dict.packStatusDefault;
      break;
    case 'auto':
      packStatus.classList.add('custom');
      packStatus.textContent = dict.packStatusAutoLoaded(packState.count);
      break;
    case 'custom':
      packStatus.classList.add('custom');
      packStatus.textContent = dict.packStatusCustomLoaded(packState.name, packState.count);
      break;
    case 'error':
      packStatus.classList.add('error');
      packStatus.textContent = dict.packStatusFailed(packState.message);
      break;
  }
}

function buildEmbedSnippet(): string {
  const endpoint = ctrlMode.value === 'remote'
    ? (ctrlEndpoint.value.trim() || 'https://captcha.example.com')
    : 'https://captcha.example.com';
  const difficulty = ctrlDifficulty.value;
  const hintMode = ctrlHint.value;
  const theme = ctrlTheme.value;
  const locale = currentLocale;

  const lines = [
    '<!-- Option 1: Plain HTML / CDN (zero bundler) -->',
    '<script src="https://cdn.jsdelivr.net/npm/@craftcha/widget/dist/craftcha-widget.iife.js" defer></script>',
    '',
    '<form action="/api/login" method="POST">',
    '  <input name="username" required />',
    '  <craftcha-widget',
    `    endpoint="${endpoint}"`,
    `    difficulty="${difficulty}"`,
    `    hint-mode="${hintMode}"`,
    `    theme="${theme}"`,
    `    locale="${locale}"`,
    '  ></craftcha-widget>',
    '  <button type="submit">Continue</button>',
    '</form>',
    '',
    '// Option 2: npm / Bundler (React, Vue, Svelte, Vite)',
    "// import '@craftcha/widget';",
    "// import '@craftcha/widget/jsx'; // TypeScript JSX types",
    '',
    '// Backend verification (@craftcha/server/client — zero runtime deps)',
    "// import { extractCraftchaToken, verifyCraftchaToken } from '@craftcha/server/client';",
    '// const res = await verifyCraftchaToken({',
    `//   endpoint: '${endpoint}',`,
    '//   secret: process.env.CRAFTCHA_SECRET!,',
    '//   token: extractCraftchaToken(formData),',
    '// });',
  ];
  return lines.join('\n');
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea copy fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function renderAiPrompt(): void {
  const difficulty = (ctrlDifficulty.value || 'medium') as Difficulty;
  const hintMode = (ctrlHint.value || 'name') as HintMode;
  const rawTheme = ctrlTheme.value;
  const theme: WidgetTheme = rawTheme === 'dark' || rawTheme === 'auto' ? rawTheme : 'light';
  const endpoint = ctrlMode.value === 'remote' ? ctrlEndpoint.value.trim() : undefined;

  aiPromptOutput.textContent = buildAiIntegrationPrompt({
    locale: currentLocale,
    preset: activeAiPreset,
    endpoint,
    difficulty,
    hintMode,
    theme,
    widgetLocale: currentLocale,
  });

  aiPromptSyncMeta.textContent = `${difficulty} · ${theme} · ${hintMode} · ${currentLocale}`;
  aiPresetButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.aiPreset === activeAiPreset);
  });
}

function spotlightAiCard(): void {
  aiAgentCard.classList.remove('spotlight');
  void aiAgentCard.offsetWidth;
  aiAgentCard.classList.add('spotlight');
  if (aiHighlightTimer) clearTimeout(aiHighlightTimer);
  aiHighlightTimer = setTimeout(() => {
    aiAgentCard.classList.remove('spotlight');
  }, 1500);
}

function applyLocale(locale: PlaygroundLocale, syncWidget = true): void {
  currentLocale = locale;
  const dict = t();

  document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
  document.title = dict.pageTitle;
  btnLangToggle.textContent = dict.langToggleLabel;
  ctrlLocale.value = locale;

  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage errors
  }

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as keyof PlaygroundDict;
    const val = dict[key];
    if (typeof val === 'string') el.textContent = val;
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const key = el.dataset.i18nHtml as keyof PlaygroundDict;
    const val = dict[key];
    if (typeof val === 'string') el.innerHTML = val;
  });

  if (formResultPristine) {
    formResult.textContent = dict.formResultIdle;
  }

  if (copyResetTimer) {
    clearTimeout(copyResetTimer);
    copyResetTimer = null;
    btnCopyInspector.classList.remove('copied');
  }
  if (aiCopyResetTimer) {
    clearTimeout(aiCopyResetTimer);
    aiCopyResetTimer = null;
    btnCopyAiPrompt.classList.remove('copied');
  }

  populateTargetItemSelect(locale);
  renderPackStatus();
  syncEngineStatusPill();
  syncQuickToolbar();
  renderAiPrompt();

  if (syncWidget) {
    widget.setAttribute('locale', locale);
  }
  updateHud(widget.getDebugSnapshot());
}

// Wire Local Engine transport into <craftcha-widget>
widget.setTransport({
  createChallenge: (req) => localService.createChallenge(req),
  verify: (req) => localService.verify(req),
});

function drawTrajectory(snap: WidgetDebugSnapshot): void {
  const ctx = trackCanvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = trackCanvas.clientWidth || 280;
  const cssH = trackCanvas.clientHeight || 168;
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (trackCanvas.width !== targetW || trackCanvas.height !== targetH) {
    trackCanvas.width = targetW;
    trackCanvas.height = targetH;
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  // Subtle blueprint coordinate grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 24; x < cssW; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, cssH);
    ctx.stroke();
  }
  for (let y = 24; y < cssH; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(cssW, y + 0.5);
    ctx.stroke();
  }

  const pts = decodePointerTrackForViz(snap.telemetry.pointerTrack);
  vizPointCount.textContent = `${pts.length} pts`;

  if (pts.length === 0) {
    ctx.fillStyle = '#64748b';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t().vizCanvasPlaceholder, cssW / 2, cssH / 2);
    ctx.restore();
    return;
  }

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const pad = 16;

  const mapX = (x: number) => pad + ((x - minX) / spanX) * (cssW - pad * 2);
  const mapY = (y: number) => pad + ((y - minY) / spanY) * (cssH - pad * 2);

  // Temporal gradient trajectory stroke
  const firstPt = pts[0];
  const lastPt = pts[pts.length - 1];
  if (firstPt && lastPt && pts.length > 1) {
    const grad = ctx.createLinearGradient(
      mapX(firstPt.x),
      mapY(firstPt.y),
      mapX(lastPt.x),
      mapY(lastPt.y),
    );
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(1, '#4ade80');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.75;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const px = mapX(p.x);
      const py = mapY(p.y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  // Highlight pointer down/up clicks
  for (const p of pts) {
    if (p.evt === 0 || p.evt === 2) {
      const cx = mapX(p.x);
      const cy = mapY(p.y);
      ctx.fillStyle = p.evt === 0 ? 'rgba(34, 197, 94, 0.25)' : 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.evt === 0 ? '#22c55e' : '#facc15';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function updateHud(snap: WidgetDebugSnapshot): void {
  const dict = t();
  const actionCount = snap.interaction?.actions.length ?? 0;

  mInput.textContent = snap.inputMode;
  mTrusted.textContent = snap.telemetry.trustedRatio.toFixed(2);
  mActions.textContent = String(actionCount);
  tabActionsCount.textContent = String(actionCount);

  if (snap.challenge?.atlas.image) {
    atlasPreview.src = snap.challenge.atlas.image;
    const tokenCount = Object.keys(snap.challenge.atlas.rects).length;
    vizAtlasMeta.textContent = `${tokenCount} sprites`;
  }

  drawTrajectory(snap);

  const ver: VerifyResponse | null = snap.lastVerifyResponse;
  if (ver && 'debug' in ver && ver.debug?.risk) {
    const risk = ver.debug.risk;
    const clampedScore = Math.max(0, Math.min(100, risk.riskScore));
    mScore.textContent = `${risk.riskScore}/100`;
    riskBadge.textContent =
      risk.decision === 'pass'
        ? dict.riskPass
        : risk.decision === 'escalate'
          ? dict.riskEscalate
          : dict.riskReject;
    riskBadge.className = `pill ${risk.decision}`;

    riskMeterFill.style.width = `${clampedScore}%`;
    riskMeterFill.className = `risk-meter-fill ${risk.decision}`;
    riskMeterThumb.style.left = `${clampedScore}%`;
    riskMeterThumb.className = `risk-meter-thumb ${risk.decision}`;

    if (risk.signals.length === 0) {
      const li = document.createElement('li');
      li.className = 'signal-item clean';
      li.textContent = dict.riskSignalsClean;
      riskSignalsEl.replaceChildren(li);
    } else {
      riskSignalsEl.replaceChildren(
        ...risk.signals.map((signal) => {
          const li = document.createElement('li');
          li.className = 'signal-item warn';

          const left = document.createElement('span');
          const code = document.createElement('span');
          code.className = 'signal-code';
          code.textContent = signal.code;
          left.appendChild(code);
          left.appendChild(document.createTextNode(` — ${signal.detail}`));

          const score = document.createElement('span');
          score.className = 'signal-score';
          score.textContent = `+${signal.score}`;

          li.appendChild(left);
          li.appendChild(score);
          return li;
        }),
      );
    }
  } else if (!ver) {
    mScore.textContent = '—';
    riskBadge.textContent = dict.riskPending;
    riskBadge.className = 'pill neutral';
    riskMeterFill.style.width = '0%';
    riskMeterFill.className = 'risk-meter-fill';
    riskMeterThumb.className = 'risk-meter-thumb hidden';

    const li = document.createElement('li');
    li.className = 'signal-item idle';
    li.textContent = dict.riskSignalsIdle;
    riskSignalsEl.replaceChildren(li);
  }

  if (activeTab === 'actions') {
    inspectorOutput.textContent = JSON.stringify(snap.interaction?.actions ?? [], null, 2);
  } else if (activeTab === 'embed') {
    inspectorOutput.textContent = buildEmbedSnippet();
  } else if (snap.challenge) {
    const redacted = {
      ...snap.challenge,
      challengeToken: snap.challenge.challengeToken ? '[redacted]' : undefined,
      atlas: {
        ...snap.challenge.atlas,
        image: `${snap.challenge.atlas.image.slice(0, 48)}... (${snap.challenge.atlas.image.length} chars)`,
      },
      previewMapEntries: Object.keys(snap.challenge.previewMap).length,
    };
    inspectorOutput.textContent = JSON.stringify(redacted, null, 2);
  }
}

widget.addEventListener('craftcha:statechange', (ev) => {
  updateHud((ev as CustomEvent<WidgetDebugSnapshot>).detail);
});

widget.addEventListener('craftcha:verified', () => {
  updateHud(widget.getDebugSnapshot());
});

widget.addEventListener('craftcha:error', () => {
  updateHud(widget.getDebugSnapshot());
});

widget.addEventListener('craftcha:escalated', () => {
  updateHud(widget.getDebugSnapshot());
});

// Topbar language switch & dropdown sync
btnLangToggle.addEventListener('click', () => {
  applyLocale(currentLocale === 'zh' ? 'en' : 'zh', true);
});

ctrlLocale.addEventListener('change', () => {
  const next: PlaygroundLocale = ctrlLocale.value === 'en' ? 'en' : 'zh';
  applyLocale(next, true);
});

// Quick Difficulty Segmented Control
quickDiffButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const diff = btn.dataset.quickDiff;
    if (!diff) return;
    ctrlDifficulty.value = diff;
    syncQuickToolbar();
    renderAiPrompt();
    widget.setAttribute('difficulty', diff);
    updateHud(widget.getDebugSnapshot());
  });
});

// Quick Theme Toggle
btnQuickTheme.addEventListener('click', () => {
  const nextTheme = ctrlTheme.value === 'dark' ? 'light' : 'dark';
  ctrlTheme.value = nextTheme;
  syncQuickToolbar();
  renderAiPrompt();
  widget.setAttribute('theme', nextTheme);
  updateHud(widget.getDebugSnapshot());
});

// Controls
ctrlMode.addEventListener('change', () => {
  const mode = ctrlMode.value;
  syncEngineStatusPill();
  renderPackStatus();
  if (mode === 'remote') {
    endpointWrap.classList.remove('hidden');
    widget.setAttribute('mode', 'remote');
    widget.setAttribute('endpoint', ctrlEndpoint.value.trim());
    btnAutoSolve.disabled = true;
  } else {
    endpointWrap.classList.add('hidden');
    widget.removeAttribute('endpoint');
    widget.setAttribute('mode', 'local');
    btnAutoSolve.disabled = false;
    void widget.reload();
  }
  renderAiPrompt();
  updateHud(widget.getDebugSnapshot());
});

ctrlEndpoint.addEventListener('input', () => {
  renderAiPrompt();
  if (activeTab === 'embed') {
    inspectorOutput.textContent = buildEmbedSnippet();
  }
});

ctrlEndpoint.addEventListener('change', () => {
  if (ctrlMode.value === 'remote') {
    widget.setAttribute('endpoint', ctrlEndpoint.value.trim());
  }
  renderAiPrompt();
  updateHud(widget.getDebugSnapshot());
});

ctrlDifficulty.addEventListener('change', () => {
  syncQuickToolbar();
  renderAiPrompt();
  widget.setAttribute('difficulty', ctrlDifficulty.value);
  updateHud(widget.getDebugSnapshot());
});

ctrlHint.addEventListener('change', () => {
  renderAiPrompt();
  widget.setAttribute('hint-mode', ctrlHint.value);
  updateHud(widget.getDebugSnapshot());
});

ctrlTheme.addEventListener('change', () => {
  syncQuickToolbar();
  renderAiPrompt();
  widget.setAttribute('theme', ctrlTheme.value);
  updateHud(widget.getDebugSnapshot());
});

ctrlTargetItem.addEventListener('change', () => {
  const val = ctrlTargetItem.value.trim();
  if (val) widget.setAttribute('target-item', val);
  else widget.removeAttribute('target-item');
});

// Tabs
document.querySelectorAll<HTMLButtonElement>('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    activeTab = tab === 'challenge' ? 'challenge' : tab === 'embed' ? 'embed' : 'actions';
    updateHud(widget.getDebugSnapshot());
  });
});

// Copy Inspector Output
btnCopyInspector.addEventListener('click', async () => {
  const content = inspectorOutput.textContent ?? '';
  if (!(await copyTextToClipboard(content))) return;
  btnCopyInspector.textContent = t().btnCopied;
  btnCopyInspector.classList.add('copied');
  if (copyResetTimer) clearTimeout(copyResetTimer);
  copyResetTimer = setTimeout(() => {
    btnCopyInspector.textContent = t().btnCopy;
    btnCopyInspector.classList.remove('copied');
  }, 1500);
});

// AI Agent Integration Prompt Preset & One-Click Copy
aiPresetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.dataset.aiPreset;
    if (preset !== 'auto' && preset !== 'standalone' && preset !== 'sdk') return;
    activeAiPreset = preset;
    renderAiPrompt();
  });
});

btnCopyAiPrompt.addEventListener('click', async () => {
  const content = aiPromptOutput.textContent ?? '';
  if (!(await copyTextToClipboard(content))) return;
  aiCopyLabel.textContent = t().btnCopiedAiPrompt;
  btnCopyAiPrompt.classList.add('copied');
  if (aiCopyResetTimer) clearTimeout(aiCopyResetTimer);
  aiCopyResetTimer = setTimeout(() => {
    aiCopyLabel.textContent = t().btnCopyAiPrompt;
    btnCopyAiPrompt.classList.remove('copied');
  }, 1800);
});

btnNavAiPrompt.addEventListener('click', (ev) => {
  ev.preventDefault();
  aiAgentCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  spotlightAiCard();
  if (window.location.hash !== '#ai-agent-integration') {
    history.replaceState(null, '', '#ai-agent-integration');
  }
});

// Form submit + /siteverify demo
demoForm.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  formResultPristine = false;
  const fd = new FormData(demoForm);
  const username = String(fd.get('username') ?? '');
  const token = String(fd.get('craftcha-response') ?? '');

  if (!token) {
    formResult.textContent = t().formNoToken;
    return;
  }

  if (ctrlMode.value === 'local') {
    const sv = await localService.siteverify({ secret: LOCAL_SECRET, token });
    formResult.textContent = JSON.stringify(
      { submittedForm: { username, 'craftcha-response': '[redacted]' }, siteverify: sv },
      null,
      2,
    );
  } else {
    formResult.textContent = JSON.stringify(
      {
        submittedForm: { username, 'craftcha-response': '[redacted]' },
        note: t().formRemoteNote,
      },
      null,
      2,
    );
  }
});

// Local-only recipe preview: never send simulated evidence to the verifier.
btnAutoSolve.addEventListener('click', async () => {
  const snap = widget.getDebugSnapshot();
  if (!snap.challenge) return;
  const plan = localService.getDebugPlan(snap.challenge.challengeId);
  if (!plan) return;
  const solved = solveChallenge(plan);
  if (!solved.solvable) return;

  formResultPristine = false;
  // A recipe preview is not a human verification. Do not fabricate evidence or issue a pass token.
  formResult.textContent = JSON.stringify(
    {
      autoSolverDemo: true,
      recipeSolvable: solved.solvable,
      steps: plan.steps.map((step) => ({ recipe: step.recipeId, count: step.craftTimes })),
      verification: 'preview-only',
      passTokenIssued: false,
    },
    null,
    2,
  );
});

// Custom Minecraft .zip / .jar Resource Pack Loader
async function handlePackFile(file: File): Promise<void> {
  if (ctrlMode.value === 'remote') return;
  try {
    const buf = new Uint8Array(await file.arrayBuffer());
    const loaded = loadMinecraftZipResourcePack(buf, file.name);
    localService.setResourcePack(loaded.provider);
    packState = { kind: 'custom', name: file.name, count: loaded.loadedTextures };
    renderPackStatus();
    await widget.reload();
  } catch (err) {
    packState = { kind: 'error', message: err instanceof Error ? err.message : String(err) };
    renderPackStatus();
  }
}

packDropzone.addEventListener('click', () => packFileInput.click());
packFileInput.addEventListener('change', () => {
  const file = packFileInput.files?.[0];
  if (file) void handlePackFile(file);
});

packDropzone.addEventListener('dragover', (ev) => {
  ev.preventDefault();
  packDropzone.classList.add('dragover');
});
packDropzone.addEventListener('dragleave', () => {
  packDropzone.classList.remove('dragover');
});
packDropzone.addEventListener('drop', (ev) => {
  ev.preventDefault();
  packDropzone.classList.remove('dragover');
  const file = ev.dataTransfer?.files?.[0];
  if (file) void handlePackFile(file);
});

btnCommunityPack.addEventListener('click', async () => {
  localService.setResourcePack(new CommunityPackProvider());
  packState = { kind: 'community' };
  renderPackStatus();
  await widget.reload();
});

btnResetPack.addEventListener('click', async () => {
  localService.setResourcePack(new DefaultPackProvider());
  packState = { kind: 'default' };
  renderPackStatus();
  await widget.reload();
});

// Auto-load local gitignored Minecraft pack (apps/playground/public/mc-pack.zip) if present
async function tryAutoLoadLocalMcPack(): Promise<void> {
  if (initialPack !== 'local-mc') return;
  try {
    const res = await fetch('./mc-pack.zip', { cache: 'no-store' });
    if (!res.ok) return;
    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('text/html')) return;
    const buf = new Uint8Array(await res.arrayBuffer());
    // Verify ZIP magic bytes (PK\x03\x04) so SPA HTML fallbacks are ignored
    if (buf.length < 4 || buf[0] !== 0x50 || buf[1] !== 0x4b || buf[2] !== 0x03 || buf[3] !== 0x04) {
      return;
    }
    const loaded = loadMinecraftZipResourcePack(buf, 'Minecraft Vanilla (Local Cache)');
    localService.setResourcePack(loaded.provider);
    packState = { kind: 'auto', count: loaded.loadedTextures };
    renderPackStatus();
    await widget.reload();
  } catch {
    // Gracefully keep the community pack when the explicitly requested local pack is absent
  }
}

window.addEventListener('resize', () => {
  drawTrajectory(widget.getDebugSnapshot());
});

// Initialize full-page i18n and sync widget locale on startup
applyLocale(currentLocale, true);
if (window.location.hash === '#ai-agent-integration') {
  requestAnimationFrame(() => {
    aiAgentCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    spotlightAiCard();
  });
}
if (import.meta.env.DEV) void tryAutoLoadLocalMcPack();
