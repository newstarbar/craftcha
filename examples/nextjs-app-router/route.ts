/**
 * Example Next.js App Router catch-all handler:
 *   app/api/craftcha/[...path]/route.ts
 *
 * Mounts:
 *   GET  /api/craftcha/health
 *   POST /api/craftcha/v1/captcha/challenge
 *   POST /api/craftcha/v1/captcha/verify
 *   POST /api/craftcha/v1/captcha/siteverify
 */
import { CraftchaService, createCraftchaFetchHandler } from '@craftcha/server';
import { extractCraftchaToken, verifyCraftchaToken } from '@craftcha/server/client';

const service = new CraftchaService({
  secret: process.env.CRAFTCHA_SECRET!,
  difficulty: 'medium',
  hintMode: 'name',
  // For multi-instance / serverless production deployments, pass a RedisCacheAdapter
  // and mode: 'stateless' with CRAFTCHA_CHALLENGE_KEY (see docs/server-sdk.md).
});

const handler = createCraftchaFetchHandler(service, {
  basePath: '/api/craftcha',
});

export const GET = handler;
export const POST = handler;
export const OPTIONS = handler;

/**
 * Example protected form action or route handler verifying `craftcha-response`:
 *   app/api/login/route.ts
 */
export async function handleProtectedLogin(request: Request): Promise<Response> {
  const formData = await request.formData();
  const token = extractCraftchaToken(formData);

  const verification = await verifyCraftchaToken({
    endpoint: process.env.CRAFTCHA_ENDPOINT!,
    secret: process.env.CRAFTCHA_SECRET!,
    token,
  });

  if (!verification.success) {
    return Response.json(
      { error: 'CAPTCHA verification failed', errorCodes: verification.errorCodes },
      { status: 400 }
    );
  }

  return Response.json({ ok: true, riskScore: verification.riskScore });
}
