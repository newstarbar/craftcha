import { DefaultPackProvider, decodePng, type ResourcePackProvider, type RgbaImage } from '@craftcha/assets-default';
import type { ItemId } from '@craftcha/core';

// Keep community artwork in the Playground only. The SDK provider remains original CC0 art.
// Eager Vite inlining avoids 112 network requests; sources and licenses are shipped separately.
import bundledIcons from './community-textures/data.json';
const icons: Readonly<Record<string, string>> = bundledIcons;

export class CommunityPackProvider implements ResourcePackProvider {
  readonly name = 'Craftcha Community Mixed Pack';
  readonly license = 'CC-BY-SA-4.0 (community artwork); CC0-1.0 (tripwire hook)';
  private readonly cache = new Map<ItemId, RgbaImage>();
  constructor(private readonly fallback: ResourcePackProvider = new DefaultPackProvider()) {}

  hasCustomTexture(itemId: ItemId): boolean {
    return Object.hasOwn(icons, itemId);
  }

  getIconRgba(itemId: ItemId): RgbaImage {
    const cached = this.cache.get(itemId);
    if (cached) return cached;
    const encoded = Object.hasOwn(icons, itemId) ? icons[itemId] : undefined;
    if (encoded) {
      try {
        const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
        const decoded = decodePng(bytes);
        this.cache.set(itemId, decoded);
        return decoded;
      } catch {
        // The independent CC0 icon keeps the demo usable if a bundled image is damaged.
      }
    }
    return this.fallback.getIconRgba(itemId);
  }
}
