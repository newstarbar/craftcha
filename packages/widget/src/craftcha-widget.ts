import type {
  ChallengeRequest,
  ChallengeResponse,
  Difficulty,
  HintMode,
  SlotRef,
  VerifyRequest,
  VerifyResponse,
} from '@craftcha/core';
import {
  WorkbenchInteractionController,
  type ClientStack,
  type DragSplitPreview,
  type InteractionSnapshot,
} from './interaction.js';
import { buildSpriteStyle } from './renderer.js';
import { WIDGET_STYLES } from './styles.js';
import { TelemetryCollector } from './telemetry.js';

export type DeviceMode = 'desktop' | 'mobile';
export type CraftchaTheme = 'light' | 'dark' | 'auto';
export type CraftchaMode = 'remote' | 'local';
export type CraftchaLocale = 'en' | 'zh';
export type CraftchaWidgetStatus = 'idle' | 'loading' | 'verifying' | 'passed' | 'error' | 'escalated';

export interface CraftchaVerifiedDetail {
  readonly passToken: string;
  readonly expiresIn: number;
  readonly debug?: Extract<VerifyResponse, { status: 'passed' }>['debug'];
}

export interface CraftchaEscalatedDetail {
  readonly reason: 'risk_elevated';
  readonly nextChallenge: ChallengeResponse;
  readonly debug?: Extract<VerifyResponse, { status: 'escalate' }>['debug'];
}

export interface CraftchaErrorDetail {
  readonly error?: string;
  readonly errorCode?: Extract<VerifyResponse, { status: 'failed' }>['errorCode'];
  readonly message?: string;
  readonly debug?: Extract<VerifyResponse, { status: 'failed' }>['debug'];
}

export interface CraftchaWidgetEventMap {
  'craftcha:verified': CustomEvent<CraftchaVerifiedDetail>;
  'craftcha:escalated': CustomEvent<CraftchaEscalatedDetail>;
  'craftcha:error': CustomEvent<CraftchaErrorDetail>;
  'craftcha:statechange': CustomEvent<WidgetDebugSnapshot>;
}

export interface CraftchaWidgetAttributes {
  endpoint?: string;
  mode?: CraftchaMode;
  difficulty?: Difficulty;
  'hint-mode'?: HintMode;
  theme?: CraftchaTheme;
  locale?: CraftchaLocale;
  'target-item'?: string;
  'response-name'?: string;
  'auto-load'?: 'true' | 'false' | '';
}

export interface CraftchaTransport {
  createChallenge(req: ChallengeRequest): Promise<ChallengeResponse>;
  verify(req: VerifyRequest): Promise<VerifyResponse>;
}

export interface HttpCraftchaTransportOptions {
  /** Additional HTTP headers to include on challenge and verify requests. */
  readonly headers?: Readonly<Record<string, string>>;
  /** Fetch credentials policy (e.g. 'same-origin' or 'include'). */
  readonly credentials?: RequestCredentials;
  /** Request timeout in milliseconds. Defaults to 15_000 (15s). */
  readonly timeoutMs?: number;
  /** Optional custom fetch implementation. */
  readonly fetch?: typeof fetch;
}

export class HttpCraftchaTransport implements CraftchaTransport {
  private readonly options: HttpCraftchaTransportOptions;

  constructor(private readonly endpoint: string, options: HttpCraftchaTransportOptions = {}) {
    this.options = options;
  }

  private url(path: string): string {
    return `${this.endpoint.replace(/\/+$/, '')}${path}`;
  }

  private async postJson<T>(path: string, body: unknown, allow429 = false): Promise<T> {
    const fetchImpl = this.options.fetch ?? globalThis.fetch;
    const timeoutMs = this.options.timeoutMs ?? 15_000;
    const controller = typeof AbortController !== 'undefined' && timeoutMs > 0 ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetchImpl(this.url(path), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.options.headers,
        },
        ...(this.options.credentials ? { credentials: this.options.credentials } : {}),
        body: JSON.stringify(body),
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (!res.ok && !(allow429 && res.status === 429)) {
        throw new Error(`Craftcha request to ${path} failed (${res.status})`);
      }
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`Craftcha request timed out after ${timeoutMs}ms`);
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  public createChallenge(req: ChallengeRequest): Promise<ChallengeResponse> {
    return this.postJson<ChallengeResponse>('/v1/captcha/challenge', req);
  }

  public verify(req: VerifyRequest): Promise<VerifyResponse> {
    return this.postJson<VerifyResponse>('/v1/captcha/verify', req, true);
  }
}

export interface WidgetDebugSnapshot {
  readonly challenge: ChallengeResponse | null;
  readonly interaction: InteractionSnapshot | null;
  readonly telemetry: ReturnType<TelemetryCollector['snapshot']>;
  readonly inputMode: ReturnType<TelemetryCollector['getInputMode']>;
  readonly deviceMode: DeviceMode;
  readonly lastVerifyResponse: VerifyResponse | null;
}

const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

const htmlText = (value: unknown): string => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function detectInitialDeviceMode(): DeviceMode {
  if (typeof window === 'undefined') return 'desktop';
  const hasCoarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const hasFine = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
  if (hasCoarse && !hasFine) return 'mobile';
  if (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth < 768 && !hasFine) {
    return 'mobile';
  }
  return 'desktop';
}

export class CraftchaWidgetElement extends BaseHTMLElement {
  public static observedAttributes = [
    'endpoint',
    'difficulty',
    'hint-mode',
    'locale',
    'theme',
    'mode',
    'target-item',
    'response-name',
    'auto-load',
  ];

  private readonly shadow: ShadowRoot;
  private readonly telemetry = new TelemetryCollector();
  private controller: WorkbenchInteractionController | null = null;
  private challenge: ChallengeResponse | null = null;
  private localTransport: CraftchaTransport | null = null;
  private lastVerifyResponse: VerifyResponse | null = null;
  private passToken: string | null = null;
  private statusKind: CraftchaWidgetStatus = 'idle';
  private statusText = 'Craft the target item to verify';
  private showHint = false;
  private hiddenInput: HTMLInputElement | null = null;
  private boundForm: HTMLFormElement | null = null;

  private isSlowLoading = false;
  private showEscalateOverlay = false;
  private animateEnter = false;
  private animateShake = false;
  private slowLoadTimer: ReturnType<typeof setTimeout> | null = null;
  private escalateTimer: ReturnType<typeof setTimeout> | null = null;
  private enterTimer: ReturnType<typeof setTimeout> | null = null;
  private shakeTimer: ReturnType<typeof setTimeout> | null = null;

