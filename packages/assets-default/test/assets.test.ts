import { describe, it, expect } from 'vitest';
import { zipSync } from 'fflate';
import { ALL_ITEM_IDS } from '@craftcha/core';
import {
  DefaultPackProvider,
  decodePng,
  encodePng,
  generateItemIcon,
  loadMinecraftZipResourcePack,
  resizeNearestNeighbor,
} from '../src/index.js';

describe('@craftcha/assets-default', () => {
  it('encodes and decodes RGBA8 PNG losslessly in pure JS', () => {
    const icon = generateItemIcon('diamond_pickaxe');
    const decoded = decodePng(encodePng(icon));
    expect(decoded.width).toBe(16);
    expect(decoded.height).toBe(16);
    expect(decoded.data).toEqual(icon.data);
  });

  it('upscales with nearest-neighbor interpolation keeping crisp pixels', () => {
    const icon = generateItemIcon('oak_planks');
    const scaled = resizeNearestNeighbor(icon, 32);
    expect(scaled.width).toBe(32);
    expect(scaled.data.slice(0, 4)).toEqual(icon.data.slice(0, 4));
    expect(scaled.data.slice(4, 8)).toEqual(icon.data.slice(0, 4));
  });

  it('provides CC0 icons for every registered item', () => {
    const pack = new DefaultPackProvider();
    for (const id of ALL_ITEM_IDS) {
      const img = pack.getIconRgba(id);
      expect(img.width).toBe(16);
      expect(img.height).toBe(16);
    }
  });

  it('loads standard Minecraft .zip resource pack textures and falls back cleanly', () => {
    const customData = new Uint8Array(16 * 16 * 4);
    for (let i = 0; i < 16 * 16; i++) {
      customData[i * 4] = 255; customData[i * 4 + 1] = 0;
      customData[i * 4 + 2] = 255; customData[i * 4 + 3] = 255;
    }
    const zipBytes = zipSync({
      'assets/minecraft/textures/item/diamond.png': encodePng({ width: 16, height: 16, data: customData }),
    });
    const loaded = loadMinecraftZipResourcePack(zipBytes, 'TestPack');
    expect(loaded.loadedTextures).toBeGreaterThanOrEqual(1);
    expect(loaded.provider.hasCustomTexture?.('diamond')).toBe(true);
    expect(loaded.provider.hasCustomTexture?.('oak_log')).toBe(false);
    const diamondRgba = loaded.provider.getIconRgba('diamond');
    expect(diamondRgba.data[0]).toBe(255);
    expect(diamondRgba.data[2]).toBe(255);
  });
});
