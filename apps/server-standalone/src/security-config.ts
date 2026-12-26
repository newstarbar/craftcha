import { isIP } from 'node:net';
import type { Difficulty, HintMode } from '@craftcha/core';

const devSecret = 'dev_secret_change_me_in_production';
const list = (s?: string) => s?.split(',').map((v) => v.trim()).filter(Boolean) ?? [];
const normalize = (ip: string) => (ip.startsWith('::ffff:') ? ip.slice(7) : ip);

function parseEnum<T extends string>(raw: string | undefined, fallback: T, allowed: readonly T[], label: string): T {
  const val = (raw ?? fallback) as T;
  if (!allowed.includes(val)) throw new Error(`Invalid ${label}.`);
  return val;
}

function parseIntRange(raw: string | undefined, fallback: number, min: number, max: number, label: string): number {
  const val = raw === undefined || raw === '' ? fallback : Number(raw);
  if (!Number.isSafeInteger(val) || val < min || val > max) throw new Error(`Invalid ${label}.`);
  return val;
}

export function securityConfig(env: NodeJS.ProcessEnv) {
  const host = env.HOST ?? '127.0.0.1';
  const production = env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '::1'].includes(host);
  const secret = env.CRAFTCHA_SECRET ?? devSecret;
  const debug = env.CRAFTCHA_DEBUG === 'true';
  if (production && (secret.length < 32 || secret === devSecret || debug)) {
    throw new Error('A private 32+ character site secret and disabled debug are required.');
  }
  const mode = parseEnum(env.CRAFTCHA_MODE, 'stateful', ['stateful', 'stateless'] as const, 'challenge mode');
  const challengeKey = env.CRAFTCHA_CHALLENGE_KEY;
  if (production && mode === 'stateless' && (!challengeKey || challengeKey === secret)) {
    throw new Error('A separate random challenge key is required.');
  }
  const difficulty = parseEnum<Difficulty>(env.CRAFTCHA_DIFFICULTY, 'medium', ['easy', 'medium', 'hard'], 'difficulty');
  const hintMode = parseEnum<HintMode>(env.CRAFTCHA_HINT_MODE, 'name', ['name', 'icon_only', 'recipe_hint'], 'hint mode');
  const challengeTtlMs = parseIntRange(env.CRAFTCHA_CHALLENGE_TTL_MS, 180_000, 15_000, 900_000, 'challenge TTL');
  const passTokenTtlMs = parseIntRange(env.CRAFTCHA_PASS_TOKEN_TTL_MS, 120_000, 15_000, 600_000, 'pass token TTL');
  const tileSize = parseIntRange(env.CRAFTCHA_TILE_SIZE, 32, 16, 64, 'tile size');
  if (![16, 32, 48, 64].includes(tileSize)) throw new Error('Invalid tile size.');

  const corsOrigin = list(env.CRAFTCHA_CORS_ORIGIN ?? (production ? '' : 'http://localhost:5173,http://127.0.0.1:5173'));
  for (const origin of corsOrigin) {
    if (!production && origin === '*') continue;
    const u = new URL(origin);
    if (!['http:', 'https:'].includes(u.protocol) || u.origin !== origin || u.hostname.includes('*')) {
      throw new Error('Expected exact CORS origins.');
    }
  }
  const proxies = list(env.CRAFTCHA_TRUSTED_PROXIES).map(normalize);
  if (!proxies.every((ip) => isIP(ip))) throw new Error('Expected literal trusted proxy IP addresses.');
  const maxRequests = parseIntRange(env.CRAFTCHA_RATE_LIMIT_MAX, 60, 1, 100_000, 'request limit');
  const peer = (socket?: string, forwarded?: string) => {
    if (!socket || !isIP(socket)) return 'unknown';
    const remote = normalize(socket);
    // Only a single overwritten address from a specifically trusted reverse proxy is accepted.
    const value = forwarded?.trim();
    return proxies.includes(remote) && value && isIP(value) ? normalize(value) : remote;
  };
  return {
    host,
    production,
    secret,
    mode,
    challengeKey,
    debug,
    difficulty,
    hintMode,
    challengeTtlMs,
    passTokenTtlMs,
    tileSize,
    corsOrigin,
    maxRequests,
    peer,
  };
}
