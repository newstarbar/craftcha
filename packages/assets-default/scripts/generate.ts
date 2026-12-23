import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_ITEM_IDS, ITEMS, sha256Sync } from '@craftcha/core';
import { encodePng, generateItemIcon } from '../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, '..', 'generated');
const texDir = join(outDir, 'textures');

mkdirSync(texDir, { recursive: true });

const entries = ALL_ITEM_IDS.map((itemId) => {
  const meta = ITEMS[itemId]!;
  const png = encodePng(generateItemIcon(itemId));
  const fileName = `${itemId}.png`;
  writeFileSync(join(texDir, fileName), png);
  return {
    id: itemId,
    name: meta.name,
    zhName: meta.zhName,
    file: `textures/${fileName}`,
    sha256: sha256Sync(Buffer.from(png).toString('base64')).slice(0, 16),
    sizeBytes: png.length,
  };
});

writeFileSync(
  join(outDir, 'manifest.json'),
  JSON.stringify(
    {
      packName: 'Craftcha Default Procedural Pack',
      license: 'CC0-1.0',
      generatedAt: new Date().toISOString(),
      tileSize: 16,
      count: entries.length,
      items: entries,
    },
    null,
    2
  )
);
console.log(`Generated ${entries.length} CC0 16x16 PNG icons in ${texDir}`);
