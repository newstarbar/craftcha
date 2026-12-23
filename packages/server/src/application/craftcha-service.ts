import type {
  ChallengeRequest,
  ChallengeResponse,
  Difficulty,
  GeneratedChallengePlan,
  SiteVerifyRequest,
  SiteVerifyResponse,
  VerifyRequest,
  VerifyResponse,
} from '@craftcha/core';
import { DefaultPackProvider, type ResourcePackProvider } from '@craftcha/assets-default';
import {
  MemoryCacheAdapter,
  StatelessHmacCodec,
  type CacheAdapter,
  type StoredChallenge,
  type StoredPassToken,
} from '../cache/store.js';
import { ChallengeGenerator } from '../generator/challenge-generator.js';
import { RateLimitError, type CraftchaInterceptor, type RequestContext } from '../interceptor/pipeline.js';
import { ChallengeValidator } from '../validator/challenge-validator.js';

export interface CraftchaServiceConfig {
  readonly secret: string;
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
  private readonly mode: 'stateful' | 'stateless';
  private readonly cache: CacheAdapter;
  private resourcePack: ResourcePackProvider;
  private readonly interceptors: readonly CraftchaInterceptor[];
  private readonly generator: ChallengeGenerator;
  private readonly validator: ChallengeValidator;
  private readonly hmac: StatelessHmacCodec;
  private readonly passTokenTtlMs: number;
  private readonly debug: boolean;
  private readonly debugPlans = new Map<string, GeneratedChallengePlan>();

  constructor(config: CraftchaServiceConfig) {
    this.secret = config.secret;
    this.mode = config.mode ?? 'stateful';
    this.cache = config.cache ?? new MemoryCacheAdapter();
    this.resourcePack = config.resourcePack ?? new DefaultPackProvider();
    this.interceptors = config.interceptors ?? [];
    this.passTokenTtlMs = config.passTokenTtlMs ?? 120_000;
    this.debug = config.debug ?? false;
    this.hmac = new StatelessHmacCodec(config.secret);
    this.validator = new ChallengeValidator();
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

  public async createChallenge(req: ChallengeRequest = {}, ctx: RequestContext = {}, escalationLevel = 0): Promise<ChallengeResponse> {
    for (const ic of this.interceptors) await ic.beforeChallenge?.(req, ctx);
    const bundle = await this.generator.generate(req, this.resourcePack, escalationLevel);
    let response = bundle.response;
    if (this.mode === 'stateless') {
      response = { ...response, challengeToken: this.hmac.seal('chg_v1', bundle.record) };
    } else {
      await this.cache.saveChallenge(bundle.record);
    }
    if (this.debug) this.debugPlans.set(bundle.record.challengeId, bundle.record.plan);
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

    let record: StoredChallenge | null = null;
    if (this.mode === 'stateless') {
      if (!req.challengeToken) return { status: 'failed', errorCode: 'INVALID_TOKEN', message: 'Missing stateless challengeToken.' };
      const unsealed = this.hmac.unseal<StoredChallenge>('chg_v1', req.challengeToken);
      if (!unsealed || unsealed.challengeId !== req.challengeId) return { status: 'failed', errorCode: 'INVALID_TOKEN', message: 'Invalid or tampered challengeToken.' };
      if (unsealed.expiresAt <= Date.now()) return { status: 'failed', errorCode: 'EXPIRED', message: 'Challenge has expired.' };
      if (this.cache.markSpentId) {
        const fresh = await this.cache.markSpentId(`chg:${unsealed.challengeId}`, unsealed.expiresAt);
        if (!fresh) return { status: 'failed', errorCode: 'ALREADY_USED', message: 'Challenge has already been used.' };
      }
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
      const nextChallenge = await this.createChallenge({ difficulty: nextDifficulty(record.difficulty) }, ctx, record.escalationLevel + 1);
      response = {
        status: 'escalate',
        reason: 'risk_elevated',
        nextChallenge,
        ...(this.debug ? { debug: { risk: outcome.risk } } : {}),
      };
    } else {
      const expiresAt = Date.now() + this.passTokenTtlMs;
      const challengeTs = new Date(record.createdAt).toISOString();
      const passToken = this.hmac.seal('mcc_v1', { cid: record.challengeId, ts: challengeTs, rs: outcome.risk.riskScore, exp: expiresAt });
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
    if (!req.secret || req.secret !== this.secret) {
      response = { success: false, errorCodes: ['invalid-input-secret'] };
    } else if (!req.token) {
      response = { success: false, errorCodes: ['missing-input-response'] };
    } else {
      const parsed = this.hmac.unseal<{ cid: string; ts: string; rs: number; exp: number }>('mcc_v1', req.token);
      if (!parsed) response = { success: false, errorCodes: ['invalid-input-response'] };
      else if (parsed.exp <= Date.now()) response = { success: false, errorCodes: ['timeout-or-duplicate'] };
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
