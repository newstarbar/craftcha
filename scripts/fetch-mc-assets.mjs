import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const CACHE_PACK_PATH = resolve(ROOT_DIR, '.cache', 'mc-pack.zip');
const PLAYGROUND_PACK_PATH = resolve(ROOT_DIR, 'apps', 'playground', 'public', 'mc-pack.zip');

const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const TEXTURE_PATH_RE =
  /(?:^|\/)assets\/minecraft\/textures\/(?:(?:item|block)\/[^/]+|entity\/(?:shield_base_nopattern|chest\/(?:normal|trapped)))\.png$/i;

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

async function fetchBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${url}`);
  return new Uint8Array(await res.arrayBuffer());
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

function writeOutputs(packedBytes) {
  mkdirSync(dirname(CACHE_PACK_PATH), { recursive: true });
  mkdirSync(dirname(PLAYGROUND_PACK_PATH), { recursive: true });
  writeFileSync(CACHE_PACK_PATH, packedBytes);
  writeFileSync(PLAYGROUND_PACK_PATH, packedBytes);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (!opts.force && existsSync(CACHE_PACK_PATH) && existsSync(PLAYGROUND_PACK_PATH)) {
    console.log('[craftcha] Local MC texture pack already present, skipping download.');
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
    sourceBytes = await fetchBytes(clientUrl);
    sourceLabel = `Minecraft ${targetVersionId}`;
  }

  console.log('[craftcha] Extracting item/block PNG textures into lightweight mc-pack.zip...');
  const { packed, count } = repackTexturesOnly(sourceBytes);
  writeOutputs(packed);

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
