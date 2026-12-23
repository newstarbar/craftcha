import type { AtlasPayload, ItemId } from '@craftcha/core';
import {
  encodePng,
  resizeNearestNeighbor,
  uint8ToBase64,
  type ResourcePackProvider,
  type RgbaImage,
} from '@craftcha/assets-default';

export interface AtlasBuildOptions {
  readonly tileSize?: number;
  readonly rng?: () => number;
}

export function buildSpriteAtlas(
  entries: readonly { readonly itemId: ItemId; readonly token: string }[],
  pack: ResourcePackProvider,
  options: AtlasBuildOptions = {}
): AtlasPayload {
  const tileSize = options.tileSize ?? 32;
  const rng = options.rng ?? Math.random;
  const shuffled = [...entries];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }

  const count = Math.max(1, shuffled.length);
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const atlasWidth = cols * tileSize;
  const atlasHeight = rows * tileSize;
  const atlasData = new Uint8Array(atlasWidth * atlasHeight * 4);
  const rects: Record<string, readonly [number, number]> = {};

  for (let idx = 0; idx < shuffled.length; idx++) {
    const entry = shuffled[idx]!;
    const ox = (idx % cols) * tileSize;
    const oy = Math.floor(idx / cols) * tileSize;
    const rawIcon = pack.getIconRgba(entry.itemId);
    const scaled: RgbaImage =
      rawIcon.width === tileSize && rawIcon.height === tileSize
        ? rawIcon
        : resizeNearestNeighbor(rawIcon, tileSize);

    for (let y = 0; y < tileSize; y++) {
      atlasData.set(
        scaled.data.subarray(y * tileSize * 4, (y + 1) * tileSize * 4),
        ((oy + y) * atlasWidth + ox) * 4
      );
    }
    rects[entry.token] = [ox, oy];
  }

  const pngBytes = encodePng({ width: atlasWidth, height: atlasHeight, data: atlasData });
  return { image: `data:image/png;base64,${uint8ToBase64(pngBytes)}`, tileSize, rects };
}
