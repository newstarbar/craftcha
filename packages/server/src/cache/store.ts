import { sha256Sync, type Difficulty, type GeneratedChallengePlan } from '@craftcha/core';
import { base64ToUint8, uint8ToBase64 } from '@craftcha/assets-default';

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
  get(key: string): Promise<string | null>;
  del(key: string): Promise<number>;
}

export class RedisCacheAdapter implements CacheAdapter {
  constructor(private readonly client: MinimalRedisClient, private readonly prefix = 'craftcha:') {}

  public async saveChallenge(record: StoredChallenge): Promise<void> {
    await this.client.set(`${this.prefix}chg:${record.challengeId}`, JSON.stringify(record), { px: Math.max(1000, record.expiresAt - Date.now()) });
  }

  public async consumeChallenge(challengeId: string): Promise<StoredChallenge | null> {
    const key = `${this.prefix}chg:${challengeId}`;
    const raw = this.client.getdel ? await this.client.getdel(key) : await (async () => { const v = await this.client.get(key); if (v) await this.client.del(key); return v; })();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredChallenge;
    return parsed.expiresAt > Date.now() ? parsed : null;
  }

  public async savePassToken(record: StoredPassToken): Promise<void> {
    await this.client.set(`${this.prefix}pass:${record.token}`, JSON.stringify(record), { px: Math.max(1000, record.expiresAt - Date.now()) });
  }

  public async consumePassToken(token: string): Promise<StoredPassToken | null> {
    const key = `${this.prefix}pass:${token}`;
    const raw = this.client.getdel ? await this.client.getdel(key) : await (async () => { const v = await this.client.get(key); if (v) await this.client.del(key); return v; })();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPassToken;
    return parsed.expiresAt > Date.now() ? parsed : null;
  }

  public async markSpentId(id: string, expiresAt: number): Promise<boolean> {
    const res = await this.client.set(`${this.prefix}spent:${id}`, '1', { px: Math.max(1000, expiresAt - Date.now()), nx: true });
    return res !== null;
  }
}

export function signHmac(payload: string, secret: string): string {
  const inner = sha256Sync(`${secret}:inner:${payload}`);
  return sha256Sync(`${secret}:outer:${inner}`).slice(0, 32);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toBase64Url(str: string): string {
  return uint8ToBase64(new TextEncoder().encode(str)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64url: string): string {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  return new TextDecoder().decode(base64ToUint8(b64 + pad));
}

export class StatelessHmacCodec {
  constructor(private readonly secret: string) {}
  public seal<T extends object>(prefix: string, payload: T): string {
    const body = toBase64Url(JSON.stringify(payload));
    const sig = signHmac(`${prefix}.${body}`, this.secret);
    return `${prefix}.${body}.${sig}`;
  }
  public unseal<T>(prefix: string, token: string): T | null {
    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== prefix) return null;
    const expected = signHmac(`${prefix}.${parts[1]!}`, this.secret);
    if (!constantTimeEqual(parts[2]!, expected)) return null;
    try { return JSON.parse(fromBase64Url(parts[1]!)) as T; } catch { return null; }
  }
}
