import type {
  ChallengeRequest,
  ChallengeResponse,
  Difficulty,
  GeneratedChallengePlan,
  HintMode,
  RiskThresholds,
  SiteVerifyRequest,
  SiteVerifyResponse,
  VerifyRequest,
  VerifyResponse,
} from '@craftcha/core';
import { DefaultPackProvider, type ResourcePackProvider } from '@craftcha/assets-default';
import {
  MemoryCacheAdapter,
  type CacheAdapter,
  type StoredChallenge,
  type StoredPassToken,
} from '../cache/store.js';
import { ChallengeEnvelope, newPassToken } from '../cache/token.js';
import { validChallenge, validVerify, validSiteVerify } from '../validator/schema.js';
import { ChallengeGenerator } from '../generator/challenge-generator.js';
import { MemoryRateLimitInterceptor, RateLimitError, type CraftchaInterceptor, type RequestContext } from '../interceptor/pipeline.js';
import { ChallengeValidator } from '../validator/challenge-validator.js';

export interface CraftchaServiceConfig {
  readonly secret: string;
  readonly allowClientTuning?: boolean;
  readonly difficulty?: Difficulty;
  /** Server-owned default hint mode when client tuning is disabled (defaults to 'name'). */
  readonly hintMode?: HintMode;
  /** Default locale when client does not specify one (defaults to 'zh'). */
  readonly locale?: 'en' | 'zh';
  /** Optional custom behavioral risk thresholds (defaults to passMax: 35, escalateMax: 69). */
  readonly riskThresholds?: RiskThresholds;
  readonly challengeKey?: string;
  readonly mode?: 'stateful' | 'stateless';
  readonly cache?: CacheAdapter;
  readonly resourcePack?: ResourcePackProvider;
  readonly interceptors?: readonly CraftchaInterceptor[];
  readonly challengeTtlMs?: number;
  readonly passTokenTtlMs?: number;
  readonly tileSize?: number;
  readonly debug?: boolean;
  readonly rng?: () => number;
}

function nextDifficulty(d: Difficulty): Difficulty {
  return d === 'easy' ? 'medium' : 'hard';
}

export class CraftchaService {
  private readonly secret: string;
  private readonly allowClientTuning: boolean;
  private readonly difficulty: Difficulty;
  private readonly hintMode: HintMode;
  private readonly defaultLocale?: 'en' | 'zh';
  private readonly mode: 'stateful' | 'stateless';
  private readonly cache: CacheAdapter;
  private resourcePack: ResourcePackProvider;
  private readonly interceptors: readonly CraftchaInterceptor[];
  private readonly generator: ChallengeGenerator;
  private readonly validator: ChallengeValidator;
  private readonly envelope?: ChallengeEnvelope;
  private readonly passTokenTtlMs: number;
  private readonly debug: boolean;
  private readonly debugPlans = new Map<string, GeneratedChallengePlan>();

  constructor(config: CraftchaServiceConfig) {
    if (!config.secret) throw new Error('Site secret is required.');
    this.secret = config.secret;
    this.allowClientTuning = config.allowClientTuning ?? config.debug ?? false;
    this.difficulty = config.difficulty ?? 'medium';
    this.hintMode = config.hintMode ?? 'name';
    this.defaultLocale = config.locale;
    this.mode = config.mode ?? 'stateful';
    this.cache = config.cache ?? new MemoryCacheAdapter();
    this.resourcePack = config.resourcePack ?? new DefaultPackProvider();
    this.interceptors = config.interceptors ?? [new MemoryRateLimitInterceptor()];
    this.passTokenTtlMs = config.passTokenTtlMs ?? 120_000;
    this.debug = config.debug ?? false;
    if (this.mode === 'stateless') {
      if (config.challengeKey === config.secret) throw new Error('Site and challenge keys must be independent.');
      if (!this.cache.markSpentId) throw new Error('Stateless mode requires an atomic replay store.');
      this.envelope = new ChallengeEnvelope(config.challengeKey);
    }
    this.validator = new ChallengeValidator({ riskThresholds: config.riskThresholds });
    this.generator = new ChallengeGenerator({
      ttlMs: config.challengeTtlMs ?? 180_000,
      tileSize: config.tileSize ?? 32,
      rng: config.rng,
    });
  }

  public setResourcePack(pack: ResourcePackProvider): void { this.resourcePack = pack; }
  public getResourcePack(): ResourcePackProvider { return this.resourcePack; }
  public getDebugPlan(challengeId: string): GeneratedChallengePlan | undefined {
    return this.debug ? this.debugPlans.get(challengeId) : undefined;
  }

  public async createChallenge(req: ChallengeRequest = {}, ctx: RequestContext = {}): Promise<ChallengeResponse> {
    if (!validChallenge(req)) throw new TypeError('Invalid challenge request.');
    const locale = req.locale ?? this.defaultLocale;
    const options: ChallengeRequest = this.allowClientTuning
      ? { ...req, ...(locale ? { locale } : {}) }
      : {
          difficulty: this.difficulty,
          hintMode: this.hintMode,
          ...(locale ? { locale } : {}),
        };
    return this.issue(options, ctx, 0);
  }

