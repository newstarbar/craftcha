import { build } from 'esbuild';
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entry = resolve(root, 'src/index.ts');
const distDir = resolve(root, 'dist');

mkdirSync(distDir, { recursive: true });

const shared = {
  entryPoints: [entry],
  bundle: true,
  minify: true,
  sourcemap: true,
  target: ['es2022', 'chrome100', 'firefox100', 'safari15.4'],
  platform: 'browser',
  legalComments: 'none',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
};

await Promise.all([
  build({
    ...shared,
    format: 'iife',
    globalName: 'CraftchaWidget',
    outfile: resolve(distDir, 'craftcha-widget.iife.js'),
  }),
  build({
    ...shared,
    format: 'esm',
    outfile: resolve(distDir, 'craftcha-widget.esm.js'),
  }),
]);

for (const name of ['craftcha-widget.iife.js', 'craftcha-widget.esm.js']) {
  const bytes = statSync(resolve(distDir, name)).size;
  console.log(`[@craftcha/widget] Built ${name} (${(bytes / 1024).toFixed(1)} kB)`);
}
