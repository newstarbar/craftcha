import { describe, it, expect } from 'vitest';
import { solveChallenge, type ChallengeResponse, type PointerDelta, type SiteVerifyResponse, type VerifyResponse } from '@craftcha/core';
import { CraftchaService, MemoryRateLimitInterceptor, createCraftchaRoutes } from '../src/index.js';

const HUMAN_TRACK: PointerDelta[] = [
  [350, 80, 240, 0], [16, 6, -3, 1], [16, 18, -11, 1], [16, 32, -20, 1],
  [16, 22, -13, 1], [16, 9, -4, 1], [16, 3, -1, 2],
];

const HUMAN_SLOTS = [
  { slot: 'inv:0', rx: 0.36, ry: 0.61, t: 380 },
  { slot: 'grid:4', rx: 0.62, ry: 0.43, t: 540 },
  { slot: 'output', rx: 0.44, ry: 0.58, t: 880 },
];

describe('@craftcha/server — Full 6-Layer Integration Tests', () => {
  it('completes /challenge -> /verify -> /siteverify and blocks replays atomically', async () => {
    const service = new CraftchaService({ secret: 'sk_test_secret_123', debug: true });
    const app = createCraftchaRoutes(service);

    const chgRes = await app.request('/v1/captcha/challenge', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty: 'medium', hintMode: 'name' }),
    });
    expect(chgRes.status).toBe(200);
    const challenge = (await chgRes.json()) as ChallengeResponse;
    expect(challenge.challengeId).toMatch(/^chg_/);
    expect(challenge.atlas.image).toMatch(/^data:image\/png;base64,/);
    for (const tok of Object.keys(challenge.atlas.rects)) expect(tok).toMatch(/^t_[0-9a-f]{4}$/);

    const solved = solveChallenge(service.getDebugPlan(challenge.challengeId)!);
    expect(solved.solvable).toBe(true);

    const verifyPayload = {
      challengeId: challenge.challengeId, inputMode: 'mouse' as const,
      viewport: { w: 1440, h: 900, dpr: 2 }, actions: solved.actions,
      telemetry: { renderedAt: Date.now() - 2500, firstInteractMs: 350, trustedRatio: 1.0, slotHits: HUMAN_SLOTS, pointerTrack: HUMAN_TRACK },
    };

    const verified = (await (await app.request('/v1/captcha/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(verifyPayload),
    })).json()) as VerifyResponse;
    expect(verified.status).toBe('passed');
    if (verified.status !== 'passed') return;

    const replayVer = (await (await app.request('/v1/captcha/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(verifyPayload),
    })).json()) as VerifyResponse;
    expect(replayVer.status).toBe('failed');

    const sv = (await (await app.request('/v1/captcha/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: 'sk_test_secret_123', token: verified.passToken }),
    })).json()) as SiteVerifyResponse;
    expect(sv.success).toBe(true);

    const svReplay = (await (await app.request('/v1/captcha/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: 'sk_test_secret_123', token: verified.passToken }),
    })).json()) as SiteVerifyResponse;
    expect(svReplay.success).toBe(false);
    expect(svReplay.errorCodes).toContain('timeout-or-duplicate');
  });

  it('supports stateless HMAC mode and rejects tampered tokens', async () => {
    const service = new CraftchaService({ secret: 'sk_stateless_999', mode: 'stateless', debug: true });
    const challenge = await service.createChallenge({ difficulty: 'easy' });
    const solved = solveChallenge(service.getDebugPlan(challenge.challengeId)!);

    const tampered = await service.verify({
      challengeId: challenge.challengeId, challengeToken: `${challenge.challengeToken}tamper`,
      inputMode: 'touch', viewport: { w: 390, h: 844, dpr: 3 }, actions: solved.actions,
      telemetry: { renderedAt: Date.now() - 2000, firstInteractMs: 420, trustedRatio: 1.0, slotHits: HUMAN_SLOTS, pointerTrack: [] },
    });
    expect(tampered.status).toBe('failed');

    const ok = await service.verify({
      challengeId: challenge.challengeId, challengeToken: challenge.challengeToken,
      inputMode: 'touch', viewport: { w: 390, h: 844, dpr: 3 }, actions: solved.actions,
      telemetry: { renderedAt: Date.now() - 2000, firstInteractMs: 420, trustedRatio: 1.0, slotHits: HUMAN_SLOTS, pointerTrack: [] },
    });
    expect(ok.status).toBe('passed');
  });

  it('escalates medium-risk submissions to a harder nextChallenge', async () => {
    const service = new CraftchaService({ secret: 'sk_esc', debug: true });
    const challenge = await service.createChallenge({ difficulty: 'easy' });
    const solved = solveChallenge(service.getDebugPlan(challenge.challengeId)!);
    const res = await service.verify({
      challengeId: challenge.challengeId, inputMode: 'touch', viewport: { w: 400, h: 800, dpr: 2 },
      actions: solved.actions,
      telemetry: {
        renderedAt: Date.now() - 2000, firstInteractMs: 320, trustedRatio: 1.0,
        slotHits: [
          { slot: 'inv:0', rx: 0.5, ry: 0.5, t: 350 }, { slot: 'grid:4', rx: 0.5, ry: 0.5, t: 550 },
          { slot: 'output', rx: 0.5, ry: 0.5, t: 850 }, { slot: 'inv:1', rx: 0.5, ry: 0.5, t: 1050 },
        ],
        pointerTrack: [],
      },
    });
    expect(res.status).toBe('escalate');
  });

  it('enforces sliding-window per-IP rate limiting', async () => {
    const service = new CraftchaService({ secret: 'sk_rl', interceptors: [new MemoryRateLimitInterceptor({ windowMs: 60_000, maxRequests: 2 })] });
    const app = createCraftchaRoutes(service);
    expect((await app.request('/v1/captcha/challenge', { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.10' } })).status).toBe(200);
    expect((await app.request('/v1/captcha/challenge', { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.10' } })).status).toBe(200);
    expect((await app.request('/v1/captcha/challenge', { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.10' } })).status).toBe(429);
  });
});