  private async issue(req: ChallengeRequest, ctx: RequestContext, escalationLevel: number): Promise<ChallengeResponse> {
    for (const ic of this.interceptors) await ic.beforeChallenge?.(req, ctx);
    if (!validChallenge(req)) throw new TypeError('Invalid challenge request.');
    const bundle = await this.generator.generate(req, this.resourcePack, escalationLevel);
    let response = bundle.response;
    if (this.mode === 'stateless') {
      response = { ...response, challengeToken: await this.envelope!.seal(bundle.record) };
    } else {
      await this.cache.saveChallenge(bundle.record);
    }
    if (this.debug) {
      if (this.debugPlans.size >= 64) this.debugPlans.delete(this.debugPlans.keys().next().value!);
      this.debugPlans.set(bundle.record.challengeId, bundle.record.plan);
    }
    for (const ic of this.interceptors) await ic.afterChallenge?.(response, ctx);
    return response;
  }

  public async verify(req: VerifyRequest, ctx: RequestContext = {}): Promise<VerifyResponse> {
    try {
      for (const ic of this.interceptors) await ic.beforeVerify?.(req, ctx);
    } catch (err) {
      if (err instanceof RateLimitError) return { status: 'failed', errorCode: 'RATE_LIMITED', message: err.message };
      throw err;
    }

    if (!validVerify(req)) return { status: 'failed', errorCode: 'INVALID_SEQUENCE', message: 'Invalid verification request.' };
    let record: StoredChallenge | null = null;
    if (this.mode === 'stateless') {
      if (!req.challengeToken) return { status: 'failed', errorCode: 'INVALID_TOKEN', message: 'Missing stateless challengeToken.' };
      const unsealed = await this.envelope!.open<StoredChallenge>(req.challengeToken);
      if (!unsealed || unsealed.challengeId !== req.challengeId) return { status: 'failed', errorCode: 'INVALID_TOKEN', message: 'Invalid or tampered challengeToken.' };
      if (unsealed.expiresAt <= Date.now()) return { status: 'failed', errorCode: 'EXPIRED', message: 'Challenge has expired.' };
      const fresh = await this.cache.markSpentId!(`chg:${unsealed.challengeId}`, unsealed.expiresAt);
      if (fresh !== true) return { status: 'failed', errorCode: 'ALREADY_USED', message: 'Challenge has already been used.' };
      record = unsealed;
    } else {
      record = await this.cache.consumeChallenge(req.challengeId);
      if (!record) return { status: 'failed', errorCode: 'ALREADY_USED', message: 'Challenge not found, expired, or already used.' };
    }

    const outcome = this.validator.validate(record, req);
    let response: VerifyResponse;

    if (outcome.kind === 'reject') {
      response = {
        status: 'failed',
        errorCode: outcome.errorCode,
        message: outcome.message,
        ...(this.debug && outcome.risk ? { debug: { risk: outcome.risk } } : {}),
      };
    } else if (outcome.kind === 'escalate') {
      const nextChallenge = await this.issue(
        {
          difficulty: nextDifficulty(record.difficulty),
          hintMode: this.hintMode,
          ...(this.defaultLocale ? { locale: this.defaultLocale } : {}),
        },
        ctx,
        record.escalationLevel + 1
      );
      response = {
        status: 'escalate',
        reason: 'risk_elevated',
        nextChallenge,
        ...(this.debug ? { debug: { risk: outcome.risk } } : {}),
      };
    } else {
      const expiresAt = Date.now() + this.passTokenTtlMs;
      const challengeTs = new Date(record.createdAt).toISOString();
      const passToken = await newPassToken();
      const storedPass: StoredPassToken = { token: passToken, challengeId: record.challengeId, challengeTs, riskScore: outcome.risk.riskScore, expiresAt };
      await this.cache.savePassToken(storedPass);
      response = {
        status: 'passed',
        passToken,
        expiresIn: Math.floor(this.passTokenTtlMs / 1000),
        ...(this.debug ? { debug: { risk: outcome.risk, actionCount: req.actions.length } } : {}),
      };
    }

    for (const ic of this.interceptors) await ic.afterVerify?.(response, ctx);
    return response;
  }

  public async siteverify(req: SiteVerifyRequest, ctx: RequestContext = {}): Promise<SiteVerifyResponse> {
    for (const ic of this.interceptors) await ic.beforeSiteVerify?.(req, ctx);
    let response: SiteVerifyResponse;
    if (!validSiteVerify(req)) return { success: false, errorCodes: ['invalid-request'] };
    if (!req.secret || req.secret !== this.secret) {
      response = { success: false, errorCodes: ['invalid-input-secret'] };
    } else if (!req.token) {
      response = { success: false, errorCodes: ['missing-input-response'] };
    } else {
      if (!/^mcc_v2\.[A-Za-z0-9_-]{43}$/.test(req.token)) response = { success: false, errorCodes: ['invalid-input-response'] };
      else {
        const stored = await this.cache.consumePassToken(req.token);
        response = stored
          ? { success: true, challengeTs: stored.challengeTs, riskScore: stored.riskScore, errorCodes: [] }
          : { success: false, errorCodes: ['timeout-or-duplicate'] };
      }
    }
    for (const ic of this.interceptors) await ic.afterSiteVerify?.(response, ctx);
    return response;
  }
}
