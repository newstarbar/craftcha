import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { ChallengeRequest, SiteVerifyRequest, VerifyRequest } from '@craftcha/core';
import type { CraftchaService } from '../application/craftcha-service.js';
import { RateLimitError } from '../interceptor/pipeline.js';

export interface CraftchaRoutesOptions {
  readonly enableCors?: boolean;
  readonly corsOrigin?: string | string[];
}

export function createCraftchaRoutes(service: CraftchaService, options: CraftchaRoutesOptions = {}): Hono {
  const app = new Hono();
  if (options.enableCors !== false) {
    app.use('/*', cors({ origin: options.corsOrigin ?? '*', allowMethods: ['GET', 'POST', 'OPTIONS'], allowHeaders: ['Content-Type', 'Authorization'] }));
  }

  app.get('/health', (c) => c.json({ status: 'ok', service: 'craftcha', resourcePack: service.getResourcePack().name, timestamp: new Date().toISOString() }));

  app.post('/v1/captcha/challenge', async (c) => {
    try {
      const body = (await c.req.json().catch(() => ({}))) as ChallengeRequest;
      const remoteIp = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? c.req.header('x-real-ip') ?? 'unknown';
      return c.json(await service.createChallenge(body, { remoteIp, userAgent: c.req.header('user-agent') }), 200);
    } catch (err) {
      if (err instanceof RateLimitError) return c.json({ error: 'RATE_LIMITED', message: err.message }, 429);
      return c.json({ error: 'INTERNAL_ERROR', message: String(err) }, 500);
    }
  });

  app.post('/v1/captcha/verify', async (c) => {
    try {
      const body = (await c.req.json()) as VerifyRequest;
      const remoteIp = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? c.req.header('x-real-ip') ?? 'unknown';
      const res = await service.verify(body, { remoteIp, userAgent: c.req.header('user-agent') });
      return c.json(res, res.status === 'failed' && res.errorCode === 'RATE_LIMITED' ? 429 : 200);
    } catch (err) {
      return c.json({ status: 'failed', errorCode: 'INVALID_SEQUENCE', message: String(err) }, 400);
    }
  });

  app.post('/v1/captcha/siteverify', async (c) => {
    try {
      const body = (await c.req.json()) as SiteVerifyRequest;
      return c.json(await service.siteverify(body, { remoteIp: body.remoteIp ?? c.req.header('x-forwarded-for') }), 200);
    } catch (err) {
      return c.json({ success: false, errorCodes: ['invalid-request'], message: String(err) }, 400);
    }
  });

  return app;
}
