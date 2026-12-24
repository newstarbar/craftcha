import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // Development packs are private. Allowlist the only public file the build needs.
  plugins: [{
    name: 'craftcha-public-logo',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset', fileName: 'logo.svg',
        source: readFileSync(new URL('./public/logo.svg', import.meta.url)),
      });
    },
  }],
  build: {
    copyPublicDir: false,
    outDir: 'dist',
    sourcemap: true,
  },
});