  private deviceMode: DeviceMode = detectInitialDeviceMode();
  private cursorX = -999;
  private cursorY = -999;
  private hoveredSlot: SlotRef | null = null;
  private hoveredTarget: SlotRef | 'output' | 'target' | null = null;

  private isDraggingSplit = false;
  private dragButton: 0 | 2 = 0;
  private dragStartedShift = false;
  private dragSlots: SlotRef[] = [];

  private lastLeftClickSlot: SlotRef | null = null;
  private lastLeftClickAt = 0;

  private readonly onFormReset = (): void => {
    this.passToken = null;
    this.clearFormInput();
    if (this.isConnected && (this.localTransport || this.getAttribute('endpoint'))) {
      void this.reload();
    }
  };

  private readonly onWindowPointerMove = (ev: PointerEvent): void => {
    this.cursorX = ev.clientX;
    this.cursorY = ev.clientY;
    this.updateCursorPositionDom();
    this.updateTooltipDom();
    if (this.deviceMode === 'desktop' && this.isDraggingSplit && this.controller) {
      const rect=this.getBoundingClientRect();
      this.telemetry.recordPointer(1,ev.clientX-rect.left,ev.clientY-rect.top,ev.isTrusted,ev.pointerType);
      this.sampleDragSlotAtPoint(ev.clientX, ev.clientY);
    }
  };

  private readonly onWindowPointerUp = async (ev: PointerEvent): Promise<void> => {
    if (!this.isDraggingSplit || !this.controller) return;
    const targets = [...this.dragSlots];
    const btn = this.dragButton;
    const shift = this.dragStartedShift;
    this.isDraggingSplit = false;
    this.dragSlots = [];

    const rect = this.getBoundingClientRect();
    this.telemetry.recordPointer(2, ev.clientX - rect.left, ev.clientY - rect.top, ev.isTrusted, ev.pointerType);
    const last = targets.at(-1);
    const slotEl = last && this.shadow.querySelector<HTMLElement>(`[data-slot="${last}"]`);
    if (last && slotEl) this.recordSlotRelativeHit(slotEl, ev, last, targets.length>1 ? targets : undefined);
    const elapsed = this.telemetry.getElapsedMs();
    if (targets.length >= 2) {
      await this.controller.handleSplitDrag(targets, btn === 2 ? 'single' : 'even', elapsed);
    } else if (targets.length === 1) {
      const slot = targets[0]!;
      if (btn === 0) {
        const now = performance.now();
        if (!shift && this.lastLeftClickSlot === slot && now - this.lastLeftClickAt < 280) {
          this.lastLeftClickSlot = null;
          this.lastLeftClickAt = 0;
          await this.controller.handleDoubleClickGather(slot, elapsed);
        } else {
          this.lastLeftClickSlot = slot;
          this.lastLeftClickAt = now;
          await this.controller.handleLeftClick(slot, elapsed, shift, true);
        }
      } else {
        await this.controller.handleRightClick(slot, elapsed, true);
      }
    }

    this.cursorX = ev.clientX;
    this.cursorY = ev.clientY;
    this.render();
    this.emitStateChange();
  };

  private readonly onWindowKeyDown = async (ev: KeyboardEvent): Promise<void> => {
    if (this.deviceMode !== 'desktop' || !this.controller || this.isInteractionLocked()) return;
    if (ev.key === 'Escape' && this.controller.getHeld()) {
      this.controller.clearHeld();
      this.isDraggingSplit = false;
      this.dragSlots = [];
      this.render();
      this.emitStateChange();
      return;
    }
    if (this.hoveredSlot && /^[1-9]$/.test(ev.key) && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;
      ev.preventDefault();
      this.telemetry.recordSlotHit(this.hoveredSlot, .5, .5, ev.isTrusted, Date.now(), 'keyboard');
      await this.controller.handleHotbarSwap(this.hoveredSlot, Number(ev.key) - 1, this.telemetry.getElapsedMs());
      this.render();
      this.emitStateChange();
    }
  };

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  // ─── Standard Web Component Properties ───────────────────────────────────
  public get endpoint(): string { return this.getAttribute('endpoint') ?? ''; }
  public set endpoint(value: string) { if (value) this.setAttribute('endpoint', value); else this.removeAttribute('endpoint'); }

  public get mode(): CraftchaMode { return this.getAttribute('mode') === 'local' ? 'local' : 'remote'; }
  public set mode(value: CraftchaMode) { this.setAttribute('mode', value); }

  public get difficulty(): Difficulty {
    const val = this.getAttribute('difficulty');
    return val === 'easy' || val === 'hard' ? val : 'medium';
  }
  public set difficulty(value: Difficulty) { this.setAttribute('difficulty', value); }

  public get hintMode(): HintMode {
    const val = this.getAttribute('hint-mode');
    return val === 'icon_only' || val === 'recipe_hint' ? val : 'name';
  }
  public set hintMode(value: HintMode) { this.setAttribute('hint-mode', value); }

  public get theme(): CraftchaTheme {
    const val = this.getAttribute('theme');
    return val === 'dark' || val === 'auto' ? val : 'light';
  }
  public set theme(value: CraftchaTheme) { this.setAttribute('theme', value); }

  public get locale(): CraftchaLocale { return this.getAttribute('locale') === 'en' ? 'en' : 'zh'; }
  public set locale(value: CraftchaLocale) { this.setAttribute('locale', value); }

  public get targetItem(): string { return this.getAttribute('target-item') ?? ''; }
  public set targetItem(value: string) { if (value) this.setAttribute('target-item', value); else this.removeAttribute('target-item'); }

  public get responseName(): string { return this.getAttribute('response-name')?.trim() || 'craftcha-response'; }
  public set responseName(value: string) { if (value.trim()) this.setAttribute('response-name', value.trim()); else this.removeAttribute('response-name'); }

  public get autoLoad(): boolean { return this.getAttribute('auto-load') !== 'false'; }
  public set autoLoad(value: boolean) { this.setAttribute('auto-load', value ? 'true' : 'false'); }

  /** Current verified one-use pass token, or `null` if not verified. */
  public get response(): string | null { return this.passToken; }
  /** Whether the current challenge has been verified and a pass token is ready. */
  public get isVerified(): boolean { return this.statusKind === 'passed' && this.passToken !== null; }
  /** Current widget lifecycle status. */
  public get status(): CraftchaWidgetStatus { return this.statusKind; }

  /** Returns the current verified one-use pass token, or `null` if unverified. */
  public getResponse(): string | null { return this.passToken; }

