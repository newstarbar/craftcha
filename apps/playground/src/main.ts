import { getItemMeta, RECIPES_BY_OUTPUT, solveChallenge, type VerifyResponse } from '@craftcha/core';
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
import { PLAYGROUND_I18N, type PlaygroundDict, type PlaygroundLocale } from './i18n.js';

const LOCAL_SECRET = 'playground_local_secret';
const LOCALE_STORAGE_KEY = 'craftcha-playground-locale';

const localService = new CraftchaService({
  secret: LOCAL_SECRET,
  mode: 'stateful',
  debug: true,
});

const widget = document.getElementById('widget') as CraftchaWidgetElement;
const btnLangToggle = document.getElementById('btn-lang-toggle') as HTMLButtonElement;
const ctrlMode = document.getElementById('ctrl-mode') as HTMLSelectElement;
const endpointWrap = document.getElementById('endpoint-wrap') as HTMLElement;
const ctrlEndpoint = document.getElementById('ctrl-endpoint') as HTMLInputElement;
const ctrlDifficulty = document.getElementById('ctrl-difficulty') as HTMLSelectElement;
const ctrlHint = document.getElementById('ctrl-hint') as HTMLSelectElement;
const ctrlTheme = document.getElementById('ctrl-theme') as HTMLSelectElement;
const ctrlLocale = document.getElementById('ctrl-locale') as HTMLSelectElement;
const ctrlTargetItem = document.getElementById('ctrl-target-item') as HTMLSelectElement;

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

const riskBadge = document.getElementById('risk-badge') as HTMLElement;
const mScore = document.getElementById('m-score') as HTMLElement;
const mInput = document.getElementById('m-input') as HTMLElement;
const mTrusted = document.getElementById('m-trusted') as HTMLElement;
const mActions = document.getElementById('m-actions') as HTMLElement;
const riskSignalsEl = document.getElementById('risk-signals') as HTMLUListElement;

const trackCanvas = document.getElementById('track-canvas') as HTMLCanvasElement;
const atlasPreview = document.getElementById('atlas-preview') as HTMLImageElement;
const inspectorOutput = document.getElementById('inspector-output') as HTMLPreElement;

let activeTab: 'actions' | 'challenge' = 'actions';
let formResultPristine = true;

type PackState =
  | { kind: 'default' }
  | { kind: 'auto'; count: number }
  | { kind: 'custom'; name: string; count: number }
  | { kind: 'error'; message: string };

let packState: PackState = { kind: 'default' };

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

