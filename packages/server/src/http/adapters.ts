import type { CraftchaService } from '../application/craftcha-service.js';
import { createCraftchaRoutes, type CraftchaRoutesOptions } from './hono-routes.js';

export interface CraftchaFetchHandlerOptions {
  /** Optional route prefix, e.g. "/api/craftcha". Defaults to root "/". */
  readonly basePath?: string;
  readonly enableCors?: boolean;
  readonly corsOrigin?: string | string[];
  /** Resolve the trusted peer IP from the incoming Web Fetch Request. */
  readonly peerAddress?: (request: Request) => string | undefined;
}

/**
 * Structural interface compatible with Node.js `http.IncomingMessage`, Express `Request`, and Connect requests,
 * without requiring `@types/node` in edge or browser environments.
 */
export interface CraftchaNodeRequest {
  readonly method?: string;
  readonly url?: string;
  readonly headers: Readonly<Record<string, string | readonly string[] | undefined>>;
  readonly socket?: { readonly remoteAddress?: string };
  readonly readableEnded?: boolean;
  readonly body?: unknown;
  on(event: string, listener: (...args: any[]) => void): unknown;
  pause?(): unknown;
}

/**
 * Structural interface compatible with Node.js `http.ServerResponse` and Express `Response`.
 */
export interface CraftchaNodeResponse {
  statusCode: number;
  setHeader(name: string, value: string | number | readonly string[]): unknown;
  end(chunk?: string | Uint8Array): unknown;
}

export interface CraftchaNodeHandlerOptions {
  /**
   * Optional route prefix (e.g. "/api/craftcha") when mounted directly on a raw Node HTTP server.
   * Note: Express `app.use('/api/craftcha', handler)` strips the mount prefix automatically, so leave unset when using Express `app.use`.
   */
  readonly basePath?: string;
  readonly enableCors?: boolean;
  readonly corsOrigin?: string | string[];
  /** Resolve the trusted peer IP from the incoming request (defaults to `req.socket?.remoteAddress`). */
  readonly peerAddress?: (req: CraftchaNodeRequest) => string | undefined;
  /** Maximum request body size in bytes before rejecting with HTTP 413. Defaults to 512 KiB. */
  readonly maxBodyBytes?: number;
}

/**
 * Creates a Web Standard Fetch API handler (`(Request) => Promise<Response>`).
 * Works directly with Next.js App Router, Cloudflare Workers, Bun, Deno, Remix, SvelteKit, and Astro.
 */
export function createCraftchaFetchHandler(
  service: CraftchaService,
  options: CraftchaFetchHandlerOptions = {}
): (request: Request) => Promise<Response> {
  const routeOptions: CraftchaRoutesOptions = {
    basePath: options.basePath,
    enableCors: options.enableCors,
    corsOrigin: options.corsOrigin,
    peerAddress: options.peerAddress ? (c) => options.peerAddress!(c.req.raw) : undefined,
  };
  const app = createCraftchaRoutes(service, routeOptions);
  return async (request: Request): Promise<Response> => app.fetch(request);
}

function readNodeRequestBody(req: CraftchaNodeRequest, maxBytes: number): Promise<Uint8Array<ArrayBuffer> | 'TOO_LARGE'> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    let settled = false;

    const finish = (value: Uint8Array<ArrayBuffer> | 'TOO_LARGE') => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    req.on('data', (chunk: Uint8Array | string) => {
      if (settled) return;
      const bytes = typeof chunk === 'string' ? new TextEncoder().encode(chunk) : new Uint8Array(chunk);
      total += bytes.byteLength;
      if (total > maxBytes) {
        req.pause?.();
        finish('TOO_LARGE');
        return;
      }
      chunks.push(bytes);
    });
    req.on('end', () => {
      if (settled) return;
      const out = new Uint8Array(new ArrayBuffer(total));
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.byteLength;
      }
      finish(out);
    });
    req.on('error', (err: unknown) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

function normalizeNodeHeaders(req: CraftchaNodeRequest): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, String(item));
    } else {
      headers.set(key, String(value));
    }
  }
  return headers;
}

const KNOWN_SUFFIXES = ['/health', '/v1/captcha/challenge', '/v1/captcha/verify', '/v1/captcha/siteverify'];

/**
 * Creates a Node.js `http.IncomingMessage` / `http.ServerResponse` handler
 * compatible with `node:http`, Express (`app.use('/api/craftcha', handler)`), and Connect.
 *
 * When invoked as middleware with `next`, unmatched routes forward cleanly to `next()`.
 */
export function createCraftchaNodeHandler(
  service: CraftchaService,
  options: CraftchaNodeHandlerOptions = {}
): (req: CraftchaNodeRequest, res: CraftchaNodeResponse, next?: (err?: unknown) => void) => Promise<void> {
  const maxBodyBytes = options.maxBodyBytes ?? 512 * 1024;
  const prefix =
    options.basePath && options.basePath !== '/'
      ? `/${options.basePath.replace(/^\/+|\/+$/g, '')}`
      : '';
  const peerByRequest = new WeakMap<Request, string | undefined>();
  const fetchHandler = createCraftchaFetchHandler(service, {
    basePath: options.basePath,
    enableCors: options.enableCors,
    corsOrigin: options.corsOrigin,
    peerAddress: (request) => peerByRequest.get(request),
  });

  return async (
    req: CraftchaNodeRequest,
    res: CraftchaNodeResponse,
    next?: (err?: unknown) => void
  ): Promise<void> => {
    const rawUrl = req.url ?? '/';
    const hostHeader = typeof req.headers.host === 'string' ? req.headers.host : 'localhost';
    const parsedUrl = new URL(rawUrl, `http://${hostHeader}`);
    const pathname = parsedUrl.pathname;
    const isCraftchaRoute = KNOWN_SUFFIXES.some((suffix) => pathname === `${prefix}${suffix}`);
    if (!isCraftchaRoute) {
      if (next) {
        next();
        return;
      }
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'NOT_FOUND' }));
      return;
    }

    try {
      const method = (req.method ?? 'GET').toUpperCase();
      const hasBody = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
      let bodyBytes: Uint8Array<ArrayBuffer> | undefined;
      if (hasBody) {
        if (req.body !== undefined && req.readableEnded) {
          const serialized = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
          const encoded = new TextEncoder().encode(serialized);
          if (encoded.byteLength > maxBodyBytes) {
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'PAYLOAD_TOO_LARGE' }));
            return;
          }
          bodyBytes = new Uint8Array(new ArrayBuffer(encoded.byteLength));
          bodyBytes.set(encoded);
        } else {
          const read = await readNodeRequestBody(req, maxBodyBytes);
          if (read === 'TOO_LARGE') {
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'PAYLOAD_TOO_LARGE' }));
            return;
          }
          bodyBytes = read;
        }
      }

      const headers = normalizeNodeHeaders(req);
      const init: RequestInit = {
        method,
        headers,
        ...(bodyBytes && bodyBytes.byteLength > 0 ? { body: bodyBytes } : {}),
      };
      const webRequest = new Request(parsedUrl.toString(), init);
      const peer = options.peerAddress ? options.peerAddress(req) : req.socket?.remoteAddress;
      peerByRequest.set(webRequest, peer);

      const webResponse = await fetchHandler(webRequest);
      res.statusCode = webResponse.status;
      webResponse.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const responseBytes = new Uint8Array(await webResponse.arrayBuffer());
      res.end(responseBytes);
    } catch (err) {
      if (next) {
        next(err);
        return;
      }
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'INTERNAL_ERROR', message: 'Service temporarily unavailable.' }));
    }
  };
}