  /** Resets verification state, clears the hidden form input, and loads a fresh challenge. */
  public async reset(): Promise<void> {
    this.passToken = null;
    this.clearFormInput();
    await this.reload();
  }

  /** Programmatically initiates a challenge load, or submits verification if the target is already crafted. */
  public async execute(): Promise<void> {
    if (!this.challenge || this.statusKind === 'error') {
      await this.reload();
      return;
    }
    if (this.controller?.isTargetCrafted() && this.statusKind !== 'passed') {
      await this.submitVerification();
    }
  }

  public connectedCallback(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', this.onWindowPointerMove, { passive: true });
      window.addEventListener('pointerup', this.onWindowPointerUp);
      window.addEventListener('keydown', this.onWindowKeyDown);
    }
    this.bindEnclosingForm();
    const shouldAutoLoad = this.autoLoad;
    if (!this.challenge) {
      if (shouldAutoLoad) {
        this.statusKind = 'loading';
        this.statusText = this.getAttribute('locale') === 'en' ? 'Loading crafting challenge...' : '正在加载合成题目...';
        this.startSlowLoadWatch();
      } else {
        this.statusKind = 'idle';
        this.statusText = this.getAttribute('locale') === 'en' ? 'Click Start to begin verification' : '点击开始人机验证';
      }
    }
    this.render();
    if (shouldAutoLoad) {
      if (this.getAttribute('mode') !== 'local' && this.getAttribute('endpoint')) void this.reload();
      else if (this.localTransport && !this.challenge) void this.reload();
    }
  }

  public disconnectedCallback(): void {
    this.clearTimers();
    this.unbindEnclosingForm();
    if (this.hiddenInput && this.hiddenInput.parentNode) {
      this.hiddenInput.parentNode.removeChild(this.hiddenInput);
    }
    this.hiddenInput = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this.onWindowPointerMove);
      window.removeEventListener('pointerup', this.onWindowPointerUp);
      window.removeEventListener('keydown', this.onWindowKeyDown);
    }
  }

  private bindEnclosingForm(): void {
    this.unbindEnclosingForm();
    const form = typeof this.closest === 'function' ? this.closest('form') : null;
    if (form) {
      this.boundForm = form;
      form.addEventListener('reset', this.onFormReset);
    }
  }

  private unbindEnclosingForm(): void {
    if (this.boundForm) {
      this.boundForm.removeEventListener('reset', this.onFormReset);
      this.boundForm = null;
    }
  }

  private clearTimers(): void {
    if (this.slowLoadTimer) { clearTimeout(this.slowLoadTimer); this.slowLoadTimer = null; }
    if (this.escalateTimer) { clearTimeout(this.escalateTimer); this.escalateTimer = null; }
    if (this.enterTimer) { clearTimeout(this.enterTimer); this.enterTimer = null; }
    if (this.shakeTimer) { clearTimeout(this.shakeTimer); this.shakeTimer = null; }
    this.isSlowLoading = false;
  }

  private isInteractionLocked(): boolean {
    return (
      !this.challenge ||
      this.statusKind === 'loading' ||
      this.statusKind === 'verifying' ||
      this.statusKind === 'passed' ||
      this.statusKind === 'error' ||
      this.showEscalateOverlay
    );
  }

  private startSlowLoadWatch(): void {
    if (this.slowLoadTimer) clearTimeout(this.slowLoadTimer);
    this.isSlowLoading = false;
    this.slowLoadTimer = setTimeout(() => {
      this.slowLoadTimer = null;
      if (this.statusKind === 'loading' || this.statusKind === 'verifying') {
        this.isSlowLoading = true;
        this.render();
      }
    }, 2200);
  }

  private triggerEnterAnim(): void {
    if (this.enterTimer) clearTimeout(this.enterTimer);
    this.animateEnter = true;
    this.enterTimer = setTimeout(() => {
      this.enterTimer = null;
      this.animateEnter = false;
    }, 260);
  }

  private triggerShakeAnim(): void {
    if (this.shakeTimer) clearTimeout(this.shakeTimer);
    this.animateShake = true;
    this.shakeTimer = setTimeout(() => {
      this.shakeTimer = null;
      this.animateShake = false;
    }, 420);
  }

  private dismissEscalateOverlay(): void {
    if (!this.showEscalateOverlay) return;
    if (this.escalateTimer) { clearTimeout(this.escalateTimer); this.escalateTimer = null; }
    this.showEscalateOverlay = false;
    this.telemetry.reset();
    this.triggerEnterAnim();
    this.render();
  }

  public attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal === newVal) return;
    if (name === 'response-name') {
      if (this.hiddenInput) this.hiddenInput.name = this.responseName;
      return;
    }
    if (name === 'difficulty' || name === 'hint-mode' || name === 'locale' || name === 'endpoint' || name === 'target-item') {
      if (this.isConnected && this.autoLoad && (this.localTransport || this.getAttribute('endpoint'))) void this.reload();
    } else this.render();
  }

  public setTransport(transport: CraftchaTransport): void {
    this.localTransport = transport;
    if (this.isConnected && this.autoLoad) void this.reload();
  }

  private getTransport(): CraftchaTransport | null {
    if (this.getAttribute('mode') === 'local' && this.localTransport) return this.localTransport;
    const ep = this.getAttribute('endpoint');
    if (ep) return new HttpCraftchaTransport(ep);
    return this.localTransport;
  }

  public async reload(): Promise<void> {
    this.clearTimers();
    this.showEscalateOverlay = false;
    const isEn = this.getAttribute('locale') === 'en';
    const transport = this.getTransport();
    if (!transport) {
      this.statusKind = 'error';
      this.statusText = isEn ? 'No endpoint or local engine configured' : '未配置验证接口或本地引擎';
      this.triggerShakeAnim();
      this.render();
      return;
    }
    this.statusKind = 'loading';
    this.statusText = isEn ? 'Loading crafting challenge...' : '正在加载合成题目...';
    this.lastVerifyResponse = null;
    this.passToken = null;
    this.isDraggingSplit = false;
    this.dragSlots = [];
    this.clearFormInput();
    this.startSlowLoadWatch();
    this.render();
    try {
      const difficulty = (this.getAttribute('difficulty') as Difficulty | null) ?? 'medium';
      const hintMode = (this.getAttribute('hint-mode') as HintMode | null) ?? 'name';
      const locale = (this.getAttribute('locale') as 'en' | 'zh' | null) ?? 'zh';
      const targetItem = this.getAttribute('target-item')?.trim() || undefined;
      this.applyChallenge(
        await transport.createChallenge({
          difficulty,
          hintMode,
          locale,
          ...(targetItem ? { targetItem } : {}),
        })
      );
    } catch (err) {
      this.clearTimers();
      this.statusKind = 'error';
      this.statusText = err instanceof Error ? err.message : isEn ? 'Failed to load challenge' : '题目加载失败，请重试';
      this.triggerShakeAnim();
      this.dispatchEvent(
        new CustomEvent('craftcha:error', { detail: { error: this.statusText }, bubbles: true, composed: true })
      );
      this.render();
    }
  }

  public applyChallenge(challenge: ChallengeResponse): void {
    this.clearTimers();
    this.showEscalateOverlay = false;
    this.challenge = challenge;
    this.passToken = null;
    this.controller = new WorkbenchInteractionController(challenge);
    this.telemetry.reset();
    this.isDraggingSplit = false;
    this.dragSlots = [];
    this.statusKind = 'idle';
    this.statusText =
      this.getAttribute('locale') === 'en' ? 'Craft the target item into your inventory' : '请将目标物品合成到物品栏中';
    this.triggerEnterAnim();
    this.render();
    this.emitStateChange();
  }

  public async resetGrid(): Promise<void> {
    if (!this.controller) return;
    this.isDraggingSplit = false;
    this.dragSlots = [];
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
      deviceMode: this.deviceMode,
      lastVerifyResponse: this.lastVerifyResponse,
    };
  }

  public async submitVerification(): Promise<void> {
    const transport = this.getTransport();
    if (!transport || !this.challenge || !this.controller) return;
    const isEn = this.getAttribute('locale') === 'en';
    const snap = this.controller.snapshot();
    this.clearTimers();
    this.statusKind = 'verifying';
    this.statusText = isEn ? 'Verifying...' : '正在校验合成与行为...';
    this.startSlowLoadWatch();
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
      this.clearTimers();
      this.lastVerifyResponse = res;
      if (res.status === 'passed') {
        this.statusKind = 'passed';
        this.statusText = isEn ? 'Verified!' : '人机验证已通过';
        this.passToken = res.passToken;
        this.controller.clearHeld();
        this.injectFormToken(res.passToken);
        this.dispatchEvent(
          new CustomEvent('craftcha:verified', {
            detail: { passToken: res.passToken, expiresIn: res.expiresIn, debug: res.debug },
            bubbles: true,
            composed: true,
          })
        );
      } else if (res.status === 'escalate') {
        this.passToken = null;
        this.dispatchEvent(
          new CustomEvent('craftcha:escalated', {
            detail: { reason: res.reason, nextChallenge: res.nextChallenge, debug: res.debug },
            bubbles: true,
            composed: true,
          })
        );
        this.applyChallenge(res.nextChallenge);
        this.statusKind = 'escalated';
        this.statusText = isEn
          ? 'Extra check required — harder recipe loaded'
          : '风控触发加难验证，请完成新配方';
        this.showEscalateOverlay = true;
        this.escalateTimer = setTimeout(() => this.dismissEscalateOverlay(), 1600);
      } else {
        this.passToken = null;
        this.statusKind = 'error';
        this.statusText = res.message ?? `Verification failed (${res.errorCode})`;
        this.triggerShakeAnim();
        this.dispatchEvent(
          new CustomEvent('craftcha:error', {
            detail: { errorCode: res.errorCode, message: res.message, debug: res.debug },
            bubbles: true,
            composed: true,
          })
        );
      }
    } catch (err) {
      this.clearTimers();
      this.passToken = null;
      this.statusKind = 'error';
      this.statusText = err instanceof Error ? err.message : isEn ? 'Verification request error' : '校验请求失败，请重试';
      this.triggerShakeAnim();
      this.dispatchEvent(
        new CustomEvent('craftcha:error', { detail: { error: this.statusText }, bubbles: true, composed: true })
      );
    }
    this.render();
    this.emitStateChange();
  }

  private injectFormToken(token: string): void {
    const form = typeof this.closest === 'function' ? this.closest('form') : null;
    if (!form) return;
    if (!this.hiddenInput || !form.contains(this.hiddenInput)) {
      this.hiddenInput = document.createElement('input');
      this.hiddenInput.type = 'hidden';
      this.hiddenInput.name = this.responseName;
      form.appendChild(this.hiddenInput);
    } else {
      this.hiddenInput.name = this.responseName;
    }
    this.hiddenInput.value = token;
  }

  private clearFormInput(): void {
    if (this.hiddenInput) this.hiddenInput.value = '';
  }

  private emitStateChange(): void {
    this.dispatchEvent(
      new CustomEvent('craftcha:statechange', { detail: this.getDebugSnapshot(), bubbles: true, composed: true })
    );
  }

  private syncDeviceModeFromPointer(pointerType: string): void {
    const next: DeviceMode = pointerType === 'touch' ? 'mobile' : 'desktop';
    if (next !== this.deviceMode) {
      this.deviceMode = next;
      this.isDraggingSplit = false;
      this.dragSlots = [];
      this.render();
    }
  }

  private updateCursorPositionDom(): void {
    const cursorEl = this.shadow.querySelector<HTMLElement>('.cc-cursor-stack');
    if (!cursorEl) return;
    cursorEl.style.transform = `translate3d(${Math.round(this.cursorX - 18)}px, ${Math.round(this.cursorY - 18)}px, 0)`;
  }

  private getHoveredTooltipLabel(): string | null {
    if (this.deviceMode !== 'desktop' || this.isInteractionLocked() || !this.challenge || !this.controller) {
      return null;
    }
    // 1:1 Vanilla Minecraft: hide slot tooltip while holding an item stack on cursor
    if (this.controller.getHeld()) return null;
    if (!this.hoveredTarget) return null;

    let token: string | null = null;
    if (this.hoveredTarget === 'target') {
      if (this.challenge.hintMode === 'icon_only') return null;
      token = this.challenge.target.token;
    } else if (this.hoveredTarget === 'output') {
      token = this.controller.snapshot().preview?.token ?? null;
    } else {
      token = this.controller.getVisibleSlot(this.hoveredTarget)?.token ?? null;
    }
    if (!token) return null;
    return this.challenge.itemLabels?.[token] ?? (this.hoveredTarget === 'target' ? (this.challenge.target.hintLabel ?? null) : null);
  }

  private updateTooltipDom(): void {
    const tipEl = this.shadow.querySelector<HTMLElement>('.cc-mc-tooltip');
    if (!tipEl) return;
    const label = this.getHoveredTooltipLabel();
    if (!label || this.cursorX < 0 || this.cursorY < 0) {
      tipEl.classList.add('hidden');
      return;
    }
    if (tipEl.textContent !== label) tipEl.textContent = label;
    tipEl.classList.remove('hidden');
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const rect = tipEl.getBoundingClientRect();
    let tx = Math.round(this.cursorX + 12);
    let ty = Math.round(this.cursorY - 12);
    if (tx + rect.width + 6 > vw) {
      tx = Math.max(6, Math.round(this.cursorX - rect.width - 12));
    }
    if (ty < 6) {
      ty = 6;
    } else if (ty + rect.height + 6 > vh) {
      ty = Math.max(6, Math.round(vh - rect.height - 6));
    }
    tipEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  }

  /**
   * Uses an inset circular hitbox (radius = 0.42 * slot size) during diagonal drags
   * so passing across a neighboring slot's corner doesn't accidentally fill it.
   * Also interpolates fast pointer jumps between frames.
   */
  private sampleDragSlotAtPoint(clientX: number, clientY: number): void {
    const slotEls = this.shadow.querySelectorAll<HTMLElement>('[data-slot]');
    let changed = false;
    for (const el of slotEls) {
      const slotRef = el.dataset.slot as SlotRef;
      if (this.dragSlots.includes(slotRef)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const radius = Math.min(rect.width, rect.height) * 0.42;
      if (dx * dx + dy * dy <= radius * radius) {
        this.dragSlots.push(slotRef);
        changed = true;
      }
    }
    if (changed) this.render();
  }

  private recordSlotRelativeHit(el: Element, ev: PointerEvent | MouseEvent, slot: string, visited?: readonly SlotRef[]): void {
    const rect = el.getBoundingClientRect();
    const rx = rect.width > 0 ? (ev.clientX - rect.left) / rect.width : 0.5;
    const ry = rect.height > 0 ? (ev.clientY - rect.top) / rect.height : 0.5;
    this.telemetry.recordSlotHit(slot, rx, ry, ev.isTrusted,Date.now(),'pointer',visited);
  }

  private bindEvents(root: HTMLElement): void {
    for (const el of root.querySelectorAll<HTMLElement>('[data-slot],[data-output]')) {
      const slot = el.dataset.slot as SlotRef | undefined;
      const label = slot ?? 'output';
      const isEn = this.getAttribute('locale') === 'en';
      el.tabIndex = this.isInteractionLocked() ? -1 : 0;
      el.setAttribute('role','button');
      const visible=slot ? this.controller?.getVisibleSlot(slot) : this.controller?.snapshot().preview;
      const position=slot ? (slot.startsWith('inv:') ? (isEn?'Inventory ':'物品栏 ') : (isEn?'Grid ':'合成格 ')) + (Number(slot.split(':')[1])+1) : (isEn?'Craft output':'取出合成结果');
      const contents=visible ? (this.challenge?.itemLabels?.[visible.token] ?? (isEn?'Item':'物品')) + ' × ' + visible.count : (isEn?'Empty':'空');
      el.setAttribute('aria-label',position+' · '+contents);
      const activate = async (ev: Event) => {
        if (!this.controller || this.isInteractionLocked()) return;
        ev.preventDefault();
        this.telemetry.recordSlotHit(label,.5,.5,ev.isTrusted,Date.now(),'keyboard');
        const time=this.telemetry.getElapsedMs();
        if (slot) await this.controller.handleTouchTap(slot,time);
        else if (await this.controller.handleCraftTake(time) && this.controller.isTargetCrafted()) {
          await this.submitVerification(); return;
        }
        this.render(); this.emitStateChange();
        this.shadow.querySelector<HTMLElement>(slot ? `[data-slot="${slot}"]` : '[data-output]')?.focus({preventScroll:true});
      };
      el.addEventListener('keydown', ev => { if ((ev.key==='Enter'||ev.key===' ') && !ev.repeat) void activate(ev); });
      // Assistive technologies can activate the button without dispatching pointer events.
      el.addEventListener('click', ev => { if (ev.detail===0) void activate(ev); });
    }
    root.addEventListener('pointermove', (ev) => {
      const rect = this.getBoundingClientRect();
      this.telemetry.recordPointer(1, ev.clientX - rect.left, ev.clientY - rect.top, ev.isTrusted, ev.pointerType);
      this.cursorX = ev.clientX;
      this.cursorY = ev.clientY;
      this.updateCursorPositionDom();
      this.updateTooltipDom();
    });
    root.addEventListener('pointerleave', () => {
      this.hoveredSlot = null;
      this.hoveredTarget = null;
      this.updateTooltipDom();
    });
    root.addEventListener(
      'pointerdown',
      (ev) => {
        if (this.isInteractionLocked()) return;
        const rect = this.getBoundingClientRect();
        this.telemetry.recordPointer(0, ev.clientX - rect.left, ev.clientY - rect.top, ev.isTrusted, ev.pointerType);
        this.syncDeviceModeFromPointer(ev.pointerType);
      },
      { capture: true }
    );
    root.addEventListener(
      'pointerup',
      (ev) => {
        if (this.isInteractionLocked()) return;
        const rect = this.getBoundingClientRect();
        if (this.isDraggingSplit) return; // window listener records the final drag position
        this.telemetry.recordPointer(2, ev.clientX - rect.left, ev.clientY - rect.top, ev.isTrusted, ev.pointerType);
      },
      { capture: true }
    );
    root.addEventListener('contextmenu', (ev) => ev.preventDefault());

    root.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
      const slotRef = el.dataset.slot as SlotRef;

      el.addEventListener('pointerenter', (ev) => {
        this.hoveredSlot = slotRef;
        this.hoveredTarget = slotRef;
        this.cursorX = ev.clientX;
        this.cursorY = ev.clientY;
        this.updateTooltipDom();
      });

      el.addEventListener('pointerleave', () => {
        if (this.hoveredSlot === slotRef) this.hoveredSlot = null;
        if (this.hoveredTarget === slotRef) {
          this.hoveredTarget = null;
          this.updateTooltipDom();
        }
      });

      el.addEventListener('pointerdown', async (ev) => {
        if (!this.controller || this.isInteractionLocked()) return;
        this.recordSlotRelativeHit(el, ev, slotRef);
        this.syncDeviceModeFromPointer(ev.pointerType);

        if (this.deviceMode === 'mobile' || ev.pointerType === 'touch') {
          ev.preventDefault();
          await this.controller.handleTouchTap(slotRef, this.telemetry.getElapsedMs());
          this.render();
          this.emitStateChange();
          return;
        }

        // Desktop 1:1 Vanilla Minecraft interaction (only left=0 or right=2 button)
        if (ev.button !== 0 && ev.button !== 2) return;
        ev.preventDefault();
        this.cursorX = ev.clientX;
        this.cursorY = ev.clientY;
        const elapsed = this.telemetry.getElapsedMs();

        if (!this.controller.getHeld()) {
          if (ev.button === 0) {
            const now = performance.now();
            if (!ev.shiftKey && this.lastLeftClickSlot === slotRef && now - this.lastLeftClickAt < 280) {
              this.lastLeftClickSlot = null;
              this.lastLeftClickAt = 0;
              await this.controller.handleDoubleClickGather(slotRef, elapsed);
            } else {
              this.lastLeftClickSlot = slotRef;
              this.lastLeftClickAt = now;
              await this.controller.handleLeftClick(slotRef, elapsed, ev.shiftKey, true);
            }
          } else {
            await this.controller.handleRightClick(slotRef, elapsed, true);
          }
          this.render();
          this.emitStateChange();
          return;
        }

        // Already holding an item on cursor -> begin drag-split (commits as click if released on 1 slot)
        this.isDraggingSplit = true;
        this.dragButton = ev.button === 2 ? 2 : 0;
        this.dragStartedShift = ev.shiftKey;
        this.dragSlots = [slotRef];
        this.render();
      });
    });

    const targetIconEl = root.querySelector<HTMLElement>('[data-target-icon]');
    if (targetIconEl) {
      targetIconEl.addEventListener('pointerenter', (ev) => {
        this.hoveredTarget = 'target';
        this.cursorX = ev.clientX;
        this.cursorY = ev.clientY;
        this.updateTooltipDom();
      });
      targetIconEl.addEventListener('pointerleave', () => {
        if (this.hoveredTarget === 'target') {
          this.hoveredTarget = null;
          this.updateTooltipDom();
        }
      });
    }

    const outEl = root.querySelector<HTMLElement>('[data-output]');
    if (outEl) {
      outEl.addEventListener('pointerenter', (ev) => {
        this.hoveredTarget = 'output';
        this.cursorX = ev.clientX;
        this.cursorY = ev.clientY;
        this.updateTooltipDom();
      });
      outEl.addEventListener('pointerleave', () => {
        if (this.hoveredTarget === 'output') {
          this.hoveredTarget = null;
          this.updateTooltipDom();
        }
      });
      outEl.addEventListener('pointerdown', async (ev) => {
        if (!this.controller || this.isInteractionLocked()) return;
        if (ev.pointerType !== 'touch' && ev.button !== 0) return;
        ev.preventDefault();
        this.recordSlotRelativeHit(outEl, ev, 'output');
        this.syncDeviceModeFromPointer(ev.pointerType);
        this.cursorX = ev.clientX;
        this.cursorY = ev.clientY;

        const pickUpToCursor = this.deviceMode === 'desktop' && !ev.shiftKey;
        const crafted = await this.controller.handleCraftTake(
          this.telemetry.getElapsedMs(),
          ev.shiftKey,
          pickUpToCursor
        );
        this.render();
        this.emitStateChange();
        if (crafted && this.controller.isTargetCrafted()) await this.submitVerification();
      });
    }

    root.querySelectorAll('[data-action="reload"]').forEach((btn) => {
      btn.addEventListener('click', () => void this.reload());
    });
    root.querySelector('[data-action="dismiss-escalate"]')?.addEventListener('click', () => {
      this.dismissEscalateOverlay();
    });
    root.querySelector<HTMLElement>('[data-action="reset"]')?.addEventListener('click', ev => {
      this.telemetry.recordSlotHit('reset',.5,.5,ev.isTrusted,Date.now(),ev.detail===0 ? 'keyboard' : 'pointer');
      void this.resetGrid();
    });
    root.querySelector('[data-action="hint"]')?.addEventListener('click', () => {
      this.showHint = !this.showHint;
      this.render();
    });
    root.querySelector('[data-action="touch-mode"]')?.addEventListener('click', () => {
      if (!this.controller) return;
      this.controller.setTouchPlaceMode(this.controller.getTouchPlaceMode() === 'one' ? 'all' : 'one');
      this.render();
    });
    root.querySelector('[data-action="verify"]')?.addEventListener('click', () => void this.submitVerification());
  }

  private renderStateOverlay(isEn: boolean): string {
    if (!this.challenge && this.statusKind === 'idle') {
      return `
        <div class="cc-overlay idle" part="overlay" role="region" aria-label="${isEn ? 'Human verification' : '人机验证'}">
          <div class="cc-overlay-card">
            <div class="cc-overlay-title">${isEn ? 'Human Verification' : '人机验证'}</div>
            <div class="cc-overlay-sub">${isEn ? 'Craft a short recipe to continue' : '完成工作台合成即可继续操作'}</div>
            <button type="button" class="cc-overlay-btn primary" part="button" data-action="reload">${isEn ? 'Start Verification' : '开始验证'}</button>
          </div>
        </div>`;
    }

    if (this.statusKind === 'loading' || this.statusKind === 'verifying') {
      const isVerifying = this.statusKind === 'verifying';
      const title = isVerifying
        ? isEn ? 'Verifying...' : '正在校验合成与行为...'
        : isEn ? 'Preparing Challenge...' : '正在加载合成题目...';
      const sub = isVerifying
        ? isEn ? 'Checking recipe replay and interaction signals' : '正在核验配方回放与操作特征'
        : isEn ? 'Connecting to Craftcha service' : '正在获取本局随机配方与图集';
      const slowHtml = this.isSlowLoading
        ? `<div class="cc-slow-hint">${
            isEn ? 'Network is slow, still connecting...' : '当前网络较慢，仍在努力连接中...'
          }</div>
          <button type="button" class="cc-overlay-btn" part="button" data-action="reload">${isEn ? 'Retry' : '重新加载'}</button>`
        : '';
      return `
        <div class="cc-overlay ${this.statusKind}" part="overlay" role="status" aria-live="polite">
          <div class="cc-overlay-card">
            <div class="cc-pixel-loader" aria-hidden="true">${'<span></span>'.repeat(9)}</div>
            <div class="cc-overlay-title">${title}</div>
            <div class="cc-overlay-sub">${sub}</div>
            ${slowHtml}
          </div>
        </div>`;
    }

    if (this.statusKind === 'passed') {
      return `
        <div class="cc-overlay passed" part="overlay" role="status" aria-live="polite">
          <div class="cc-overlay-card">
            <div class="cc-outcome-icon-wrap" aria-hidden="true">
              <div class="cc-outcome-badge">
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                  <path class="cc-check-path" d="M6 14.5L11.5 20L22.5 8.5" stroke="currentColor" stroke-width="3.5" stroke-linecap="square" stroke-linejoin="miter"/>
                </svg>
              </div>
              <span class="cc-sparkle"></span><span class="cc-sparkle"></span><span class="cc-sparkle"></span>
              <span class="cc-sparkle"></span><span class="cc-sparkle"></span><span class="cc-sparkle"></span>
            </div>
            <div class="cc-overlay-title">${isEn ? 'Verification Passed' : '人机验证已通过'}</div>
            <div class="cc-overlay-sub">${isEn ? 'You may now continue submitting' : '验证凭证已就绪，可继续提交'}</div>
            <button type="button" class="cc-overlay-btn" part="button" data-action="reload">${isEn ? 'Verify Again' : '重新验证'}</button>
          </div>
        </div>`;
    }

    if (this.statusKind === 'error') {
      const title = !this.challenge
        ? isEn ? 'Failed to Load' : '题目加载失败'
        : isEn ? 'Verification Failed' : '验证未通过';
      return `
        <div class="cc-overlay error" part="overlay" role="alert">
          <div class="cc-overlay-card">
            <div class="cc-outcome-icon-wrap" aria-hidden="true">
              <div class="cc-outcome-badge">
                <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                  <path class="cc-cross-path-1" d="M7 7L19 19" stroke="currentColor" stroke-width="3.5" stroke-linecap="square"/>
                  <path class="cc-cross-path-2" d="M19 7L7 19" stroke="currentColor" stroke-width="3.5" stroke-linecap="square"/>
                </svg>
              </div>
            </div>
            <div class="cc-overlay-title">${title}</div>
            <div class="cc-overlay-sub">${htmlText(this.statusText)}</div>
            <button type="button" class="cc-overlay-btn primary" part="button" data-action="reload">${isEn ? 'Try Again' : '重新验证'}</button>
          </div>
        </div>`;
    }

    if (this.statusKind === 'escalated' && this.showEscalateOverlay) {
      return `
        <div class="cc-overlay escalated" part="overlay" role="status" aria-live="polite">
          <div class="cc-overlay-card">
            <div class="cc-outcome-icon-wrap" aria-hidden="true">
              <div class="cc-outcome-badge">
                <svg class="cc-escalate-svg" width="26" height="26" viewBox="0 0 26 26" fill="none">
                  <path d="M7 18L13 12L19 18" stroke="currentColor" stroke-width="3" stroke-linecap="square"/>
                  <path d="M7 11.5L13 5.5L19 11.5" stroke="currentColor" stroke-width="3" stroke-linecap="square"/>
                </svg>
              </div>
            </div>
            <div class="cc-overlay-title">${isEn ? 'Additional Check Required' : '需要进一步验证'}</div>
            <div class="cc-overlay-sub">${
              isEn
                ? 'Risk signal detected — a harder recipe is ready'
                : '已为你切换进阶合成配方，请继续完成'
            }</div>
            <div class="cc-progress-track" aria-hidden="true"><div class="cc-progress-bar"></div></div>
            <button type="button" class="cc-overlay-btn warn" part="button" data-action="dismiss-escalate">${isEn ? 'Continue Now' : '立即继续'}</button>
          </div>
        </div>`;
    }

    return '';
  }

  private renderSlotContent(
    ref: SlotRef,
    spriteSize: number,
    dragPreview: DragSplitPreview | null,
    hotbarNum?: number
  ): { inner: string; extraClass: string } {
    const chg = this.challenge;
    const ctrl = this.controller;
    if (!chg || !ctrl) return { inner: '', extraClass: '' };

    const isDesktop = this.deviceMode === 'desktop';
    const held = ctrl.getHeld();

    // On desktop, items held on cursor are visually lifted out of their source slot (1:1 MC)
    let visible: ClientStack | null = isDesktop ? ctrl.getVisibleSlot(ref) : (ref.startsWith('inv:') ? ctrl.snapshot().inventory[Number(ref.split(':')[1])] ?? null : ctrl.snapshot().grid[Number(ref.split(':')[1])] ?? null);
    let isPreviewAdd = false;

    if (isDesktop && dragPreview && held) {
      const add = dragPreview.additions.get(ref) ?? 0;
      if (add > 0) {
        isPreviewAdd = true;
        visible = visible ? { token: visible.token, count: visible.count + add } : { token: held.token, count: add };
      }
    }

    const sprite = visible ? `<div class="cc-sprite" style="${buildSpriteStyle(chg.atlas, visible.token, spriteSize)}"></div>` : '';
    const count =
      visible && visible.count > 1
        ? `<span class="cc-count ${isPreviewAdd ? 'preview-add' : ''}">${htmlText(visible.count)}</span>`
        : '';
    const numTag =
      isDesktop && hotbarNum !== undefined ? `<span class="cc-hotbar-num">${hotbarNum}</span>` : '';

    const classes: string[] = [];
    if (!isDesktop && held?.from === ref) classes.push('held-mobile');
    if (isDesktop && this.isDraggingSplit && this.dragSlots.includes(ref)) classes.push('drag-over');

    return { inner: `${numTag}${sprite}${count}`, extraClass: classes.join(' ') };
  }

  private render(): void {
    const chg = this.challenge;
    const snap = this.controller?.snapshot() ?? null;
    const isEn = this.getAttribute('locale') === 'en';
    const isDesktop = this.deviceMode === 'desktop';
    const targetIconStyle = chg ? buildSpriteStyle(chg.atlas, chg.target.token, 36) : '';

    const dragPreview =
      isDesktop && this.isDraggingSplit && this.dragSlots.length >= 2 && this.controller
        ? this.controller.computeDragSplitPreview(this.dragSlots, this.dragButton === 2 ? 'single' : 'even')
        : null;

    const isSkeleton = !chg && this.statusKind === 'loading';
    const gridHtml = Array.from({ length: 9 }, (_, i) => {
      const ref = `grid:${i}` as SlotRef;
      const { inner, extraClass } = this.renderSlotContent(ref, isDesktop ? 38 : 42, dragPreview);
      return `<div class="cc-slot ${isSkeleton ? 'cc-skeleton' : ''} ${extraClass}" part="slot" data-slot="${ref}">${inner}</div>`;
    }).join('');

    const invHtml = Array.from({ length: 9 }, (_, i) => {
      const ref = `inv:${i}` as SlotRef;
      const { inner, extraClass } = this.renderSlotContent(ref, 36, dragPreview, i + 1);
      return `<div class="cc-slot ${isSkeleton ? 'cc-skeleton' : ''} ${extraClass}" part="slot" data-slot="${ref}">${inner}</div>`;
    }).join('');

    const preview = snap?.preview ?? null;
    const outSprite = preview && chg ? `<div class="cc-sprite" style="${buildSpriteStyle(chg.atlas, preview.token, 44)}"></div>` : '';
    const outCount = preview && preview.count > 1 ? `<span class="cc-count">${htmlText(preview.count)}</span>` : '';
    const diffLabel = chg?.difficulty==='hard' || chg?.difficulty==='easy' ? chg.difficulty : 'medium';
    const targetName = chg?.target.hintLabel ?? (isEn ? 'Mystery Item' : '神秘物品');

    const controlsHelp = isDesktop
      ? isEn
        ? 'PC 1:1 MC: Left-click pick/place/swap · Left-drag split evenly · Right-click split half / place 1 · Right-drag place 1 each · Double-click gather · Shift+click quick-move/craft-all · Keys 1–9 swap'
        : '电脑端 MC 原版操作：左键抓放/交换 · 左键拖拽均分 · 右键拆半/单放1个 · 右键拖拽逐格放1 · 双击收拢同类 · Shift+左键快速转移/批量合成 · 数字键1–9快捷交换'
      : isEn
        ? 'Mobile: Tap inventory item to select · Tap grid to place · Tap grid item to return'
        : '移动端：点选物品栏素材 · 点击网格放置 · 空手点网格收回材料';

    const hintHtml = this.showHint
      ? `<div class="cc-hint-strip">${
          chg?.target.recipeStepsHint?.length
            ? `${isEn ? 'Chain' : '合成链'}: ${chg.target.recipeStepsHint.map(htmlText).join(' → ')}<br/>${controlsHelp}`
            : controlsHelp
        }</div>`
      : '';

    const touchLabel =
      snap?.touchPlaceMode === 'all' ? (isEn ? 'Tap: All' : '点放: 全部') : isEn ? 'Tap: 1' : '点放: 1个';

    const held = snap?.held ?? null;
    const cursorQty = dragPreview ? dragPreview.remainingHeldQty : (held?.qty ?? 0);
    const showCursorStack = isDesktop && held && cursorQty > 0 && chg;
    const cursorTransform = `transform:translate3d(${Math.round(this.cursorX - 18)}px, ${Math.round(this.cursorY - 18)}px, 0)`;
    const cursorHtml = showCursorStack
      ? `<div class="cc-cursor-stack" style="${cursorTransform}">
           <div class="cc-sprite" style="${buildSpriteStyle(chg.atlas, held.token, 34)}"></div>
           ${cursorQty > 1 ? `<span class="cc-count">${htmlText(cursorQty)}</span>` : ''}
         </div>`
      : `<div class="cc-cursor-stack hidden"></div>`;

    const deviceLabel = isDesktop ? (isEn ? 'PC · MC controls' : '电脑端 · MC式操作') : isEn ? 'Mobile Touch' : '移动端 · 触控';

    const overlayHtml = this.renderStateOverlay(isEn);
    const rootClasses = [
      'cc-root',
      isDesktop ? 'mode-desktop' : 'mode-mobile',
      showCursorStack ? 'has-cursor-stack' : '',
      this.animateEnter ? 'cc-enter' : '',
      this.animateShake ? 'cc-shake' : '',
    ]
      .filter(Boolean)
      .join(' ');

    this.shadow.innerHTML = `
      <style>${WIDGET_STYLES}</style>
      <div class="${rootClasses}" part="root">
        <div class="cc-header" part="header">
          <div class="cc-target-wrap" part="target">
            <div class="cc-target-icon" data-target-icon="true">${targetIconStyle ? `<div class="cc-sprite" style="${targetIconStyle}"></div>` : ''}</div>
            <div class="cc-target-meta">
              <div class="cc-target-title">${isEn ? 'Craft' : '合成目标'}: ${htmlText(targetName)} ×${htmlText(chg?.target.count ?? 1)}</div>
              <div class="cc-badges">
                <span class="cc-badge ${diffLabel}">${diffLabel}</span>
                <span class="cc-device-pill">${deviceLabel}</span>
              </div>
            </div>
          </div>
          <div class="cc-actions-bar">
            <button type="button" class="cc-icon-btn" part="button" data-action="hint" title="${isEn ? 'Controls / Hint' : '操作提示'}">?</button>
            <button type="button" class="cc-icon-btn" part="button" data-action="reset" title="${isEn ? 'Return grid items' : '收回网格材料'}">↩</button>
            <button type="button" class="cc-icon-btn" part="button" data-action="reload" title="${isEn ? 'New challenge' : '换一题'}">↻</button>
          </div>
        </div>
        <div class="cc-workbench" part="workbench">
          <div class="cc-grid-3x3" part="grid">${gridHtml}</div>
          <div class="cc-arrow">➜</div>
          <div class="cc-slot output-slot ${preview ? 'ready' : ''}" part="slot output" data-output="true">${outSprite}${outCount}</div>
        </div>
        <div class="cc-inv-label">
          <span>${isEn ? 'Inventory' : '物品栏'}</span>
          ${isDesktop ? '' : `<button type="button" class="cc-touch-toggle" part="button" data-action="touch-mode">${touchLabel}</button>`}
        </div>
        <div class="cc-inventory" part="inventory">${invHtml}</div>
        ${hintHtml}
        <div class="cc-footer" part="footer">
          <div class="cc-status ${this.statusKind}" part="status">${htmlText(this.statusText)}</div>
          <div style="display:flex;align-items:center;gap:8px;">
            ${snap?.targetCrafted && this.statusKind !== 'passed' ? `<button type="button" class="cc-verify-btn" part="button" data-action="verify">${isEn ? 'Verify' : '提交'}</button>` : ''}
            <span class="cc-brand">CRAFTCHA</span>
          </div>
        </div>
        ${overlayHtml}
      </div>
      ${cursorHtml}
      <div class="cc-mc-tooltip hidden" role="tooltip"></div>
    `;
    const root = this.shadow.querySelector<HTMLElement>('.cc-root');
    if (root) this.bindEvents(root);
    this.updateTooltipDom();
  }
}

export function registerCraftchaWidget(tagName = 'craftcha-widget'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, CraftchaWidgetElement);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'craftcha-widget': CraftchaWidgetElement;
  }
}
