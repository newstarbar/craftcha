import type { SiteVerifyResponse } from '@craftcha/core';

export const DEFAULT_RESPONSE_FIELD = 'craftcha-response';

export interface VerifyCraftchaTokenOptions {
  /** Base URL of your Craftcha verification service (e.g. "https://captcha.example.com"). */
  readonly endpoint: string;
  /** Private CRAFTCHA_SECRET shared with the verification service. Never expose to browsers. */
  readonly secret: string;
  /** One-use pass token submitted by the client (usually from `craftcha-response`). */
  readonly token: string | null | undefined;
  /** Optional end-user remote IP address for auditing or custom interceptors. */
  readonly remoteIp?: string;
  /** Request timeout in milliseconds. Defaults to 10_000 (10s). */
  readonly timeoutMs?: number;
  /** Optional custom fetch implementation (useful for testing or custom runtimes). */
  readonly fetch?: typeof fetch;
  /** Optional additional HTTP headers to include on the siteverify request. */
  readonly headers?: Readonly<Record<string, string>>;
}

export interface CraftchaSiteVerifyClientConfig {
  readonly endpoint: string;
  readonly secret: string;
  readonly timeoutMs?: number;
  readonly fetch?: typeof fetch;
  readonly headers?: Readonly<Record<string, string>>;
}

/**
 * Extracts the Craftcha pass token from common web form or JSON request payloads.
 */
export function extractCraftchaToken(
  source: FormData | URLSearchParams | Readonly<Record<string, unknown>> | null | undefined,
  fieldName = DEFAULT_RESPONSE_FIELD
): string | null {
  if (!source) return null;
  if (typeof FormData !== 'undefined' && source instanceof FormData) {
    const val = source.get(fieldName);
    return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
  }
  if (source instanceof URLSearchParams) {
    const val = source.get(fieldName);
    return val && val.trim().length > 0 ? val.trim() : null;
  }
  if (typeof source === 'object' && fieldName in source) {
    const val = (source as Record<string, unknown>)[fieldName];
    return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
  }
  return null;
}

/**
 * Verifies and atomically consumes a one-use Craftcha pass token against `/v1/captcha/siteverify`.
 *
 * Designed for business backends with zero third-party runtime dependencies.
 * Never throws on network/HTTP failures; returns a normalized `SiteVerifyResponse` with `success: false`.
 */
export async function verifyCraftchaToken(options: VerifyCraftchaTokenOptions): Promise<SiteVerifyResponse> {
  if (!options.secret || !options.secret.trim()) {
    return { success: false, errorCodes: ['missing-input-secret'] };
  }
  const token = typeof options.token === 'string' ? options.token.trim() : '';
  if (!token) {
    return { success: false, errorCodes: ['missing-input-response'] };
  }

  const fetchImpl = options.fetch ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    return { success: false, errorCodes: ['fetch-unavailable'] };
  }

  const base = options.endpoint.replace(/\/+$/, '');
  const url = `${base}/v1/captcha/siteverify`;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const controller = typeof AbortController !== 'undefined' && timeoutMs > 0 ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      body: JSON.stringify({
        secret: options.secret,
        token,
        ...(options.remoteIp ? { remoteIp: options.remoteIp } : {}),
      }),
      ...(controller ? { signal: controller.signal } : {}),
    });

    if (!res.ok) {
      return { success: false, errorCodes: [`http-${res.status}`] };
    }

    const parsed = (await res.json()) as Partial<SiteVerifyResponse> | null;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.success !== 'boolean') {
      return { success: false, errorCodes: ['invalid-response'] };
    }
    return {
      success: parsed.success,
      ...(typeof parsed.challengeTs === 'string' ? { challengeTs: parsed.challengeTs } : {}),
      ...(typeof parsed.riskScore === 'number' ? { riskScore: parsed.riskScore } : {}),
      errorCodes: Array.isArray(parsed.errorCodes) ? parsed.errorCodes.map(String) : [],
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return { success: false, errorCodes: [isAbort ? 'timeout' : 'network-error'] };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Reusable client for redeeming Craftcha pass tokens from a business backend.
 */
export class CraftchaSiteVerifyClient {
  private readonly config: CraftchaSiteVerifyClientConfig;

  constructor(config: CraftchaSiteVerifyClientConfig) {
    if (!config.endpoint) throw new Error('Craftcha endpoint URL is required.');
    if (!config.secret) throw new Error('Craftcha secret is required.');
    this.config = config;
  }

  public verify(token: string | null | undefined, remoteIp?: string): Promise<SiteVerifyResponse> {
    return verifyCraftchaToken({
      endpoint: this.config.endpoint,
      secret: this.config.secret,
      token,
      remoteIp,
      timeoutMs: this.config.timeoutMs,
      fetch: this.config.fetch,
      headers: this.config.headers,
    });
  }

  public verifyPayload(
    source: FormData | URLSearchParams | Readonly<Record<string, unknown>> | null | undefined,
    options: { readonly fieldName?: string; readonly remoteIp?: string } = {}
  ): Promise<SiteVerifyResponse> {
    const token = extractCraftchaToken(source, options.fieldName);
    return this.verify(token, options.remoteIp);
  }
}
