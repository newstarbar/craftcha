import { describe, it, expect } from 'vitest';
import { securityConfig } from '../src/security-config.js';

describe('standalone security configuration', () => {
  const prod = { NODE_ENV: 'production', CRAFTCHA_SECRET: 'x'.repeat(40) };

  it('uses loopback and explicit local CORS defaults', () => {
    const c = securityConfig({});
    expect(c.host).toBe('127.0.0.1');
    expect(c.corsOrigin).not.toContain('*');
    expect(c.difficulty).toBe('medium');
    expect(c.hintMode).toBe('name');
    expect(c.challengeTtlMs).toBe(180_000);
    expect(c.passTokenTtlMs).toBe(120_000);
    expect(c.tileSize).toBe(32);
  });

  it.each([
    { NODE_ENV: 'production' },
    { HOST: '0.0.0.0' },
    { ...prod, CRAFTCHA_DEBUG: 'true' },
    { ...prod, CRAFTCHA_CORS_ORIGIN: '*' },
    { ...prod, CRAFTCHA_MODE: 'stateless' },
    { ...prod, CRAFTCHA_MODE: 'stateless', CRAFTCHA_CHALLENGE_KEY: prod.CRAFTCHA_SECRET },
    { ...prod, CRAFTCHA_RATE_LIMIT_MAX: 'NaN' },
    { ...prod, CRAFTCHA_CORS_ORIGIN: 'https://example.com/p' },
    { ...prod, CRAFTCHA_TRUSTED_PROXIES: '*' },
    { ...prod, CRAFTCHA_DIFFICULTY: 'impossible' },
    { ...prod, CRAFTCHA_HINT_MODE: 'spoiler' },
    { ...prod, CRAFTCHA_CHALLENGE_TTL_MS: '100' },
    { ...prod, CRAFTCHA_PASS_TOKEN_TTL_MS: '9999999' },
    { ...prod, CRAFTCHA_TILE_SIZE: '24' },
  ])('refuses unsafe or invalid production setup %#', (env) => {
    expect(() => securityConfig(env)).toThrow();
  });

  it('parses valid policy tuning env vars', () => {
    const c = securityConfig({
      ...prod,
      CRAFTCHA_DIFFICULTY: 'hard',
      CRAFTCHA_HINT_MODE: 'icon_only',
      CRAFTCHA_CHALLENGE_TTL_MS: '120000',
      CRAFTCHA_PASS_TOKEN_TTL_MS: '60000',
      CRAFTCHA_TILE_SIZE: '48',
    });
    expect(c.difficulty).toBe('hard');
    expect(c.hintMode).toBe('icon_only');
    expect(c.challengeTtlMs).toBe(120_000);
    expect(c.passTokenTtlMs).toBe(60_000);
    expect(c.tileSize).toBe(48);
  });

  it('keeps same-origin by default in production', () => {
    expect(securityConfig(prod).corsOrigin).toEqual([]);
  });

  it('only trusts a single overwritten address from an explicitly trusted peer', () => {
    const c = securityConfig({ ...prod, CRAFTCHA_TRUSTED_PROXIES: '127.0.0.1' });
    expect(c.peer('192.0.2.1', '10.0.0.1')).toBe('192.0.2.1');
    expect(c.peer('::ffff:127.0.0.1', '192.0.2.15')).toBe('192.0.2.15');
    expect(c.peer('127.0.0.1', 'x, 192.0.2.15')).toBe('127.0.0.1');
  });
});
