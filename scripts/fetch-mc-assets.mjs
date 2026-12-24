import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const CACHE_DIR = resolve(ROOT_DIR, '.cache');
const CACHE_JAR_PATH = resolve(CACHE_DIR, 'client.jar');
const CACHE_META_PATH = resolve(CACHE_DIR, 'mc-pack.meta.json');
const CACHE_PACK_PATH = resolve(CACHE_DIR, 'mc-pack.zip');
const PLAYGROUND_PACK_PATH = resolve(ROOT_DIR, 'apps', 'playground', 'public', 'mc-pack.zip');

// Bump when TEXTURE_PATH_RE expands so local .cache/client.jar repacks automatically without re-downloading
const TEXTURE_SCHEMA_VERSION = 2;
const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const TEXTURE_PATH_RE =
  /(?:^|\/)assets\/minecraft\/textures\/(?:(?:item|block)\/[^/]+|entity\/(?:shield_base_nopattern|chest\/(?:normal|trapped)|bed\/(?:red|white)))\.png$/i;

const requireFromAssets = createRequire(
  new URL('../packages/assets-default/package.json', import.meta.url)
);
const { unzipSync, zipSync } = requireFromAssets('fflate');

function parseArgs(argv) {
  const opts = {
    optional: false,
    force: false,
    version: undefined,
    jarPath: undefined,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--optional') opts.optional = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--version' && argv[i + 1]) opts.version = argv[++i];
    else if (arg === '--jar' && argv[i + 1]) opts.jarPath = argv[++i];
  }
  return opts;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.json();
}

async function fetchBytesWithProgress(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  const total = Number(res.headers.get('content-length') ?? 0);
  if (!res.body) return new Uint8Array(await res.arrayBuffer());

  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  let lastLogAt = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    const now = Date.now();
    if (now - lastLogAt > 800) {
      lastLogAt = now;
      const mb = (received / (1024 * 1024)).toFixed(1);
      const suffix = total > 0 ? ` / ${(total / (1024 * 1024)).toFixed(1)} MB` : ' MB';
      process.stdout.write(`\r[craftcha] Downloading client.jar... ${mb}${suffix}   `);
    }
  }
  if (lastLogAt > 0) process.stdout.write('\n');

  const merged = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return merged;
}

function repackTexturesOnly(archiveBytes) {
  const extracted = unzipSync(archiveBytes, {
    filter: (file) => TEXTURE_PATH_RE.test(file.name.replace(/\\/g, '/')),
  });
  const count = Object.keys(extracted).length;
  if (count === 0) {
    throw new Error('No Minecraft item/block/entity PNG textures found in archive');
  }
  // PNG files are already compressed; store without re-compression for speed
  const packed = zipSync(extracted, { level: 0 });
  return { packed, count };
}

function readCacheMeta() {
  try {
    if (!existsSync(CACHE_META_PATH)) return null;
    return JSON.parse(readFileSync(CACHE_META_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function writeOutputs(packedBytes, meta) {
  mkdirSync(CACHE_DIR, { recursive: true });
  mkdirSync(dirname(PLAYGROUND_PACK_PATH), { recursive: true });
  writeFileSync(CACHE_PACK_PATH, packedBytes);
  writeFileSync(PLAYGROUND_PACK_PATH, packedBytes);
  writeFileSync(CACHE_META_PATH, JSON.stringify(meta, null, 2));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const meta = readCacheMeta();

  if (
    !opts.force &&
    !opts.jarPath &&
    !opts.version &&
    meta?.schemaVersion === TEXTURE_SCHEMA_VERSION &&
    existsSync(CACHE_PACK_PATH) &&
    existsSync(PLAYGROUND_PACK_PATH)
  ) {
    console.log('[craftcha] Local MC texture pack already up-to-date, skipping download.');
    return;
  }

  let sourceBytes;
  let sourceLabel;

  if (opts.jarPath) {
    const absJar = resolve(process.cwd(), opts.jarPath);
    if (!existsSync(absJar)) throw new Error(`Local jar/zip not found: ${absJar}`);
    console.log(`[craftcha] Extracting vanilla textures from local archive: ${absJar}`);
    sourceBytes = new Uint8Array(readFileSync(absJar));
    sourceLabel = absJar;
  } else if (!opts.force && !opts.version && existsSync(CACHE_JAR_PATH)) {
    console.log('[craftcha] Repacking textures from cached .cache/client.jar (no network download)...');
    sourceBytes = new Uint8Array(readFileSync(CACHE_JAR_PATH));
    sourceLabel = 'cached .cache/client.jar';
  } else {
    console.log('[craftcha] Fetching official Minecraft version manifest from Mojang...');
    const manifest = await fetchJson(MANIFEST_URL);
    const targetVersionId = opts.version ?? manifest.latest?.release;
    const versionEntry = manifest.versions?.find((v) => v.id === targetVersionId);
    if (!versionEntry?.url) {
      throw new Error(`Could not find Minecraft version "${targetVersionId}" in Mojang manifest`);
    }

    console.log(`[craftcha] Resolving Minecraft ${targetVersionId} metadata...`);
    const versionMeta = await fetchJson(versionEntry.url);
    const clientUrl = versionMeta.downloads?.client?.url;
    if (!clientUrl) {
      throw new Error(`Client download URL missing for Minecraft ${targetVersionId}`);
    }

    console.log(`[craftcha] Downloading Minecraft ${targetVersionId} client.jar (gitignored local cache)...`);
    sourceBytes = await fetchBytesWithProgress(clientUrl);
    mkdirSync(CACHE_DIR, { recursive: true });
    writeFileSync(CACHE_JAR_PATH, sourceBytes);
    sourceLabel = `Minecraft ${targetVersionId}`;
  }

  console.log('[craftcha] Extracting item/block/entity PNG textures into lightweight mc-pack.zip...');
  const { packed, count } = repackTexturesOnly(sourceBytes);
  writeOutputs(packed, {
    schemaVersion: TEXTURE_SCHEMA_VERSION,
    sourceLabel,
    textureCount: count,
    updatedAt: new Date().toISOString(),
  });

  const mb = (packed.byteLength / (1024 * 1024)).toFixed(2);
  console.log(
    `[craftcha] Ready! Extracted ${count} textures (${mb} MB) from ${sourceLabel} -> .cache/mc-pack.zip & apps/playground/public/mc-pack.zip`
  );
}

main().catch((err) => {
  const opts = parseArgs(process.argv.slice(2));
  const msg = err instanceof Error ? err.message : String(err);
  if (opts.optional) {
    console.warn(`[craftcha] Skipped automatic MC texture download (${msg}). Using CC0 default pack.`);
    process.exit(0);
  }
  console.error(`[craftcha] Failed to fetch MC textures: ${msg}`);
  process.exit(1);
});
