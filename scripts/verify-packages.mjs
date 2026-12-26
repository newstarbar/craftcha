import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packages = [
  'packages/core',
  'packages/assets-default',
  'packages/server',
  'packages/widget',
];

const errors = [];

function assert(cond, message) {
  if (!cond) errors.push(message);
}

function collectExportPaths(val, out = []) {
  if (typeof val === 'string') out.push(val);
  else if (val && typeof val === 'object') {
    for (const v of Object.values(val)) collectExportPaths(v, out);
  }
  return out;
}

for (const rel of packages) {
  const dir = resolve(root, rel);
  const pkgPath = resolve(dir, 'package.json');
  assert(existsSync(pkgPath), `${rel}: missing package.json`);
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));

  assert(typeof pkg.name === 'string' && pkg.name.startsWith('@craftcha/'), `${rel}: invalid package name`);
  assert(typeof pkg.version === 'string' && pkg.version.length > 0, `${rel}: missing version`);
  assert(typeof pkg.description === 'string' && pkg.description.length > 10, `${rel}: missing description`);
  assert(typeof pkg.license === 'string' && pkg.license.length > 0, `${rel}: missing license`);
  assert(pkg.publishConfig?.access === 'public', `${rel}: publishConfig.access must be "public"`);
  assert(typeof pkg.repository?.url === 'string' && pkg.repository?.directory === rel, `${rel}: repository metadata incomplete`);
  assert(typeof pkg.homepage === 'string', `${rel}: missing homepage`);
  assert(typeof pkg.bugs?.url === 'string', `${rel}: missing bugs.url`);
  assert(Array.isArray(pkg.keywords) && pkg.keywords.length >= 3, `${rel}: keywords missing or too few`);
  assert(typeof pkg.engines?.node === 'string', `${rel}: missing engines.node`);
  assert(existsSync(resolve(dir, 'README.md')), `${rel}: missing README.md`);
  assert(existsSync(resolve(dir, 'LICENSE')), `${rel}: missing LICENSE`);

  const targetFiles = new Set([
    pkg.main,
    pkg.module,
    pkg.types,
    pkg.unpkg,
    pkg.jsdelivr,
    ...collectExportPaths(pkg.exports),
  ].filter(Boolean));

  for (const target of targetFiles) {
    const abs = resolve(dir, target);
    assert(existsSync(abs), `${rel}: exported file does not exist -> ${target}`);
  }
}

// Verify widget standalone browser bundles are truly self-contained and reasonably sized
for (const bundleName of ['craftcha-widget.iife.js', 'craftcha-widget.esm.js']) {
  const abs = resolve(root, 'packages/widget/dist', bundleName);
  assert(existsSync(abs), `widget bundle missing: ${bundleName}`);
  if (existsSync(abs)) {
    const content = readFileSync(abs, 'utf8');
    const sizeKb = statSync(abs).size / 1024;
    assert(sizeKb > 5 && sizeKb < 120, `widget bundle ${bundleName} unexpected size: ${sizeKb.toFixed(1)} kB`);
    assert(!content.includes('@craftcha/'), `widget bundle ${bundleName} still contains bare @craftcha/ specifier`);
    assert(!content.includes('diamond_pickaxe') && !content.includes('oak_planks'), `widget bundle ${bundleName} leaked recipe/item IDs`);
  }
}

// Verify @craftcha/server/client has zero runtime module imports
const clientJs = resolve(root, 'packages/server/dist/client/siteverify-client.js');
if (existsSync(clientJs)) {
  const content = readFileSync(clientJs, 'utf8');
  assert(!/^\s*import\s+/m.test(content), '@craftcha/server/client must remain zero-dependency at runtime');
}

if (errors.length > 0) {
  console.error('Package verification failed:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`Verified ${packages.length} publishable @craftcha/* packages, browser CDN bundles, and zero-dep client.`);
