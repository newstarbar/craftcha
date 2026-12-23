import type { AtlasPayload } from '@craftcha/core';

export function buildSpriteStyle(atlas: AtlasPayload, token: string, displaySize = 36): string {
  const rect = atlas.rects[token];
  if (!rect) return '';
  const [ox, oy] = rect;
  const scale = displaySize / atlas.tileSize;
  let maxX = atlas.tileSize, maxY = atlas.tileSize;
  for (const [rx, ry] of Object.values(atlas.rects)) {
    if (rx + atlas.tileSize > maxX) maxX = rx + atlas.tileSize;
    if (ry + atlas.tileSize > maxY) maxY = ry + atlas.tileSize;
  }
  return [
    `width:${displaySize}px`, `height:${displaySize}px`,
    `background-image:url("${atlas.image}")`,
    `background-position:${-ox * scale}px ${-oy * scale}px`,
    `background-size:${maxX * scale}px ${maxY * scale}px`,
    `background-repeat:no-repeat`, `image-rendering:pixelated`,
  ].join(';');
}
