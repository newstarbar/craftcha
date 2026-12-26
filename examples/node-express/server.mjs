/**
 * Minimal Node.js HTTP server mounting Craftcha verification endpoints under `/api/craftcha`
 * and protecting `POST /api/login` using the zero-dependency `@craftcha/server/client` helper.
 *
 * Run from repo root after `pnpm build:packages`:
 *   CRAFTCHA_SECRET="dev_example_secret_change_me_1234567890" node examples/node-express/server.mjs
 */
import { createServer } from 'node:http';
import { CraftchaService, createCraftchaNodeHandler } from '@craftcha/server';
import { extractCraftchaToken, verifyCraftchaToken } from '@craftcha/server/client';

const PORT = Number(process.env.PORT ?? 3000);
const SECRET = process.env.CRAFTCHA_SECRET ?? 'dev_example_secret_change_me_1234567890';
const ENDPOINT = `http://127.0.0.1:${PORT}/api/craftcha`;

const service = new CraftchaService({
  secret: SECRET,
  difficulty: 'medium',
  hintMode: 'name',
});

const craftchaHandler = createCraftchaNodeHandler(service, {
  basePath: '/api/craftcha',
  corsOrigin: ['http://127.0.0.1:3000', 'http://localhost:3000'],
});

async function readFormBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

const server = createServer(async (req, res) => {
  if (req.url?.startsWith('/api/craftcha/')) {
    await craftchaHandler(req, res);
    return;
  }

  if (req.method === 'POST' && req.url === '/api/login') {
    const form = await readFormBody(req);
    const token = extractCraftchaToken(form);
    const result = await verifyCraftchaToken({
      endpoint: ENDPOINT,
      secret: SECRET,
      token,
      remoteIp: req.socket.remoteAddress,
    });

    res.statusCode = result.success ? 200 : 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      ok: result.success,
      username: form.get('username'),
      verification: result,
    }));
    return;
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: 'Not Found' }));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Craftcha example server running on http://127.0.0.1:${PORT}`);
});
