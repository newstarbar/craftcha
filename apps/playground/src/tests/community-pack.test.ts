import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_ITEM_IDS, type ItemId } from '@craftcha/core';
import { DefaultPackProvider, decodePng } from '@craftcha/assets-default';
import { CommunityPackProvider } from '../community-pack.js';
import credits from '../../public/community-texture-credits.json';

describe('Community Mixed Pack', () => {
  it('loads all 112 approved icons, exactly as selected, without invoking the fallback', () => {
    const provider = new CommunityPackProvider({
      name: 'strict fallback',
      license: 'CC0-1.0',
      getIconRgba(id: ItemId) { throw new Error(`Unexpected fallback: ${id}`); },
    });
    expect(Object.keys(credits.items).sort()).toEqual([...ALL_ITEM_IDS].sort());
    for (const id of ALL_ITEM_IDS) {
      expect(provider.hasCustomTexture(id), id).toBe(true);
      const path = new URL(`../community-textures/icons/${id}.png`, import.meta.url);
      const bytes = readFileSync(path);
      const entry = credits.items[id as keyof typeof credits.items];
      expect(createHash('sha256').update(bytes).digest('hex'), id).toBe(entry.outputSha256);
      expect(entry.sources.length, id).toBeGreaterThan(0);
      expect(provider.getIconRgba(id), id).toEqual(decodePng(bytes));
    }
  });

  it('retains the original CC0 default and records each source license', () => {
    expect(new DefaultPackProvider().license).toBe('CC0-1.0');
    const counts = Object.values(credits.items).reduce<Record<string, number>>((acc, item) => {
      acc[item.source] = (acc[item.source] ?? 0) + 1;
      expect(item.license).toBe(item.source === 'new' ? 'CC0-1.0' : 'CC-BY-SA-4.0');
      return acc;
    }, {});
    expect(counts).toEqual({ refi: 57, bauniclonia: 29, familiar: 25, new: 1 });
  });

  it('can fall back to the independent procedural provider for unknown icons', () => {
    const id = 'unmapped_preview_item' as ItemId;
    const fallback = new DefaultPackProvider();
    const provider = new CommunityPackProvider(fallback);
    expect(provider.hasCustomTexture(id)).toBe(false);
    expect(provider.getIconRgba(id)).toEqual(fallback.getIconRgba(id));
  });
});
