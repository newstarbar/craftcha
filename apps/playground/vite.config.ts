import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const publicAssets = [
  'logo.svg',
  'community-texture-credits.html',
  'community-texture-credits.json',
  'community-textures-CC-BY-SA-4.0.txt',
] as const;

export default defineConfig({
  base: './',
  // Explicit allowlist: the gitignored local Minecraft archive must never reach production.
  plugins: [{
    name: 'craftcha-public-assets',
    apply: 'build',
    generateBundle() {
      for (const fileName of publicAssets) {
        this.emitFile({
          type: 'asset', fileName,
          source: readFileSync(new URL(`./public/${fileName}`, import.meta.url)),
        });
      }
    },
  }],
  build: {
    copyPublicDir: false,
    outDir: 'dist',
    sourcemap: true,
  },
});
