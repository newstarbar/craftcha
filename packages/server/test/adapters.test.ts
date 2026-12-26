import { EventEmitter } from 'node:events';
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  CraftchaService,
  CraftchaSiteVerifyClient,
  createCraftchaFetchHandler,
  createCraftchaNodeHandler,
  createCraftchaRoutes,
  extractCraftchaToken,
  verifyCraftchaToken,
  type CraftchaNodeRequest,
  type CraftchaNodeResponse,
} from '../src/index.js';
import { unitTrace } from './contract-fixture.js';

function createMockNodeReqRes(options: {
  method?: string;
  url?: string;
  headers?: Record<string, string>;
  body?: string;
  preParsedBody?: unknown;
  remoteAddress?: string;
}) {
  const emitter = new EventEmitter();
  const req: CraftchaNodeRequest = {
    method: options.method ?? 'GET',
    url: options.url ?? '/',
    headers: options.headers ?? { host: 'localhost:8787' },
    socket: { remoteAddress: options.remoteAddress ?? '127.0.0.1' },
    readableEnded: options.preParsedBody !== undefined,
    body: options.preParsedBody,
    on: (ev, listener) => emitter.on(ev, listener),
    pause: () => {},
  };

  const responseHeaders = new Map<string, string>();
  let responseBody = '';
  const res: CraftchaNodeResponse = {
    statusCode: 200,
    setHeader(name, value) {
      responseHeaders.set(name.toLowerCase(), Array.isArray(value) ? value.join(', ') : String(value));
    },
    end(chunk) {
      if (chunk instanceof Uint8Array) responseBody += new TextDecoder().decode(chunk);
      else if (typeof chunk === 'string') responseBody += chunk;
    },
  };

  const sendBody = () => {
    if (options.preParsedBody === undefined) {
      if (options.body) emitter.emit('data', new TextEncoder().encode(options.body));
      emitter.emit('end');
    }
  };

  return { req, res, sendBody, getHeaders: () => responseHeaders, getBody: () => responseBody };
}

afterEach(() => vi.useRealTimers());

