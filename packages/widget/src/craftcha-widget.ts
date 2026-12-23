import type {
  ChallengeRequest,
  ChallengeResponse,
  Difficulty,
  HintMode,
  SlotRef,
  VerifyRequest,
  VerifyResponse,
} from '@craftcha/core';
import { WorkbenchInteractionController, type InteractionSnapshot } from './interaction.js';
import { buildSpriteStyle } from './renderer.js';
import { WIDGET_STYLES } from './styles.js';
import { TelemetryCollector } from './telemetry.js';

export interface CraftchaTransport {
  createChallenge(req: ChallengeRequest): Promise<ChallengeResponse>;
  verify(req: VerifyRequest): Promise<VerifyResponse>;
}

export class HttpCraftchaTransport implements CraftchaTransport {
  constructor(private readonly endpoint: string) {}
  private url(path: string): string { return `${this.endpoint.replace(/\/+$/, '')}${path}`; }
  public async createChallenge(req: ChallengeRequest): Promise<ChallengeResponse> {
    const res = await fetch(this.url('/v1/captcha/challenge'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
    if (!res.ok) throw new Error(`Challenge request failed (${res.status})`);
    return (await res.json()) as ChallengeResponse;
  }
  public async verify(req: VerifyRequest): Promise<VerifyResponse> {
    const res = await fetch(this.url('/v1/captcha/verify'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
    if (!res.ok && res.status !== 429) throw new Error(`Verify request failed (${res.status})`);
    return (await res.json()) as VerifyResponse;
  }
}

export interface WidgetDebugSnapshot {
  readonly challenge: ChallengeResponse | null;
  readonly interaction: InteractionSnapshot | null;
  readonly telemetry: ReturnType<TelemetryCollector['snapshot']>;
  readonly inputMode: ReturnType<TelemetryCollector['getInputMode']>;
  readonly lastVerifyResponse: VerifyResponse | null;
}

const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

export class CraftchaWidgetElement extends BaseHTMLElement {
  public static observedAttributes = ['endpoint', 'difficulty', 'hint-mode', 'locale', 'theme', 'mode'];

  private readonly shadow: ShadowRoot;
  private readonly telemetry = new TelemetryCollector();
  private controller: WorkbenchInteractionController | null = null;
  private challenge: ChallengeResponse | null = null;
  private localTransport: CraftchaTransport | null = null;
  private lastVerifyResponse: VerifyResponse | null = null;
  private statusKind: 'idle' | 'loading' | 'passed' | 'error' | 'escalated' = 'idle';
  private statusText = 'Craft the target item to verify';
  private showHint = false;
  private hiddenInput: HTMLInputElement | null = null;

  private isDraggingSplit = false;
  private dragButton: 0 | 2 = 0;
  private dragSlots: SlotRef[] = [];

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  public connectedCallback(): void {
    this.render();
    if (this.getAttribute('mode') !== 'local' && this.getAttribute('endpoint')) void this.reload();
    else if (this.localTransport && !this.challenge) void this.reload();
  }

  public attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    if (name === 'difficulty' || name === 'hint-mode' || name === 'locale' || name === 'endpoint') {
      if (this.isConnected && (this.localTransport || this.getAttribute('endpoint'))) void this.reload();
    } else this.render();
  }

  public setTransport(transport: CraftchaTransport): void {
    this.localTransport = transport;
    if (this.isConnected) void this.reload();
  }

  private getTransport(): CraftchaTransport | null {
    if (this.getAttribute('mode') === 'local' && this.localTransport) return this.localTransport;
    const ep = this.getAttribute('endpoint');
    if (ep) return new HttpCraftchaTransport(ep);
    return this.localTransport;
  }

  public async reload(): Promise<void> {
    const transport = this.getTransport();
    if (!transport) {
      this.statusKind = 'error';
      this.statusText = 'No endpoint or local engine configured';
      this.render();
      return;
    }
    this.statusKind = 'loading';
    this.statusText = 'Loading crafting challenge...';
    this.lastVerifyResponse = null;
    this.clearFormInput();
    this.render();
    try {
      const difficulty = (this.getAttribute('difficulty') as Difficulty | null) ?? 'medium';
      const hintMode = (this.getAttribute('hint-mode') as HintMode | null) ?? 'name';
      const locale = (this.getAttribute('locale') as 'en' | 'zh' | null) ?? 'zh';
      this.applyChallenge(await transport.createChallenge({ difficulty, hintMode, locale }));
    } catch (err) {
      this.statusKind = 'error';
      this.statusText = err instanceof Error ? err.message : 'Failed to load challenge';
      this.dispatchEvent(new CustomEvent('craftcha:error', { detail: { error: this.statusText }, bubbles: true, composed: true }));
      this.render();
    }
  }

  public applyChallenge(challenge: ChallengeResponse): void {
    this.challenge = challenge;
    this.controller = new WorkbenchInteractionController(challenge);
    this.telemetry.reset();
    this.statusKind = 'idle';
    this.statusText = this.getAttribute('locale') === 'en' ? 'Craft the target item into your inventory' : '请将目标物品合成到物品栏中';
    this.render();
    this.emitStateChange();
  }

  public async resetGrid(): Promise<void> {
    if (!this.controller) return;
    await this.controller.handleReturnAll(this.telemetry.getElapsedMs());
    this.render();
    this.emitStateChange();
  }

  public getDebugSnapshot(): WidgetDebugSnapshot {
    return {
      challenge: this.challenge,
      interaction: this.controller ? this.controller.snapshot() : null,
      telemetry: this.telemetry.snapshot(),
      inputMode: this.telemetry.getInputMode(),
      lastVerifyResponse: this.lastVerifyResponse,
    };
  }

  public async submitVerification(): Promise<void> {
    const transport = this.getTransport();
    if (!transport || !this.challenge || !this.controller) return;
    const snap = this.controller.snapshot();
    this.statusKind = 'loading';
    this.statusText = this.getAttribute('locale') === 'en' ? 'Verifying...' : '正在校验合成与行为...';
    this.render();

    const req: VerifyRequest = {
      challengeId: this.challenge.challengeId,
      ...(this.challenge.challengeToken ? { challengeToken: this.challenge.challengeToken } : {}),
      inputMode: this.telemetry.getInputMode(),
      viewport: {
        w: typeof window !== 'undefined' ? window.innerWidth : 1280,
        h: typeof window !== 'undefined' ? window.innerHeight : 720,
        dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      },
      actions: snap.actions,
      telemetry: this.telemetry.snapshot(),
    };

    try {
      const res = await transport.verify(req);
      this.lastVerifyResponse = res;
      if (res.status === 'passed') {
        this.statusKind = 'passed';
        this.statusText = this.getAttribute('locale') === 'en' ? 'Verified!' : '人机验证已通过';
        this.injectFormToken(res.passToken);
        this.dispatchEvent(new CustomEvent('craftcha:verified', { detail: { passToken: res.passToken, expiresIn: res.expiresIn, debug: res.debug }, bubbles: true, composed: true }));
      } else if (res.status === 'escalate') {
        this.dispatchEvent(new CustomEvent('craftcha:escalated', { detail: { reason: res.reason, nextChallenge: res.nextChallenge, debug: res.debug }, bubbles: true, composed: true }));
        this.applyChallenge(res.nextChallenge);
        this.statusKind = 'escalated';
        this.statusText = this.getAttribute('locale') === 'en' ? 'Extra check required — harder recipe loaded' : '风控触发加难验证，请完成新配方';
      } else {
        this.statusKind = 'error';
        this.statusText = res.message ?? `Verification failed (${res.errorCode})`;
        this.dispatchEvent(new CustomEvent('craftcha:error', { detail: { errorCode: res.errorCode, message: res.message, debug: res.debug }, bubbles: true, composed: true }));
      }
    } catch (err) {
      this.statusKind = 'error';
      this.statusText = err instanceof Error ? err.message : 'Verification request error';
      this.dispatchEvent(new CustomEvent('craftcha:error', { detail: { error: this.statusText }, bubbles: true, composed: true }));
    }
    this.render();
    this.emitStateChange();
  }

  private injectFormToken(token: string): void {
    const form = this.closest('form');
    if (!form) return;
    if (!this.hiddenInput || !form.contains(this.hiddenInput)) {
      this.hiddenInput = document.createElement('input');
      this.hiddenInput.type = 'hidden';
      this.hiddenInput.name = 'craftcha-response';
      form.appendChild(this.hiddenInput);
    }
    this.hiddenInput.value = token;
  }

  private clearFormInput(): void { if (this.hiddenInput) this.hiddenInput.value = ''; }
  private emitStateChange(): void { this.dispatchEvent(new CustomEvent('craftcha:statechange', { detail: this.getDebugSnapshot(), bubbles: true, composed: true })); }

  private recordSlotRelativeHit(el: Element, ev: PointerEvent | MouseEvent, slot: string): void {
    const rect = el.getBoundingClientRect();
    const rx = rect.width > 0 ? (ev.clientX - rect.left) / rect.width : 0.5;
    const ry = rect.height > 0 ? (ev.clientY - rect.top) / rect.height : 0.5;
    this.telemetry.recordSlotHit(slot, rx, ry, ev.isTrusted);
  }

  private bindEvents(root: HTMLElement): void {
    root.addEventListener('pointermove', (ev) => {
      const rect = root.getBoundingClientRect();
      this.telemetry.recordPointer(1, ev.clientX - rect.left, ev.clientY - rect.top, ev.isTrusted, ev.pointerType);
    });
    root.addEventListener('pointerdown', (ev) => {
      const rect = root.getBoundingClientRect();
      this.telemetry.recordPointer(0, ev.clientX - rect.left, ev.clientY - rect.top, ev.isTrusted, ev.pointerType);
    });
    root.addEventListener('pointerup', async (ev) => {
      const rect = root.getBoundingClientRect();
      this.telemetry.recordPointer(2, ev.clientX - rect.left, ev.clientY - rect.top, ev.isTrusted, ev.pointerType);
      if (this.isDraggingSplit && this.controller) {
        const targets = [...this.dragSlots];
        const mode = this.dragButton === 2 ? 'single' : 'even';
        this.isDraggingSplit = false; this.dragSlots = [];
        if (targets.length >= 2) {
          await this.controller.handleSplitDrag(targets, mode, this.telemetry.getElapsedMs());
          this.render(); this.emitStateChange();
        }
      }
    });
    root.addEventListener('contextmenu', (ev) => ev.preventDefault());

    root.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
      const slotRef = el.dataset.slot as SlotRef;
      el.addEventListener('pointerdown', async (ev) => {
        if (!this.controller || this.statusKind === 'passed') return;
        this.recordSlotRelativeHit(el, ev, slotRef);
        if (ev.pointerType === 'touch') {
          ev.preventDefault();
          await this.controller.handleTouchTap(slotRef, this.telemetry.getElapsedMs());
          this.render(); this.emitStateChange();
          return;
        }
        if (this.controller.getHeld() && (ev.button === 0 || ev.button === 2)) {
          this.isDraggingSplit = true;
          this.dragButton = ev.button === 2 ? 2 : 0;
          this.dragSlots = [slotRef];
        }
      });
      el.addEventListener('pointerenter', () => {
        if (this.isDraggingSplit && !this.dragSlots.includes(slotRef)) {
          this.dragSlots.push(slotRef);
          el.classList.add('drag-over');
        }
      });
      el.addEventListener('click', async (ev) => {
        if (!this.controller || this.statusKind === 'passed' || this.telemetry.getInputMode() === 'touch' || this.dragSlots.length >= 2) return;
        this.recordSlotRelativeHit(el, ev, slotRef);
        await this.controller.handleLeftClick(slotRef, this.telemetry.getElapsedMs(), ev.shiftKey);
        this.render(); this.emitStateChange();
      });
      el.addEventListener('contextmenu', async (ev) => {
        ev.preventDefault();
        if (!this.controller || this.statusKind === 'passed' || this.dragSlots.length >= 2) return;
        this.recordSlotRelativeHit(el, ev, slotRef);
        await this.controller.handleRightClick(slotRef, this.telemetry.getElapsedMs());
        this.render(); this.emitStateChange();
      });
    });

    const outEl = root.querySelector<HTMLElement>('[data-output]');
    if (outEl) {
      outEl.addEventListener('click', async (ev) => {
        if (!this.controller || this.statusKind === 'passed') return;
        this.recordSlotRelativeHit(outEl, ev, 'output');
        const crafted = await this.controller.handleCraftTake(this.telemetry.getElapsedMs(), ev.shiftKey);
        this.render(); this.emitStateChange();
        if (crafted && this.controller.isTargetCrafted()) await this.submitVerification();
      });
    }

    root.querySelector('[data-action="reload"]')?.addEventListener('click', () => void this.reload());
    root.querySelector('[data-action="reset"]')?.addEventListener('click', () => void this.resetGrid());
    root.querySelector('[data-action="hint"]')?.addEventListener('click', () => { this.showHint = !this.showHint; this.render(); });
    root.querySelector('[data-action="touch-mode"]')?.addEventListener('click', () => {
      if (!this.controller) return;
      this.controller.setTouchPlaceMode(this.controller.getTouchPlaceMode() === 'one' ? 'all' : 'one');
      this.render();
    });
    root.querySelector('[data-action="verify"]')?.addEventListener('click', () => void this.submitVerification());
  }

  private render(): void {
    const chg = this.challenge;
    const snap = this.controller?.snapshot() ?? null;
    const isEn = this.getAttribute('locale') === 'en';
    const targetIconStyle = chg ? buildSpriteStyle(chg.atlas, chg.target.token, 34) : '';

    const gridHtml = Array.from({ length: 9 }, (_, i) => {
      const ref = `grid:${i}` as SlotRef;
      const stack = snap?.grid[i] ?? null;
      const sprite = stack && chg ? `<div class="cc-sprite" style="${buildSpriteStyle(chg.atlas, stack.token, 34)}"></div>` : '';
      const count = stack && stack.count > 1 ? `<span class="cc-count">${stack.count}</span>` : '';
      return `<div class="cc-slot ${snap?.held?.from === ref ? 'held' : ''}" data-slot="${ref}">${sprite}${count}</div>`;
    }).join('');

    const invHtml = Array.from({ length: 9 }, (_, i) => {
      const ref = `inv:${i}` as SlotRef;
      const stack = snap?.inventory[i] ?? null;
      const sprite = stack && chg ? `<div class="cc-sprite" style="${buildSpriteStyle(chg.atlas, stack.token, 32)}"></div>` : '';
      const count = stack && stack.count > 1 ? `<span class="cc-count">${stack.count}</span>` : '';
      return `<div class="cc-slot ${snap?.held?.from === ref ? 'held' : ''}" data-slot="${ref}">${sprite}${count}</div>`;
    }).join('');

    const preview = snap?.preview ?? null;
    const outSprite = preview && chg ? `<div class="cc-sprite" style="${buildSpriteStyle(chg.atlas, preview.token, 40)}"></div>` : '';
    const outCount = preview && preview.count > 1 ? `<span class="cc-count">${preview.count}</span>` : '';
    const diffLabel = chg?.difficulty ?? 'medium';
    const targetName = chg?.target.hintLabel ?? (isEn ? 'Mystery Item' : '神秘物品');

    const hintHtml = this.showHint
      ? `<div class="cc-hint-strip">${
          chg?.target.recipeStepsHint?.length
            ? `${isEn ? 'Chain' : '合成链'}: ${chg.target.recipeStepsHint.join(' → ')}`
            : isEn ? 'Left-click: pick/place · Right-click: place 1 / split half · Drag: split across slots'
              : '左键：拿起/放入整组 · 右键：单放1个/拆半 · 拖拽：均分或逐格放置 · Shift+点击：快速合成'
        }</div>`
      : '';

    const touchLabel = snap?.touchPlaceMode === 'all' ? (isEn ? 'Tap: All' : '点放: 全部') : (isEn ? 'Tap: 1' : '点放: 1个');

    this.shadow.innerHTML = `
      <style>${WIDGET_STYLES}</style>
      <div class="cc-root">
        <div class="cc-header">
          <div class="cc-target-wrap">
            <div class="cc-target-icon">${targetIconStyle ? `<div class="cc-sprite" style="${targetIconStyle}"></div>` : ''}</div>
            <div class="cc-target-meta">
              <div class="cc-target-title">${isEn ? 'Craft' : '合成目标'}: ${targetName} ×${chg?.target.count ?? 1}</div>
              <div class="cc-badges">
                <span class="cc-badge ${diffLabel}">${diffLabel}</span>
                <span>${snap?.held ? (isEn ? `Holding ×${snap.held.qty}` : `手持 ×${snap.held.qty}`) : (isEn ? 'Workbench' : '工作台')}</span>
              </div>
            </div>
          </div>
          <div class="cc-actions-bar">
            <button type="button" class="cc-icon-btn" data-action="hint" title="${isEn ? 'Controls / Hint' : '操作提示'}">?</button>
            <button type="button" class="cc-icon-btn" data-action="reset" title="${isEn ? 'Return grid items' : '收回网格材料'}">↩</button>
            <button type="button" class="cc-icon-btn" data-action="reload" title="${isEn ? 'New challenge' : '换一题'}">↻</button>
          </div>
        </div>
        <div class="cc-workbench">
          <div class="cc-grid-3x3">${gridHtml}</div>
          <div class="cc-arrow">➜</div>
          <div class="cc-slot output-slot ${preview ? 'ready' : ''}" data-output="true" title="${isEn ? 'Click to craft' : '点击取出合成产物'}">${outSprite}${outCount}</div>
        </div>
        <div class="cc-inv-label">
          <span>${isEn ? 'Inventory' : '物品栏'}</span>
          <button type="button" class="cc-touch-toggle" data-action="touch-mode">${touchLabel}</button>
        </div>
        <div class="cc-inventory">${invHtml}</div>
        ${hintHtml}
        <div class="cc-footer">
          <div class="cc-status ${this.statusKind}">${this.statusText}</div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${snap?.targetCrafted && this.statusKind !== 'passed' ? `<button type="button" class="cc-verify-btn" data-action="verify">${isEn ? 'Verify' : '提交'}</button>` : ''}
            <span class="cc-brand">CRAFTCHA</span>
          </div>
        </div>
      </div>
    `;
    const root = this.shadow.querySelector<HTMLElement>('.cc-root');
    if (root) this.bindEvents(root);
  }
}

export function registerCraftchaWidget(tagName = 'craftcha-widget'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, CraftchaWidgetElement);
  }
}
