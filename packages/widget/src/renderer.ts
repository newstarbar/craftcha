import type { AtlasPayload } from '@craftcha/core';

let lastImage: string | undefined;
function safeSprite(image: string): string | null {
  if (typeof image !== 'string') return null;
  if (image === lastImage) return image;
  // The protocol produces inline PNG atlases. Never interpolate arbitrary CSS/URLs.
  if (image.length > 16*1024*1024 || !/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(image)) return null;
  lastImage=image;
  return image;
}

export function buildSpriteStyle(atlas: AtlasPayload, token: string, displaySize = 36): string {
  const image=safeSprite(atlas.image);
  if(!image || !Number.isFinite(atlas.tileSize) || atlas.tileSize<=0 || !Number.isFinite(displaySize)) return '';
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
    `background-image:url('${image}')`,
    `background-position:${-ox * scale}px ${-oy * scale}px`,
    `background-size:${maxX * scale}px ${maxY * scale}px`,
    `background-repeat:no-repeat`, `image-rendering:pixelated`,
  ].join(';');
}