describe('@craftcha/server — Framework Adapters & SiteVerify Client', () => {
  it('supports mounting Hono and Fetch handlers under a custom basePath', async () => {
    const service = new CraftchaService({ secret: 'test-secret', hintMode: 'icon_only', difficulty: 'hard' });
    const honoApp = createCraftchaRoutes(service, { basePath: '/api/craftcha/' });
    const healthRes = await honoApp.request('/api/craftcha/health');
    expect(healthRes.status).toBe(200);
    expect((await healthRes.json()).status).toBe('ok');

    const fetchHandler = createCraftchaFetchHandler(service, { basePath: '/api/craftcha' });
    const chRes = await fetchHandler(
      new Request('https://example.com/api/craftcha/v1/captcha/challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ difficulty: 'easy', hintMode: 'recipe_hint' }),
      })
    );
    expect(chRes.status).toBe(200);
    const ch = await chRes.json();
    // Server-owned policy overrides client request when allowClientTuning is false
    expect(ch.difficulty).toBe('hard');
    expect(ch.hintMode).toBe('icon_only');
    expect(ch.target.hintLabel).toBeUndefined();
  });

  it('handles Node HTTP / Express middleware requests, forwards unknown paths to next(), and enforces payload limits', async () => {
    const service = new CraftchaService({ secret: 'node-adapter-secret', debug: true });
    const handler = createCraftchaNodeHandler(service, { basePath: '/api/craftcha' });

    // 1. Unmatched route calls next() when mounted as middleware
    const next = vi.fn();
    const { req: req1, res: res1 } = createMockNodeReqRes({ url: '/api/other' });
    await handler(req1, res1, next);
    expect(next).toHaveBeenCalledTimes(1);

    // 2. Health check works
    const { req: req2, res: res2, getBody: getBody2 } = createMockNodeReqRes({ url: '/api/craftcha/health' });
    await handler(req2, res2);
    expect(res2.statusCode).toBe(200);
    expect(JSON.parse(getBody2()).service).toBe('craftcha');

    // 3. Streamed POST challenge creation works
    const { req: req3, res: res3, sendBody: sendBody3, getBody: getBody3 } = createMockNodeReqRes({
      method: 'POST',
      url: '/api/craftcha/v1/captcha/challenge',
      headers: { host: 'localhost:8787', 'content-type': 'application/json' },
      body: JSON.stringify({ difficulty: 'easy', locale: 'en' }),
    });
    const p3 = handler(req3, res3);
    sendBody3();
    await p3;
    expect(res3.statusCode).toBe(200);
    expect(JSON.parse(getBody3()).challengeId).toMatch(/^chg_[0-9a-f]{32}$/);

    // 4. Supports pre-parsed req.body (Express json middleware)
    const { req: req4, res: res4, getBody: getBody4 } = createMockNodeReqRes({
      method: 'POST',
      url: '/api/craftcha/v1/captcha/challenge',
      headers: { host: 'localhost:8787', 'content-type': 'application/json' },
      preParsedBody: { difficulty: 'easy' },
    });
    await handler(req4, res4);
    expect(res4.statusCode).toBe(200);
    expect(JSON.parse(getBody4()).difficulty).toBe('easy');

    // 5. Enforces maxBodyBytes
    const tightHandler = createCraftchaNodeHandler(service, { maxBodyBytes: 16 });
    const { req: req5, res: res5, sendBody: sendBody5, getBody: getBody5 } = createMockNodeReqRes({
      method: 'POST',
      url: '/v1/captcha/challenge',
      headers: { host: 'localhost:8787', 'content-type': 'application/json' },
      body: JSON.stringify({ difficulty: 'easy', locale: 'en' }),
    });
    const p5 = tightHandler(req5, res5);
    sendBody5();
    await p5;
    expect(res5.statusCode).toBe(413);
    expect(JSON.parse(getBody5()).error).toBe('PAYLOAD_TOO_LARGE');
  });

  it('supports custom riskThresholds on CraftchaService', async () => {
    const time = Date.UTC(2026, 1, 1);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(time);

    const service = new CraftchaService({
      secret: 'threshold-test',
      debug: true,
      riskThresholds: { passMax: 10, escalateMax: 20 },
    });
    const ch = await service.createChallenge({ difficulty: 'easy', targetItem: 'oak_planks' });
    vi.setSystemTime(time + 3000);
    const req = unitTrace(ch.challengeId, time, 'touch');
    // Dead-center hits score 36 -> with escalateMax: 20, should reject immediately instead of escalating
    const res = await service.verify({
      ...req,
      telemetry: {
        ...req.telemetry,
        slotHits: req.telemetry.slotHits.map((h) => ({ ...h, rx: 0.5, ry: 0.5 })),
      },
    });
    expect(res.status).toBe('failed');
    if (res.status === 'failed') expect(res.errorCode).toBe('RISK_REJECTED');
  });

  it('verifies tokens end-to-end with CraftchaSiteVerifyClient and extractCraftchaToken', async () => {
    const time = Date.UTC(2026, 1, 1);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(time);

    const service = new CraftchaService({ secret: 'client-secret', debug: true });
    const fetchHandler = createCraftchaFetchHandler(service);
    const mockFetch: typeof fetch = (input, init) => {
      const req = input instanceof Request ? input : new Request(String(input), init);
      return fetchHandler(req);
    };

    const ch = await service.createChallenge({ difficulty: 'easy', targetItem: 'oak_planks' });
    vi.setSystemTime(time + 3000);
    const verified = await service.verify(unitTrace(ch.challengeId, time, 'touch'));
    expect(verified.status).toBe('passed');
    const passToken = verified.status === 'passed' ? verified.passToken : '';

    // Token extraction across FormData, URLSearchParams, and plain objects
    const params = new URLSearchParams({ 'craftcha-response': passToken });
    expect(extractCraftchaToken(params)).toBe(passToken);
    expect(extractCraftchaToken({ 'craftcha-response': passToken })).toBe(passToken);
    expect(extractCraftchaToken({ custom_field: passToken }, 'custom_field')).toBe(passToken);
    expect(extractCraftchaToken({})).toBeNull();

    const client = new CraftchaSiteVerifyClient({
      endpoint: 'https://captcha.example.com/',
      secret: 'client-secret',
      fetch: mockFetch,
    });

    const first = await client.verifyPayload(params, { remoteIp: '198.51.100.10' });
    expect(first.success).toBe(true);
    expect(first.errorCodes).toEqual([]);

    // One-use enforcement
    const second = await client.verify(passToken);
    expect(second.success).toBe(false);
    expect(second.errorCodes).toContain('timeout-or-duplicate');

    // Graceful failure handling on missing token / network failure
    expect((await verifyCraftchaToken({ endpoint: 'https://x.test', secret: 's', token: '' })).errorCodes).toEqual([
      'missing-input-response',
    ]);
    const netFail = await verifyCraftchaToken({
      endpoint: 'https://x.test',
      secret: 's',
      token: passToken,
      fetch: async () => {
        throw new Error('ECONNREFUSED');
      },
    });
    expect(netFail).toEqual({ success: false, errorCodes: ['network-error'] });
  });
});
