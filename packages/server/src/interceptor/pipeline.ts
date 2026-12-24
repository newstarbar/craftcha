import type {
  ChallengeRequest,
  ChallengeResponse,
  SiteVerifyRequest,
  SiteVerifyResponse,
  VerifyRequest,
  VerifyResponse,
} from '@craftcha/core';

export interface RequestContext {
  readonly remoteIp?: string;
  readonly userAgent?: string;
}

export interface CraftchaInterceptor {
  beforeChallenge?(req: ChallengeRequest, ctx: RequestContext): Promise<void> | void;
  afterChallenge?(res: ChallengeResponse, ctx: RequestContext): Promise<void> | void;
  beforeVerify?(req: VerifyRequest, ctx: RequestContext): Promise<void> | void;
  afterVerify?(res: VerifyResponse, ctx: RequestContext): Promise<void> | void;
  beforeSiteVerify?(req: SiteVerifyRequest, ctx: RequestContext): Promise<void> | void;
  afterSiteVerify?(res: SiteVerifyResponse, ctx: RequestContext): Promise<void> | void;
}

export class RateLimitError extends Error {
  public readonly code = 'RATE_LIMITED' as const;
  constructor(message = 'Too many requests. Please slow down.') {
    super(message);
    this.name = 'RateLimitError';
  }
}

export interface SlidingWindowOptions {
  readonly windowMs?: number;
  readonly maxRequests?: number;
}

export class MemoryRateLimitInterceptor implements CraftchaInterceptor {
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private nextSweep = 0;
  private readonly buckets = new Map<string, number[]>();

  constructor(options: SlidingWindowOptions = {}) {
    this.windowMs = options.windowMs ?? 60_000;
    this.maxRequests = options.maxRequests ?? 60;
  }

  private check(key: string): void {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    if (now >= this.nextSweep) {
      for (const [k, v] of this.buckets) if ((v.at(-1) ?? 0) <= cutoff) this.buckets.delete(k);
      this.nextSweep = now + Math.min(this.windowMs, 60000);
    }
    if (!this.buckets.has(key) && this.buckets.size >= 100000) throw new RateLimitError();
    const recent = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxRequests) {
      this.buckets.set(key, recent);
      throw new RateLimitError();
    }
    recent.push(now);
    this.buckets.set(key, recent);
  }

  public beforeChallenge(_req: ChallengeRequest, ctx: RequestContext): void {
    this.check(`chg:${ctx.remoteIp ?? 'anonymous'}`);
  }

  public beforeSiteVerify(_req: SiteVerifyRequest, ctx: RequestContext): void {
    this.check(`site:${ctx.remoteIp ?? 'anonymous'}`);
  }

  public beforeVerify(_req: VerifyRequest, ctx: RequestContext): void {
    this.check(`ver:${ctx.remoteIp ?? 'anonymous'}`);
  }
}
