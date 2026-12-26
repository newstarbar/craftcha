import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import type { CraftchaService } from '../application/craftcha-service.js';
import { RateLimitError } from '../interceptor/pipeline.js';
import { validChallenge, validSiteVerify, validVerify } from '../validator/schema.js';

export interface CraftchaRoutesOptions {
  /** Optional route prefix, e.g. "/api/craftcha". Defaults to root "/". */
  readonly basePath?: string;
  readonly enableCors?: boolean;
  readonly corsOrigin?: string | string[];
  /** Obtained from the server socket or a host-verified proxy, never a raw client header. */
  readonly peerAddress?: (c: Context) => string | undefined;
}
function normalizeBasePath(basePath?: string): string {
  if (!basePath || basePath === '/') return '';
  const trimmed = basePath.trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '/') return '';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}
async function parse(c: Context, allowEmpty = false): Promise<unknown> {
  if (!c.req.raw.body && allowEmpty) return {};
  if (!/^application\/json(?:\s*;|$)/i.test(c.req.header('content-type') ?? '')) return null;
  try { return await c.req.json(); } catch { return null; }
}
export function createCraftchaRoutes(service: CraftchaService, options: CraftchaRoutesOptions = {}): Hono {
  const prefix = normalizeBasePath(options.basePath);
  const app = prefix ? new Hono().basePath(prefix) : new Hono();
  if (options.enableCors !== false && options.corsOrigin) {
    app.use('/*', cors({ origin: options.corsOrigin, allowMethods: ['GET', 'POST', 'OPTIONS'], allowHeaders: ['Content-Type', 'Authorization'] }));
  }
  app.use('/v1/*', bodyLimit({ maxSize: 512 * 1024, onError: (c) => c.json({ error: 'PAYLOAD_TOO_LARGE' }, 413) }));
  app.use('/v1/*', async (c, next) => { c.header('Cache-Control', 'no-store'); await next(); });
  app.onError((err, c) =>
    err instanceof RateLimitError
      ? c.json({ error: 'RATE_LIMITED', message: 'Too many requests.' }, 429)
      : c.json({ error: 'INTERNAL_ERROR', message: 'Service temporarily unavailable.' }, 500)
  );
  const ctx = (c: Context) => ({ remoteIp: options.peerAddress?.(c) ?? 'unknown', userAgent: c.req.header('user-agent') });
  app.get('/health', (c) => c.json({ status: 'ok', service: 'craftcha', timestamp: new Date().toISOString() }));
  app.post('/v1/captcha/challenge', async (c) => {
    const body = await parse(c, true);
    if (!validChallenge(body)) return c.json({ error: 'INVALID_REQUEST' }, 400);
    return c.json(await service.createChallenge(body, ctx(c)), 200);
  });
  app.post('/v1/captcha/verify', async (c) => {
    const body = await parse(c);
    if (!validVerify(body)) return c.json({ status: 'failed', errorCode: 'INVALID_SEQUENCE', message: 'Invalid verification request.' }, 400);
    const result = await service.verify(body, ctx(c));
    return c.json(result, result.status === 'failed' && result.errorCode === 'RATE_LIMITED' ? 429 : 200);
  });
  app.post('/v1/captcha/siteverify', async (c) => {
    const body = await parse(c);
    if (!validSiteVerify(body)) return c.json({ success: false, errorCodes: ['invalid-request'] }, 400);
    return c.json(await service.siteverify(body, ctx(c)), 200);
  });
  return app;
}
