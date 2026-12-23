import { unzipSync } from 'fflate';
import { getItemMeta, type ItemId } from '@craftcha/core';
import { decodePng, type RgbaImage } from './png-codec.js';
import { generateItemIcon } from './pixel-art.js';

export interface ResourcePackProvider {
  readonly name: string;
  readonly license: string;
  getIconRgba(itemId: ItemId): RgbaImage;
  hasCustomTexture?(itemId: ItemId): boolean;
}

export class DefaultPackProvider implements ResourcePackProvider {
  public readonly name = 'Craftcha Default Procedural Pack';
  public readonly license = 'CC0-1.0';
  private readonly cache = new Map<ItemId, RgbaImage>();

  public getIconRgba(itemId: ItemId): RgbaImage {
    const cached = this.cache.get(itemId);
    if (cached) return cached;
    const img = generateItemIcon(itemId);
    this.cache.set(itemId, img);
    return img;
  }
}

export interface ZipPackLoadResult {
  readonly provider: ResourcePackProvider;
  readonly loadedTextures: number;
  readonly matchedItems: readonly ItemId[];
}

export function loadMinecraftZipResourcePack(
  zipBytes: Uint8Array,
  packName = 'Custom Resource Pack',
  fallback: ResourcePackProvider = new DefaultPackProvider()
): ZipPackLoadResult {
  const files = unzipSync(zipBytes);
  const textureIndex = new Map<string, Uint8Array>();

  for (const [rawPath, bytes] of Object.entries(files)) {
    const normalized = rawPath.replace(/\\/g, '/').toLowerCase();
    const match = normalized.match(/(?:^|\/)assets\/minecraft\/textures\/(item|block)\/([^/]+)\.png$/);
    if (match) {
      const category = match[1]!, key = match[2]!;
      textureIndex.set(`${category}/${key}`, bytes);
      if (!textureIndex.has(key)) textureIndex.set(key, bytes);
    }
  }

  const decodedCache = new Map<ItemId, RgbaImage>();
  const matchedItems = new Set<ItemId>();

  const lookupPng = (itemId: ItemId): Uint8Array | undefined => {
    const meta = getItemMeta(itemId);
    if (meta) {
      return (
        textureIndex.get(`${meta.textureType}/${meta.textureKey}`) ??
        textureIndex.get(`${meta.textureType}/${itemId}`) ??
        textureIndex.get(meta.textureKey)
      );
    }
    return textureIndex.get(`item/${itemId}`) ?? textureIndex.get(`block/${itemId}`) ?? textureIndex.get(itemId);
  };

  const provider: ResourcePackProvider = {
    name: packName,
    license: 'User-Supplied Resource Pack',
    hasCustomTexture(itemId: ItemId): boolean {
      return lookupPng(itemId) !== undefined;
    },
    getIconRgba(itemId: ItemId): RgbaImage {
      const cached = decodedCache.get(itemId);
      if (cached) return cached;
      const pngBytes = lookupPng(itemId);
      if (pngBytes) {
        try {
          const decoded = decodePng(pngBytes);
          decodedCache.set(itemId, decoded);
          matchedItems.add(itemId);
          return decoded;
        } catch {
          // fall back
        }
      }
      return fallback.getIconRgba(itemId);
    },
  };

  return { provider, loadedTextures: textureIndex.size, matchedItems: Array.from(matchedItems) };
}
