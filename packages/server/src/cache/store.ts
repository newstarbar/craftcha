import type { Difficulty, GeneratedChallengePlan } from '@craftcha/core';

export interface StoredChallenge {
  readonly challengeId: string;
  readonly plan: GeneratedChallengePlan;
  readonly difficulty: Difficulty;
  readonly expiresAt: number;
  readonly createdAt: number;
  readonly escalationLevel: number;
}

export interface StoredPassToken {
  readonly token: string;
  readonly challengeId: string;
  readonly challengeTs: string;
  readonly riskScore: number;
  readonly expiresAt: number;
}

export interface CacheAdapter {
  saveChallenge(record: StoredChallenge): Promise<void>;
  consumeChallenge(challengeId: string): Promise<StoredChallenge | null>;
  savePassToken(record: StoredPassToken): Promise<void>;
  consumePassToken(token: string): Promise<StoredPassToken | null>;
  markSpentId?(id: string, expiresAt: number): Promise<boolean>;
}

export class MemoryCacheAdapter implements CacheAdapter {
  private readonly challenges = new Map<string, StoredChallenge>();
  private readonly passTokens = new Map<string, StoredPassToken>();
  private readonly spentIds = new Map<string, number>();

  private prune(now = Date.now()): void {
    for (const [k, v] of this.challenges) if (v.expiresAt <= now) this.challenges.delete(k);
    for (const [k, v] of this.passTokens) if (v.expiresAt <= now) this.passTokens.delete(k);
    for (const [k, exp] of this.spentIds) if (exp <= now) this.spentIds.delete(k);
  }

  public async saveChallenge(record: StoredChallenge): Promise<void> {
    this.prune();
    this.challenges.set(record.challengeId, record);
  }

  public async consumeChallenge(challengeId: string): Promise<StoredChallenge | null> {
    this.prune();
    const record = this.challenges.get(challengeId);
    if (!record) return null;
    this.challenges.delete(challengeId);
    return record.expiresAt > Date.now() ? record : null;
  }

  public async savePassToken(record: StoredPassToken): Promise<void> {
    this.prune();
    this.passTokens.set(record.token, record);
  }

  public async consumePassToken(token: string): Promise<StoredPassToken | null> {
    this.prune();
    const record = this.passTokens.get(token);
    if (!record) return null;
    this.passTokens.delete(token);
    return record.expiresAt > Date.now() ? record : null;
  }

  public async markSpentId(id: string, expiresAt: number): Promise<boolean> {
    this.prune();
    if (this.spentIds.has(id)) return false;
    this.spentIds.set(id, expiresAt);
    return true;
  }
}

export interface MinimalRedisClient {
  set(key: string, value: string, options?: { px?: number; nx?: boolean }): Promise<string | null>;
  getdel?(key: string): Promise<string | null>;
  /** Adapter for Redis 6.2+ GETDEL (or an atomic Lua implementation supplied by the host). */
  get?(key: string): Promise<string | null>;
  del?(key: string): Promise<number>;
}

export class RedisCacheAdapter implements CacheAdapter {
  constructor(private readonly client: MinimalRedisClient, private readonly prefix = 'craftcha:') {
    if (typeof client.getdel !== 'function') throw new Error('Redis adapter requires atomic GETDEL.');
  }

  public async saveChallenge(record: StoredChallenge): Promise<void> {
    const saved = await this.client.set(`${this.prefix}chg:${record.challengeId}`, JSON.stringify(record), { px: Math.max(1000, record.expiresAt - Date.now()) });
    if (saved !== 'OK') throw new Error('Replay store unavailable.');
  }

  public async consumeChallenge(challengeId: string): Promise<StoredChallenge | null> {
    const key = `${this.prefix}chg:${challengeId}`;
    const raw = await this.client.getdel!(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredChallenge;
    return parsed.expiresAt > Date.now() ? parsed : null;
  }

  public async savePassToken(record: StoredPassToken): Promise<void> {
    const saved = await this.client.set(`${this.prefix}pass:${record.token}`, JSON.stringify(record), { px: Math.max(1000, record.expiresAt - Date.now()) });
    if (saved !== 'OK') throw new Error('Replay store unavailable.');
  }

  public async consumePassToken(token: string): Promise<StoredPassToken | null> {
    const key = `${this.prefix}pass:${token}`;
    const raw = await this.client.getdel!(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPassToken;
    return parsed.expiresAt > Date.now() ? parsed : null;
  }

  public async markSpentId(id: string, expiresAt: number): Promise<boolean> {
    const res = await this.client.set(`${this.prefix}spent:${id}`, '1', { px: Math.max(1000, expiresAt - Date.now()), nx: true });
    return res === 'OK';
  }
}