function renderPackStatus(): void {
  const dict = t();
  switch (packState.kind) {
    case 'default':
      packStatus.textContent = dict.packStatusDefault;
      break;
    case 'auto':
      packStatus.textContent = dict.packStatusAutoLoaded(packState.count);
      break;
    case 'custom':
      packStatus.textContent = dict.packStatusCustomLoaded(packState.name, packState.count);
      break;
    case 'error':
      packStatus.textContent = dict.packStatusFailed(packState.message);
      break;
  }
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

  populateTargetItemSelect(locale);
  renderPackStatus();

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
  const w = trackCanvas.width;
  const h = trackCanvas.height;
  ctx.clearRect(0, 0, w, h);

  const pts = decodePointerTrackForViz(snap.telemetry.pointerTrack);
  if (pts.length === 0) {
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(t().vizCanvasPlaceholder, 12, h / 2);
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

  const mapX = (x: number) => pad + ((x - minX) / spanX) * (w - pad * 2);
  const mapY = (y: number) => pad + ((y - minY) / spanY) * (h - pad * 2);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = mapX(p.x);
    const py = mapY(p.y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Highlight down/up clicks
  for (const p of pts) {
    if (p.evt === 0 || p.evt === 2) {
      ctx.fillStyle = p.evt === 0 ? '#22c55e' : '#facc15';
      ctx.beginPath();
      ctx.arc(mapX(p.x), mapY(p.y), 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function updateHud(snap: WidgetDebugSnapshot): void {
  const dict = t();
  mInput.textContent = snap.inputMode;
  mTrusted.textContent = snap.telemetry.trustedRatio.toFixed(2);
  mActions.textContent = String(snap.interaction?.actions.length ?? 0);

  if (snap.challenge?.atlas.image) {
    atlasPreview.src = snap.challenge.atlas.image;
  }

  drawTrajectory(snap);

  const ver: VerifyResponse | null = snap.lastVerifyResponse;
  if (ver && 'debug' in ver && ver.debug?.risk) {
    const risk = ver.debug.risk;
    mScore.textContent = `${risk.riskScore}/100`;
    riskBadge.textContent =
      risk.decision === 'pass'
        ? dict.riskPass
        : risk.decision === 'escalate'
          ? dict.riskEscalate
          : dict.riskReject;
    riskBadge.className = `pill ${risk.decision}`;

    if (risk.signals.length === 0) {
      riskSignalsEl.innerHTML = `<li style="color:#4ade80;">${dict.riskSignalsClean}</li>`;
    } else {
      riskSignalsEl.innerHTML = risk.signals
        .map((s) => `<li><strong>${s.code}</strong> (+${s.score}): ${s.detail}</li>`)
        .join('');
    }
  } else if (!ver) {
    mScore.textContent = '—';
    riskBadge.textContent = dict.riskPending;
    riskBadge.className = 'pill neutral';
    riskSignalsEl.innerHTML = `<li class="muted">${dict.riskSignalsIdle}</li>`;
  }

  if (activeTab === 'actions') {
    inspectorOutput.textContent = JSON.stringify(snap.interaction?.actions ?? [], null, 2);
  } else if (snap.challenge) {
    const redacted = {
      ...snap.challenge,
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

// Controls
ctrlMode.addEventListener('change', () => {
  const mode = ctrlMode.value;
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
});

ctrlEndpoint.addEventListener('change', () => {
  if (ctrlMode.value === 'remote') {
    widget.setAttribute('endpoint', ctrlEndpoint.value.trim());
  }
});

ctrlDifficulty.addEventListener('change', () => {
  widget.setAttribute('difficulty', ctrlDifficulty.value);
});

ctrlHint.addEventListener('change', () => {
  widget.setAttribute('hint-mode', ctrlHint.value);
});

ctrlTheme.addEventListener('change', () => {
  widget.setAttribute('theme', ctrlTheme.value);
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
    activeTab = btn.dataset.tab === 'challenge' ? 'challenge' : 'actions';
    updateHud(widget.getDebugSnapshot());
  });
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
      { submittedForm: { username, 'craftcha-response': `${token.slice(0, 36)}...` }, siteverify: sv },
      null,
      2
    );
  } else {
    formResult.textContent = JSON.stringify(
      {
        submittedForm: { username, 'craftcha-response': token },
        note: t().formRemoteNote,
      },
      null,
      2
    );
  }
});

// Auto-solve demo (Local Mode only, uses debug plan + solver to simulate verification)
btnAutoSolve.addEventListener('click', async () => {
  const snap = widget.getDebugSnapshot();
  if (!snap.challenge) return;
  const plan = localService.getDebugPlan(snap.challenge.challengeId);
  if (!plan) return;
  const solved = solveChallenge(plan);
  if (!solved.solvable) return;

  formResultPristine = false;
  const res = await localService.verify({
    challengeId: snap.challenge.challengeId,
    inputMode: 'touch',
    viewport: { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1 },
    actions: solved.actions,
    telemetry: {
      renderedAt: Date.now() - 2400,
      firstInteractMs: 420,
      trustedRatio: 1.0,
      slotHits: [
        { slot: 'inv:0', rx: 0.37, ry: 0.61, t: 440 },
        { slot: 'grid:4', rx: 0.59, ry: 0.42, t: 780 },
        { slot: 'output', rx: 0.46, ry: 0.53, t: 1120 },
      ],
      pointerTrack: [],
    },
  });

  formResult.textContent = JSON.stringify(
    {
      autoSolverDemo: true,
      steps: plan.steps.map((s) => `${s.recipeId} ×${s.craftTimes}`),
      verifyResult: res,
    },
    null,
    2
  );
  if (res.status === 'passed') {
    let hidden = demoForm.querySelector<HTMLInputElement>('input[name="craftcha-response"]');
    if (!hidden) {
      hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.name = 'craftcha-response';
      demoForm.appendChild(hidden);
    }
    hidden.value = res.passToken;
  }
});

// Custom Minecraft .zip / .jar Resource Pack Loader
async function handlePackFile(file: File): Promise<void> {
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

btnResetPack.addEventListener('click', async () => {
  localService.setResourcePack(new DefaultPackProvider());
  packState = { kind: 'default' };
  renderPackStatus();
  await widget.reload();
});

// Auto-load local gitignored Minecraft pack (apps/playground/public/mc-pack.zip) if present
async function tryAutoLoadLocalMcPack(): Promise<void> {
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
    // Gracefully stay on CC0-1.0 Default Procedural Pack when mc-pack.zip is absent
  }
}

// Initialize full-page i18n and sync widget locale on startup
applyLocale(currentLocale, true);
void tryAutoLoadLocalMcPack();
