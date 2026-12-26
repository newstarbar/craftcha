import { rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const targets = [
  'packages/core/dist',
  'packages/assets-default/dist',
  'packages/server/dist',
  'packages/widget/dist',
  'apps/server-standalone/dist',
  'apps/playground/dist',
];

for (const rel of targets) {
  rmSync(resolve(root, rel), { recursive: true, force: true });
}

console.log(`Cleaned ${targets.length} build directories.`);
